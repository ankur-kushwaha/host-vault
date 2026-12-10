import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { ConsumableItem } from '@/lib/types';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await getDb();
    const col = db.collection<ConsumableItem>('consumables');

    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) {
      return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    }

    let nextQty = existing.currentQty;
    if (body.restockToPar) {
      nextQty = existing.parLevel;
    } else if (typeof body.delta === 'number') {
      nextQty = Math.max(0, existing.currentQty + body.delta);
    } else if (typeof body.currentQty === 'number') {
      nextQty = Math.max(0, body.currentQty);
    }

    await col.updateOne({ id }, { $set: { currentQty: nextQty } });

    return NextResponse.json({ ...existing, currentQty: nextQty });
  } catch (error) {
    console.error('PATCH /api/consumables/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to update consumable in MongoDB' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const res = await db.collection<ConsumableItem>('consumables').deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/consumables/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete consumable in MongoDB' },
      { status: 500 }
    );
  }
}
