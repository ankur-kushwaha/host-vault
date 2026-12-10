import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { CONSUMABLE_CATEGORIES } from '@/lib/constants';
import type { ConsumableItem } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Consumable name is required' }, { status: 400 });
    }

    const parLevel = Math.max(1, Number(body.parLevel || 1));
    const currentQty = Math.max(0, Number(body.currentQty || 0));
    const newItem: ConsumableItem = {
      id: `con-${Date.now()}`,
      propertyId: String(body.propertyId),
      roomId: String(body.roomId),
      subLocation: String(body.subLocation || '').trim() || 'General Room Area',
      name,
      category: String(body.category || CONSUMABLE_CATEGORIES[0]),
      currentQty,
      parLevel,
      reorderThreshold: Math.max(1, Math.floor(parLevel * 0.4)),
      unit: String(body.unit || 'pcs'),
      unitCost: Math.max(0, Number(body.unitCost || 0)),
      supplier: String(body.supplier || 'Blinkit / Local Vendor')
    };

    const db = await getDb();
    await db.collection('consumables').insertOne({
      ...newItem,
      createdAt: Date.now()
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error) {
    console.error('POST /api/consumables failed:', error);
    return NextResponse.json(
      { error: 'Failed to create consumable in MongoDB' },
      { status: 500 }
    );
  }
}
