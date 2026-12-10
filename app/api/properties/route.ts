import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { Property, RoomDef } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const shortName = String(body.shortName || '').trim() || name;
    const location = String(body.location || '').trim() || 'India';
    const status = String(body.status || 'Ready for Check-In').trim();
    const nextCheckIn = String(body.nextCheckIn || 'TBD').trim();
    const lastGuest = String(body.lastGuest || 'New Listing').trim();
    const assignStandardRooms = body.assignStandardRooms !== false;

    if (!name) {
      return NextResponse.json({ error: 'Property name is required' }, { status: 400 });
    }

    const id = `prop-${Date.now()}`;
    const newProperty: Property = {
      id,
      name,
      shortName,
      location,
      status,
      nextCheckIn,
      lastGuest
    };

    const db = await getDb();
    await db.collection<Property>('properties').insertOne({ ...newProperty });

    let updatedRooms: RoomDef[] | undefined;
    if (assignStandardRooms) {
      await db.collection<RoomDef>('rooms').updateMany(
        { id: { $in: ['living', 'master-bed', 'kitchen', 'bathrooms'] } },
        { $addToSet: { properties: id } }
      );
      updatedRooms = await db
        .collection<RoomDef>('rooms')
        .find({}, { projection: { _id: 0 } })
        .toArray();
    }

    return NextResponse.json(
      { property: newProperty, rooms: updatedRooms },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/properties failed:', error);
    return NextResponse.json(
      { error: 'Failed to create property in MongoDB' },
      { status: 500 }
    );
  }
}
