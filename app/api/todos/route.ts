import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { TodoItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const propertyId = request.nextUrl.searchParams.get('propertyId');
    const query = propertyId ? { propertyId } : {};
    const todos = await db
      .collection<TodoItem>('todos')
      .find(query, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    return NextResponse.json(todos);
  } catch (error) {
    console.error('GET /api/todos failed:', error);
    return NextResponse.json({ error: 'Failed to load todos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const propertyId = typeof body.propertyId === 'string' ? body.propertyId.trim() : '';

    if (!title || !propertyId) {
      return NextResponse.json(
        { error: 'title and propertyId are required' },
        { status: 400 }
      );
    }

    const todo: TodoItem = {
      id: `todo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      propertyId,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    const db = await getDb();
    await db.collection<TodoItem>('todos').insertOne({ ...todo });
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error('POST /api/todos failed:', error);
    return NextResponse.json({ error: 'Failed to create todo' }, { status: 500 });
  }
}
