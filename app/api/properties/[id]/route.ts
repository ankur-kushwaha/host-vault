import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { Property, RoomDef } from '@/lib/types';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await getDb();
    const col = db.collection<Property>('properties');

    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    const updates: Property = {
      ...existing,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
      shortName:
        typeof body.shortName === 'string' && body.shortName.trim()
          ? body.shortName.trim()
          : existing.shortName,
      location:
        typeof body.location === 'string' && body.location.trim()
          ? body.location.trim()
          : existing.location,
      status: typeof body.status === 'string' && body.status.trim() ? body.status.trim() : existing.status,
      nextCheckIn:
        typeof body.nextCheckIn === 'string' && body.nextCheckIn.trim()
          ? body.nextCheckIn.trim()
          : existing.nextCheckIn,
      lastGuest:
        typeof body.lastGuest === 'string' && body.lastGuest.trim()
          ? body.lastGuest.trim()
          : existing.lastGuest
    };

    await col.updateOne({ id }, { $set: updates });
    return NextResponse.json(updates);
  } catch (error) {
    console.error('PATCH /api/properties/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to update property in MongoDB' },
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
    const propsCol = db.collection<Property>('properties');

    const count = await propsCol.countDocuments();
    if (count <= 1) {
      return NextResponse.json(
        { error: 'At least one active property is required' },
        { status: 400 }
      );
    }

    const res = await propsCol.deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    // Clean up property references from rooms and delete property-scoped inventory
    await Promise.all([
      db.collection<RoomDef>('rooms').updateMany({}, { $pull: { properties: id } }),
      db.collection('consumables').deleteMany({ propertyId: id }),
      db.collection('assets').deleteMany({ propertyId: id })
    ]);

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/properties/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete property in MongoDB' },
      { status: 500 }
    );
  }
}
