import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { SpotFolderMeta } from '@/lib/types';

export const dynamic = 'force-dynamic';

function makeSpotId(propertyId: string, roomId: string, spotName: string): string {
  return `${propertyId}::${roomId}::${spotName.trim().toLowerCase()}`;
}

export async function GET() {
  try {
    const db = await getDb();
    const spots = await db
      .collection<SpotFolderMeta>('spots')
      .find({}, { projection: { _id: 0 } })
      .toArray();
    return NextResponse.json(spots);
  } catch (error) {
    console.error('GET /api/spots failed:', error);
    return NextResponse.json(
      { error: 'Failed to load spot folders from MongoDB' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const propertyId = String(body.propertyId || '').trim();
    const roomId = String(body.roomId || '').trim();
    const spotName = String(body.spotName || '').trim();
    const removePhoto = Boolean(body.removePhoto);
    const incomingPhoto = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : undefined;

    if (!propertyId || !roomId || !spotName) {
      return NextResponse.json(
        { error: 'propertyId, roomId, and spotName are required' },
        { status: 400 }
      );
    }

    if (
      incomingPhoto &&
      (!/^data:image\/(jpeg|png|webp);base64,/.test(incomingPhoto) || incomingPhoto.length > 900_000)
    ) {
      return NextResponse.json(
        { error: 'Photo must be a JPEG, PNG, or WebP under 650 KB' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection<SpotFolderMeta>('spots');
    const id = makeSpotId(propertyId, roomId, spotName);

    if (removePhoto) {
      await col.deleteOne({ id });
      return NextResponse.json({
        id,
        propertyId,
        roomId,
        spotName,
        deleted: true
      });
    }

    if (!incomingPhoto) {
      const existing = await col.findOne({ id }, { projection: { _id: 0 } });
      return NextResponse.json(
        existing ?? { id, propertyId, roomId, spotName }
      );
    }

    const doc: SpotFolderMeta = {
      id,
      propertyId,
      roomId,
      spotName,
      photoDataUrl: incomingPhoto,
      updatedAt: new Date().toISOString()
    };

    await col.updateOne({ id }, { $set: doc }, { upsert: true });
    return NextResponse.json(doc);
  } catch (error) {
    console.error('PATCH /api/spots failed:', error);
    return NextResponse.json(
      { error: 'Failed to update spot folder in MongoDB' },
      { status: 500 }
    );
  }
}
