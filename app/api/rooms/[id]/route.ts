import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { RoomDef } from '@/lib/types';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await getDb();
    const col = db.collection<RoomDef>('rooms');

    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const updates: RoomDef = {
      ...existing,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
      icon: typeof body.icon === 'string' && body.icon.trim() ? body.icon.trim() : existing.icon,
      properties: Array.isArray(body.properties) ? body.properties : existing.properties
    };

    await col.updateOne({ id }, { $set: updates });
    return NextResponse.json(updates);
  } catch (error) {
    console.error('PATCH /api/rooms/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to update room in MongoDB' },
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
    const col = db.collection<RoomDef>('rooms');

    const count = await col.countDocuments();
    if (count <= 1) {
      return NextResponse.json(
        { error: 'At least one room must remain' },
        { status: 400 }
      );
    }

    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/rooms/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete room in MongoDB' },
      { status: 500 }
    );
  }
}
