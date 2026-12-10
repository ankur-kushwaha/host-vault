import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { resetDatabaseToDefaults } from '@/lib/seed-data';

export async function POST() {
  try {
    const db = await getDb();
    const data = await resetDatabaseToDefaults(db);
    return NextResponse.json(data);
  } catch (error) {
    console.error('POST /api/seed failed:', error);
    return NextResponse.json(
      { error: 'Failed to reset database to defaults' },
      { status: 500 }
    );
  }
}
