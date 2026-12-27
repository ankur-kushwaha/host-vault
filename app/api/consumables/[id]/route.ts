import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { ConsumableItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await getDb();
    const col = db.collection<ConsumableItem>('consumables');

    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) {
      return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    }

    const nextParLevel = typeof body.parLevel === 'number' ? Math.max(1, body.parLevel) : existing.parLevel;
    const placementRoomId = typeof body.placementRoomId === 'string' ? body.placementRoomId : '';
    const originalPlacements = existing.placements || [{ roomId: existing.roomId, subLocation: existing.subLocation ?? '', currentQty: existing.currentQty || 0 }];
    const originalTotalQty = originalPlacements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
    let nextPlacements = Array.isArray(body.placements)
      ? (body.placements as NonNullable<ConsumableItem['placements']>).map((placement) => ({
          ...placement,
          subLocation: typeof placement.subLocation === 'string' ? placement.subLocation.trim() : '',
          currentQty: Math.max(0, Number(placement.currentQty) || 0)
        }))
      : originalPlacements;
    let nextQty = originalTotalQty;
    if (Array.isArray(body.placements)) {
      nextQty = nextPlacements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
    } else if (placementRoomId && nextPlacements?.length) {
      nextPlacements = nextPlacements.map((placement) => placement.roomId !== placementRoomId ? placement : {
        ...placement,
        currentQty: body.restockToPar ? nextParLevel : typeof body.delta === 'number' ? Math.max(0, placement.currentQty + body.delta) : typeof body.currentQty === 'number' ? Math.max(0, body.currentQty) : placement.currentQty,
        ...(typeof body.subLocation === 'string' ? { subLocation: body.subLocation.trim() } : {})
      });
      nextQty = nextPlacements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
    } else if (body.restockToPar) nextQty = nextParLevel;
    else if (typeof body.delta === 'number') nextQty = Math.max(0, originalTotalQty + body.delta);
    else if (typeof body.currentQty === 'number') nextQty = Math.max(0, body.currentQty);

    const nextSpot = typeof body.subLocation === 'string'
      ? body.subLocation.trim()
      : originalPlacements[0]?.subLocation ?? '';
    const incomingPhoto = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : undefined;
    if (incomingPhoto && (!/^data:image\/(jpeg|png|webp);base64,/.test(incomingPhoto) || incomingPhoto.length > 900_000)) {
      return NextResponse.json({ error: 'Photo must be a JPEG, PNG, or WebP under 650 KB' }, { status: 400 });
    }
    const nextPhotoDataUrl = incomingPhoto || (body.removePhoto ? undefined : existing.photoDataUrl);
    const firstPlacement = nextPlacements[0];
    const updates: Partial<ConsumableItem> = {
      currentQty: nextQty,
      parLevel: nextParLevel,
      subLocation: firstPlacement ? firstPlacement.subLocation : nextSpot,
      name: typeof body.name === 'string' ? body.name.trim() || existing.name : existing.name,
      category: typeof body.category === 'string' ? body.category : existing.category,
      roomId: firstPlacement?.roomId || (typeof body.roomId === 'string' ? body.roomId : existing.roomId),
      placements: nextPlacements,
      unit: typeof body.unit === 'string' ? body.unit.trim() || existing.unit : existing.unit,
      unitCost: typeof body.unitCost === 'number' ? Math.max(0, body.unitCost) : existing.unitCost,
      ...(nextPhotoDataUrl ? { photoDataUrl: nextPhotoDataUrl } : {})
    };
    const { currentQty: _currentQty, roomId: _roomId, subLocation: _subLocation, activePlacementRoomId: _activePlacementRoomId, ...storedUpdates } = updates;
    await col.updateOne({ id }, { $set: storedUpdates, $unset: { roomId: '', subLocation: '', currentQty: '', activePlacementRoomId: '', ...(body.removePhoto ? { photoDataUrl: '' } : {}) } });

    if (nextQty !== originalTotalQty) {
      await recordAuditEvent(db, {
        type: body.restockToPar ? 'restock' : 'stock',
        propertyId: existing.propertyId, itemId: existing.id, itemName: existing.name,
        roomId: originalPlacements[0]?.roomId || '', spot: originalPlacements[0]?.subLocation || '',
        summary: body.restockToPar ? `Restocked to par target (${nextQty} ${existing.unit})` : `Stock adjusted (${existing.unit})`,
        before: `${originalTotalQty} ${existing.unit}`, after: `${nextQty} ${existing.unit}`, actor: 'Host / Admin'
      });
    }
    if ((updates.subLocation ?? '') !== (originalPlacements[0]?.subLocation ?? '') || updates.roomId !== originalPlacements[0]?.roomId) {
      const prevSpotLabel = originalPlacements[0]?.subLocation || 'No folder';
      const nextSpotLabel = updates.subLocation || 'No folder';
      await recordAuditEvent(db, {
        type: 'spot', propertyId: existing.propertyId, itemId: existing.id,
        itemName: updates.name || existing.name, roomId: updates.roomId || originalPlacements[0]?.roomId || '', spot: updates.subLocation ?? '',
        summary: `Moved from ${originalPlacements[0]?.roomId} / ${prevSpotLabel} to ${updates.roomId} / ${nextSpotLabel}`,
        before: `${originalPlacements[0]?.roomId} / ${prevSpotLabel}`, after: `${updates.roomId} / ${nextSpotLabel}`, actor: 'Host / Admin'
      });
    }

    return NextResponse.json({ ...existing, ...updates, photoDataUrl: nextPhotoDataUrl });
  } catch (error) {
    console.error('PATCH /api/consumables/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to update consumable in MongoDB' },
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
    const col = db.collection<ConsumableItem>('consumables');
    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Consumable not found' }, { status: 404 });
    }
    await recordAuditEvent(db, {
      type: 'removed', propertyId: existing.propertyId, itemId: existing.id,
      itemName: existing.name, roomId: existing.placements?.[0]?.roomId || existing.roomId || '', spot: existing.placements?.[0]?.subLocation || existing.subLocation || '',
      summary: 'Consumable removed from inventory', before: existing.placements?.reduce((sum, placement) => sum + placement.currentQty, 0) ?? existing.currentQty,
      actor: 'Host / Admin'
    });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/consumables/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete consumable in MongoDB' },
      { status: 500 }
    );
  }
}
