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
    const newSpotName = typeof body.newSpotName === 'string' ? body.newSpotName.trim() : '';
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
    const oldId = makeSpotId(propertyId, roomId, spotName);
    const targetSpotName = newSpotName || spotName;
    const isRenaming = Boolean(newSpotName && newSpotName !== spotName);
    const id = makeSpotId(propertyId, roomId, targetSpotName);

    if (isRenaming) {
      const escaped = spotName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const spotRegex = new RegExp(`^\\s*${escaped}\\s*$`, 'i');

      // Update top-level subLocation on assets & consumables
      await Promise.all([
        db.collection('assets').updateMany(
          { propertyId, roomId, subLocation: spotRegex },
          { $set: { subLocation: targetSpotName } }
        ),
        db.collection('assets').updateMany(
          { propertyId, 'placements.roomId': roomId, 'placements.subLocation': spotRegex },
          { $set: { 'placements.$[elem].subLocation': targetSpotName } },
          { arrayFilters: [{ 'elem.roomId': roomId, 'elem.subLocation': spotRegex }] }
        ),
        db.collection('consumables').updateMany(
          { propertyId, roomId, subLocation: spotRegex },
          { $set: { subLocation: targetSpotName } }
        ),
        db.collection('consumables').updateMany(
          { propertyId, 'placements.roomId': roomId, 'placements.subLocation': spotRegex },
          { $set: { 'placements.$[elem].subLocation': targetSpotName } },
          { arrayFilters: [{ 'elem.roomId': roomId, 'elem.subLocation': spotRegex }] }
        )
      ]);

      // Move existing spot photo metadata if no new photo or removal was specified
      if (!removePhoto && !incomingPhoto) {
        const existingOld = await col.findOne({ id: oldId }, { projection: { _id: 0 } });
        if (existingOld) {
          await col.deleteOne({ id: oldId });
          const movedDoc: SpotFolderMeta = {
            ...existingOld,
            id,
            spotName: targetSpotName,
            updatedAt: new Date().toISOString()
          };
          await col.updateOne({ id }, { $set: movedDoc }, { upsert: true });
          return NextResponse.json(movedDoc);
        }
      } else if (oldId !== id) {
        await col.deleteOne({ id: oldId });
      }
    }

    if (removePhoto) {
      await col.deleteOne({ id });
      return NextResponse.json({
        id,
        propertyId,
        roomId,
        spotName: targetSpotName,
        deleted: true
      });
    }

    if (!incomingPhoto) {
      const existing = await col.findOne({ id }, { projection: { _id: 0 } });
      return NextResponse.json(
        existing ?? { id, propertyId, roomId, spotName: targetSpotName }
      );
    }

    const doc: SpotFolderMeta = {
      id,
      propertyId,
      roomId,
      spotName: targetSpotName,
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
