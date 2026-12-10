import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { RoomDef } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const icon = String(body.icon || 'door');
    const properties: string[] = Array.isArray(body.properties)
      ? body.properties
      : [];

    if (!name) {
      return NextResponse.json({ error: 'Room name is required' }, { status: 400 });
    }

    const id =
      String(body.id || '').trim() ||
      `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;

    const newRoom: RoomDef = { id, name, icon, properties };

    const db = await getDb();
    await db.collection<RoomDef>('rooms').insertOne({ ...newRoom });

    return NextResponse.json(newRoom, { status: 201 });
  } catch (error) {
    console.error('POST /api/rooms failed:', error);
    return NextResponse.json(
      { error: 'Failed to create room in MongoDB' },
      { status: 500 }
    );
  }
}
