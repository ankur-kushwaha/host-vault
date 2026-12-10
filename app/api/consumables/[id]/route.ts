import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { ConsumableItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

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

    const nextSpot = typeof body.subLocation === 'string'
      ? body.subLocation.trim() || 'General Room Area'
      : existing.subLocation;
    await col.updateOne({ id }, { $set: { currentQty: nextQty, subLocation: nextSpot } });

    if (nextQty !== existing.currentQty) {
      await recordAuditEvent(db, {
        type: body.restockToPar ? 'restock' : 'stock',
        propertyId: existing.propertyId, itemId: existing.id, itemName: existing.name,
        roomId: existing.roomId, spot: existing.subLocation,
        summary: body.restockToPar ? `Restocked to par target (${nextQty} ${existing.unit})` : `Stock adjusted (${existing.unit})`,
        before: `${existing.currentQty} ${existing.unit}`, after: `${nextQty} ${existing.unit}`, actor: 'Host / Admin'
      });
    }
    if (nextSpot !== existing.subLocation) {
      await recordAuditEvent(db, {
        type: 'spot', propertyId: existing.propertyId, itemId: existing.id,
        itemName: existing.name, roomId: existing.roomId, spot: nextSpot,
        summary: `Moved spot from ${existing.subLocation} to ${nextSpot}`,
        before: existing.subLocation, after: nextSpot, actor: 'Host / Admin'
      });
    }

    return NextResponse.json({ ...existing, currentQty: nextQty, subLocation: nextSpot });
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
    const col = db.collection<ConsumableItem>('consumables');
    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    }
    await recordAuditEvent(db, {
      type: 'removed', propertyId: existing.propertyId, itemId: existing.id,
      itemName: existing.name, roomId: existing.roomId, spot: existing.subLocation,
      summary: 'Consumable removed from inventory', before: existing.currentQty,
      actor: 'Host / Admin'
    });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/consumables/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete consumable in MongoDB' },
      { status: 500 }
    );
  }
}
