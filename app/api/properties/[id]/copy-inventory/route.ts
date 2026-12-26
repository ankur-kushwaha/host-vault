import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { AssetItem, ConsumableItem, Property, RoomDef } from '@/lib/types';

type CopyOptions = {
  targetPropertyId?: string;
  copyAssets?: boolean;
  copyConsumables?: boolean;
  roomMap?: Record<string, string>;
  duplicateMode?: 'separate' | 'merge' | 'skip';
};

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id: sourcePropertyId } = await context.params;
    const body = await req.json() as CopyOptions;
    const targetPropertyId = String(body.targetPropertyId || '');
    if (!targetPropertyId || targetPropertyId === sourcePropertyId) {
      return NextResponse.json({ error: 'Choose a different destination property' }, { status: 400 });
    }
    if (!body.copyAssets && !body.copyConsumables) {
      return NextResponse.json({ error: 'Choose at least one inventory type' }, { status: 400 });
    }

    const db = await getDb();
    const properties = db.collection<Property>('properties');
    const [source, target] = await Promise.all([
      properties.findOne({ id: sourcePropertyId }),
      properties.findOne({ id: targetPropertyId })
    ]);
    if (!source || !target) return NextResponse.json({ error: 'Source or destination property was not found' }, { status: 404 });

    const roomsCol = db.collection<RoomDef>('rooms');
    const targetRooms = await roomsCol.find({ properties: targetPropertyId }).toArray();
    const validTargetRoomIds = new Set(targetRooms.map((room) => room.id));
    const mapRoom = (roomId: string) => {
      const mapped = body.roomMap?.[roomId];
      return mapped && validTargetRoomIds.has(mapped) ? mapped : '';
    };
    const duplicateMode = body.duplicateMode || 'separate';
    const now = Date.now();
    let added = 0;
    let merged = 0;
    let skipped = 0;
    const copiedAssets: AssetItem[] = [];
    const copiedConsumables: ConsumableItem[] = [];

    if (body.copyConsumables) {
      const col = db.collection<ConsumableItem & { createdAt?: number }>('consumables');
      const [sourceItems, fetchedDestinationItems] = await Promise.all([
        col.find({ propertyId: sourcePropertyId }, { projection: { _id: 0 } }).toArray(),
        col.find({ propertyId: targetPropertyId }, { projection: { _id: 0 } }).toArray()
      ]);
      const destinationItems: (ConsumableItem & { createdAt?: number })[] = fetchedDestinationItems;
      for (const item of sourceItems) {
        const placements = (item.placements?.length ? item.placements : [{ roomId: item.roomId, subLocation: item.subLocation, currentQty: item.currentQty }])
          .map((placement) => ({ ...placement, roomId: mapRoom(placement.roomId) }))
          .filter((placement) => placement.roomId);
        if (!placements.length) { skipped++; continue; }
        const roomId = placements[0].roomId;
        const subLocation = placements[0].subLocation || item.subLocation;
        const matching = destinationItems.find((candidate) => candidate.name.trim().toLowerCase() === item.name.trim().toLowerCase());
        if (matching && duplicateMode === 'skip') { skipped++; continue; }
        if (matching && duplicateMode === 'merge') {
          const oldPlacements = matching.placements?.length ? matching.placements : [{ roomId: matching.roomId, subLocation: matching.subLocation, currentQty: matching.currentQty }];
          for (const placement of placements) {
            const existing = oldPlacements.find((candidate) => candidate.roomId === placement.roomId && candidate.subLocation === placement.subLocation);
            if (existing) existing.currentQty += placement.currentQty;
            else oldPlacements.push({ ...placement });
          }
          const nextQty = oldPlacements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
          const updates = { placements: oldPlacements };
          await col.updateOne({ id: matching.id }, { $set: updates, $unset: { roomId: '', subLocation: '', currentQty: '' } });
          const saved = { ...matching, ...updates, roomId: oldPlacements[0]?.roomId || '', subLocation: oldPlacements[0]?.subLocation || 'General Room Area', currentQty: nextQty };
          copiedConsumables.push(saved);
          const index = destinationItems.findIndex((candidate) => candidate.id === matching.id);
          if (index >= 0) destinationItems[index] = saved;
          merged++;
          continue;
        }
        const clone: ConsumableItem & { createdAt: number } = {
          ...item,
          id: `con-${randomUUID()}`,
          propertyId: targetPropertyId,
          roomId,
          subLocation,
          placements,
          currentQty: placements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0),
          ...(item.photoDataUrl ? { photoDataUrl: item.photoDataUrl } : {}),
          createdAt: now
        };
        const { roomId: _roomId, subLocation: _subLocation, currentQty: _currentQty, ...storedClone } = clone;
        //@ts-ignore
        await col.insertOne(storedClone);
        copiedConsumables.push(clone);
        destinationItems.push(storedClone as typeof clone);
        added++;
      }
    }

    if (body.copyAssets) {
      const col = db.collection<AssetItem & { createdAt?: number }>('assets');
      const [sourceItems, destinationItems] = await Promise.all([
        col.find({ propertyId: sourcePropertyId }, { projection: { _id: 0 } }).toArray(),
        col.find({ propertyId: targetPropertyId }, { projection: { _id: 0 } }).toArray()
      ]);
      for (const item of sourceItems) {
        const placements = (item.placements?.length ? item.placements : [{ roomId: item.roomId, subLocation: item.subLocation, condition: item.condition, quantity: 1 }])
          .map((placement) => ({ ...placement, roomId: mapRoom(placement.roomId) }))
          .filter((placement) => placement.roomId);
        if (!placements.length) { skipped++; continue; }
        if (duplicateMode === 'skip') {
          const exists = destinationItems.some((candidate) => candidate.name.trim().toLowerCase() === item.name.trim().toLowerCase());
          if (exists) { skipped++; continue; }
        }
        const clone: AssetItem & { createdAt: number } = {
          ...item,
          id: `ast-${randomUUID()}`,
          propertyId: targetPropertyId,
          roomId: placements[0].roomId,
          subLocation: placements[0].subLocation || item.subLocation,
          condition: placements[0].condition || item.condition,
          placements,
          createdAt: now
        };
        const { roomId: _roomId, subLocation: _subLocation, condition: _condition, ...storedClone } = clone;
        //@ts-ignore
        await col.insertOne(storedClone);
        copiedAssets.push(clone);
        added++;
      }
    }

    return NextResponse.json({ assets: copiedAssets, consumables: copiedConsumables, summary: { added, merged, skipped } });
  } catch (error) {
    console.error('POST /api/properties/[id]/copy-inventory failed:', error);
    return NextResponse.json({ error: 'Failed to copy inventory' }, { status: 500 });
  }
}
