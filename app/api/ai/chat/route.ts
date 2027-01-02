import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { getInventoryFromDb } from '@/lib/seed-data';
import { recordAuditEvent } from '@/lib/audit';
import { CONSUMABLE_CATEGORIES } from '@/lib/constants';
import type { ConsumableItem, TodoItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

type ChatMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_call_id?: string;
  tool_calls?: OpenAIToolCall[];
};

type OpenAIToolCall = {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
};

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_inventory_summary',
      description:
        'Fetch current properties, rooms, low-stock consumables, assets, and open todos from StockStay.',
      parameters: {
        type: 'object',
        properties: {
          propertyId: {
            type: 'string',
            description: 'Optional property ID to filter by.',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_todo',
      description: 'Create a new operational todo/task for a property.',
      parameters: {
        type: 'object',
        properties: {
          propertyId: { type: 'string', description: 'Target property ID.' },
          title: { type: 'string', description: 'Clear, actionable todo title.' },
        },
        required: ['propertyId', 'title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_todo',
      description: 'Mark an existing todo as completed/uncompleted or rename it.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Todo ID.' },
          completed: { type: 'boolean', description: 'Completion status.' },
          title: { type: 'string', description: 'Optional updated title.' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_consumable_stock',
      description:
        'Adjust a consumable item stock quantity by delta, set an exact currentQty, or restockToPar.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Consumable item ID.' },
          delta: {
            type: 'number',
            description: 'Relative change in quantity (e.g. -2 or +5).',
          },
          currentQty: {
            type: 'number',
            description: 'Exact new quantity.',
          },
          restockToPar: {
            type: 'boolean',
            description: 'Set quantity to the item parLevel.',
          },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_consumable',
      description: 'Add a new consumable item to a property and room.',
      parameters: {
        type: 'object',
        properties: {
          propertyId: { type: 'string', description: 'Property ID.' },
          roomId: { type: 'string', description: 'Room ID (e.g. kitchen, bathrooms, living).' },
          name: { type: 'string', description: 'Item name.' },
          currentQty: { type: 'number', description: 'Initial quantity.' },
          parLevel: { type: 'number', description: 'Target par level.' },
          unit: { type: 'string', description: 'Unit such as pcs, bottles, rolls.' },
          category: { type: 'string', description: 'Consumable category.' },
        },
        required: ['propertyId', 'roomId', 'name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_audit_history',
      description: 'Get recent inventory and operational audit events.',
      parameters: {
        type: 'object',
        properties: {
          propertyId: { type: 'string', description: 'Optional property ID filter.' },
          limit: { type: 'number', description: 'Max events to return (default 10).' },
        },
      },
    },
  },
];

async function executeTool(
  name: string,
  args: Record<string, unknown>
): Promise<{ result: unknown; mutated: boolean }> {
  const db = await getDb();

  if (name === 'get_inventory_summary') {
    const data = await getInventoryFromDb(db);
    const propertyId = typeof args.propertyId === 'string' ? args.propertyId : undefined;
    const properties = data.properties;
    const consumables = propertyId
      ? data.consumables.filter((c) => c.propertyId === propertyId)
      : data.consumables;
    const todoQuery = propertyId ? { propertyId } : {};
    const todos = await db
      .collection<TodoItem>('todos')
      .find(todoQuery, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    const assets = propertyId
      ? data.assets.filter((a) => a.propertyId === propertyId)
      : data.assets;

    return {
      mutated: false,
      result: {
        properties: properties.map((p) => ({
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          status: p.status,
          nextCheckIn: p.nextCheckIn,
        })),
        rooms: data.rooms.map((r) => ({ id: r.id, name: r.name })),
        lowStockConsumables: consumables
          .filter((c) => c.currentQty <= c.reorderThreshold)
          .map((c) => ({
            id: c.id,
            name: c.name,
            propertyId: c.propertyId,
            roomId: c.roomId,
            currentQty: c.currentQty,
            parLevel: c.parLevel,
            unit: c.unit,
          })),
        consumables: consumables.slice(0, 50).map((c) => ({
          id: c.id,
          name: c.name,
          propertyId: c.propertyId,
          roomId: c.roomId,
          currentQty: c.currentQty,
          parLevel: c.parLevel,
          unit: c.unit,
        })),
        openTodos: todos.filter((t) => !t.completed),
        assetCount: assets.length,
      },
    };
  }

  if (name === 'create_todo') {
    const propertyId = String(args.propertyId || '').trim();
    const title = String(args.title || '').trim();
    if (!propertyId || !title) {
      return { mutated: false, result: { error: 'propertyId and title are required' } };
    }
    const todo: TodoItem = {
      id: `todo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      propertyId,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    await db.collection<TodoItem>('todos').insertOne({ ...todo });
    return { mutated: true, result: todo };
  }

  if (name === 'update_todo') {
    const id = String(args.id || '').trim();
    if (!id) return { mutated: false, result: { error: 'id is required' } };

    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, ''> = {};
    if (typeof args.completed === 'boolean') {
      setFields.completed = args.completed;
      if (args.completed) setFields.completedAt = new Date().toISOString();
      else unsetFields.completedAt = '';
    }
    if (typeof args.title === 'string' && args.title.trim()) {
      setFields.title = args.title.trim();
    }
    const updateOp: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) updateOp.$unset = unsetFields;

    const updated = await db
      .collection<TodoItem>('todos')
      .findOneAndUpdate({ id }, updateOp, { returnDocument: 'after', projection: { _id: 0 } });
    if (!updated) return { mutated: false, result: { error: 'Todo not found' } };
    return { mutated: true, result: updated };
  }

  if (name === 'update_consumable_stock') {
    const id = String(args.id || '').trim();
    const col = db.collection<ConsumableItem>('consumables');
    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) return { mutated: false, result: { error: 'Consumable not found' } };

    const placements = existing.placements?.length
      ? existing.placements
      : [{ roomId: existing.roomId, subLocation: existing.subLocation ?? '', currentQty: existing.currentQty || 0 }];
    const originalTotal = placements.reduce((s, p) => s + Math.max(0, Number(p.currentQty) || 0), 0);

    let nextQty = originalTotal;
    if (args.restockToPar === true) nextQty = existing.parLevel;
    else if (typeof args.delta === 'number') nextQty = Math.max(0, originalTotal + args.delta);
    else if (typeof args.currentQty === 'number') nextQty = Math.max(0, args.currentQty);

    const updatedPlacements = placements.map((p, idx) =>
      idx === 0 ? { ...p, currentQty: nextQty } : { ...p, currentQty: 0 }
    );

    await col.updateOne({ id }, { $set: { placements: updatedPlacements } });
    if (nextQty !== originalTotal) {
      await recordAuditEvent(db, {
        type: args.restockToPar ? 'restock' : 'stock',
        propertyId: existing.propertyId,
        itemId: existing.id,
        itemName: existing.name,
        roomId: placements[0]?.roomId || '',
        spot: placements[0]?.subLocation || '',
        summary: args.restockToPar
          ? `Restocked to par target (${nextQty} ${existing.unit})`
          : `Stock adjusted via Voice Ops (${existing.unit})`,
        before: `${originalTotal} ${existing.unit}`,
        after: `${nextQty} ${existing.unit}`,
        actor: 'Voice Ops AI',
      });
    }
    return {
      mutated: true,
      result: { id: existing.id, name: existing.name, previousQty: originalTotal, currentQty: nextQty, unit: existing.unit },
    };
  }

  if (name === 'create_consumable') {
    const propertyId = String(args.propertyId || '').trim();
    const roomId = String(args.roomId || 'kitchen').trim();
    const itemName = String(args.name || '').trim();
    if (!propertyId || !itemName) {
      return { mutated: false, result: { error: 'propertyId and name are required' } };
    }
    const parLevel = Math.max(1, Number(args.parLevel || 4));
    const currentQty = Math.max(0, Number(args.currentQty ?? 1));
    const newItem: ConsumableItem = {
      id: `con-${Date.now()}`,
      propertyId,
      roomId,
      subLocation: '',
      name: itemName,
      category: String(args.category || CONSUMABLE_CATEGORIES[0]),
      currentQty,
      placements: [{ roomId, subLocation: '', currentQty }],
      parLevel,
      reorderThreshold: Math.max(1, Math.floor(parLevel * 0.4)),
      unit: String(args.unit || 'pcs'),
      unitCost: 0,
      supplier: 'Blinkit / Local Vendor',
    };
    const { roomId: _r, subLocation: _s, currentQty: _q, ...stored } = newItem;
    await db.collection('consumables').insertOne({ ...stored, createdAt: Date.now() });
    await recordAuditEvent(db, {
      type: 'added',
      propertyId,
      itemId: newItem.id,
      itemName: newItem.name,
      roomId,
      spot: '',
      summary: 'Consumable added via Voice Ops AI',
      after: currentQty,
      actor: 'Voice Ops AI',
    });
    return { mutated: true, result: newItem };
  }

  if (name === 'get_audit_history') {
    const propertyId = typeof args.propertyId === 'string' ? args.propertyId : undefined;
    const limit = Math.min(25, Math.max(1, Number(args.limit || 10)));
    const query = propertyId ? { propertyId } : {};
    const events = await db
      .collection('audit')
      .find(query, { projection: { _id: 0 } })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
    return { mutated: false, result: events };
  }

  return { mutated: false, result: { error: `Unknown tool: ${name}` } };
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
      activePropertyId?: string;
    };

    const userMessages = Array.isArray(body.messages) ? body.messages : [];
    if (userMessages.length === 0) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
    }

    const systemPrompt = [
      'You are StockStay Voice Ops AI, an efficient operations assistant for short-term rental (Airbnb) hosts and cleaners.',
      'You have tools to inspect inventory, check low-stock consumables, view/create/update todos, adjust stock, and view audit history.',
      body.activePropertyId
        ? `The user currently has property "${body.activePropertyId}" selected in the UI. Prefer this property when the user does not specify one.`
        : 'If the user does not specify a property, call get_inventory_summary first to see available properties.',
      'Keep replies concise, natural, and easy to read aloud (1-3 short sentences when possible).',
    ].join(' ');

    const conversation: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...userMessages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const executedTools: Array<{ name: string; summary: string }> = [];
    let mutated = false;

    for (let step = 0; step < 5; step++) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: conversation,
          tools: TOOLS,
          tool_choice: 'auto',
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('OpenAI Chat error:', response.status, errText);
        return NextResponse.json({ error: 'OpenAI request failed' }, { status: 502 });
      }

      const data = (await response.json()) as {
        choices: Array<{
          message: {
            role: 'assistant';
            content: string | null;
            tool_calls?: OpenAIToolCall[];
          };
        }>;
      };

      const assistantMsg = data.choices[0]?.message;
      if (!assistantMsg) {
        return NextResponse.json({ error: 'Empty response from OpenAI' }, { status: 502 });
      }

      conversation.push(assistantMsg);

      if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
        return NextResponse.json({
          reply: assistantMsg.content || 'Done.',
          toolCalls: executedTools,
          mutated,
        });
      }

      for (const toolCall of assistantMsg.tool_calls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = JSON.parse(toolCall.function.arguments || '{}');
        } catch {
          parsedArgs = {};
        }

        const { result, mutated: didMutate } = await executeTool(
          toolCall.function.name,
          parsedArgs
        );
        if (didMutate) mutated = true;
        executedTools.push({
          name: toolCall.function.name,
          summary: toolCall.function.name.replace(/_/g, ' '),
        });

        conversation.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
    }

    return NextResponse.json({
      reply: 'I completed the requested operations.',
      toolCalls: executedTools,
      mutated,
    });
  } catch (error) {
    console.error('POST /api/ai/chat failed:', error);
    return NextResponse.json(
      { error: 'Failed to process AI operation' },
      { status: 500 }
    );
  }
}
