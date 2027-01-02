import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { TodoItem } from '@/lib/types';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updates: Partial<TodoItem> = {};

    if (typeof body.completed === 'boolean') {
      updates.completed = body.completed;
      updates.completedAt = body.completed ? new Date().toISOString() : undefined;
    }
    if (typeof body.title === 'string' && body.title.trim()) {
      updates.title = body.title.trim();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid updates provided' }, { status: 400 });
    }

    const db = await getDb();
    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, ''> = {};

    if ('completed' in updates) setFields.completed = updates.completed;
    if ('title' in updates) setFields.title = updates.title;
    if (updates.completedAt) {
      setFields.completedAt = updates.completedAt;
    } else if ('completed' in updates && !updates.completed) {
      unsetFields.completedAt = '';
    }

    const updateOp: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateOp.$unset = unsetFields;
    }

    const result = await db
      .collection<TodoItem>('todos')
      .findOneAndUpdate(
        { id },
        updateOp,
        { returnDocument: 'after', projection: { _id: 0 } }
      );

    if (!result) {
      return NextResponse.json({ error: 'Todo not found' }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('PATCH /api/todos/[id] failed:', error);
    return NextResponse.json({ error: 'Failed to update todo' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const result = await db.collection<TodoItem>('todos').deleteOne({ id });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Todo not found' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/todos/[id] failed:', error);
    return NextResponse.json({ error: 'Failed to delete todo' }, { status: 500 });
  }
}
