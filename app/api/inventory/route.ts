import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { getInventoryFromDb } from '@/lib/seed-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await getDb();
    const data = await getInventoryFromDb(db);
    return NextResponse.json(data);
  } catch (error) {
    console.error('GET /api/inventory failed:', error);
    return NextResponse.json(
      { error: 'Failed to load inventory from MongoDB' },
      { status: 500 }
    );
  }
}
