import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { AssetItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await getDb();
    const col = db.collection<AssetItem>('assets');

    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }
    const existingPlacements = existing.placements?.length ? existing.placements : [{ roomId: existing.roomId, subLocation: existing.subLocation ?? '', condition: existing.condition || 'Good', quantity: 1 }];
    const nextPlacements = Array.isArray(body.placements)
      ? (body.placements as NonNullable<AssetItem['placements']>).map((placement) => ({
          ...placement,
          subLocation: typeof placement.subLocation === 'string' ? placement.subLocation.trim() : '',
          quantity: Math.max(1, Number(placement.quantity) || 1)
        }))
      : existingPlacements;
    const firstPlacement = nextPlacements[0];
    const previousCondition = existingPlacements[0]?.condition || 'Good';

    const incomingPhoto = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : undefined;
    if (incomingPhoto && (!/^data:image\/(jpeg|png|webp);base64,/.test(incomingPhoto) || incomingPhoto.length > 900_000)) {
      return NextResponse.json({ error: 'Photo must be a JPEG, PNG, or WebP under 650 KB' }, { status: 400 });
    }
    const nextPhotoDataUrl = incomingPhoto || (body.removePhoto ? undefined : existing.photoDataUrl);
    const updates: Partial<AssetItem> = {
      name: typeof body.name === 'string' ? body.name.trim() || existing.name : existing.name,
      brandModel: typeof body.brandModel === 'string' ? body.brandModel : existing.brandModel,
      purchaseDate: typeof body.purchaseDate === 'string' ? body.purchaseDate : existing.purchaseDate,
      purchaseCost: typeof body.purchaseCost === 'number' ? Math.max(0, body.purchaseCost) : existing.purchaseCost,
      warrantyExpiry: typeof body.warrantyExpiry === 'string' ? body.warrantyExpiry : existing.warrantyExpiry,
      serialId: typeof body.serialId === 'string' ? body.serialId : existing.serialId,
      condition: firstPlacement?.condition || (typeof body.condition === 'string' ? body.condition : previousCondition),
      roomId: firstPlacement?.roomId || existing.roomId,
      placements: nextPlacements,
      subLocation: firstPlacement ? firstPlacement.subLocation : (existing.subLocation ?? ''),
      notes: typeof body.notes === 'string' ? body.notes : existing.notes,
      repairEstimate:
        typeof body.repairEstimate === 'number'
          ? Math.max(0, body.repairEstimate)
          : existing.repairEstimate,
      ...(nextPhotoDataUrl ? { photoDataUrl: nextPhotoDataUrl } : {})
    };

    const { condition: _condition, roomId: _roomId, subLocation: _subLocation, activePlacementRoomId: _activePlacementRoomId, ...storedUpdates } = updates;
    await col.updateOne({ id }, { $set: storedUpdates, $unset: { condition: '', roomId: '', subLocation: '', activePlacementRoomId: '', ...(body.removePhoto ? { photoDataUrl: '' } : {}) } });

    if (previousCondition !== updates.condition) {
      await recordAuditEvent(db, {
        type: 'condition', propertyId: existing.propertyId, itemId: existing.id,
        itemName: existing.name, roomId: updates.roomId || existing.roomId,
        spot: updates.subLocation || existing.subLocation,
        summary: `Condition updated to ${updates.condition}${updates.notes !== existing.notes ? ` (${updates.notes})` : ''}`,
        before: previousCondition, after: updates.condition, actor: 'Host / Inspector'
      });
    }
    if (existingPlacements[0]?.roomId !== updates.roomId || (existingPlacements[0]?.subLocation ?? '') !== (updates.subLocation ?? '')) {
      const prevSpotLabel = existingPlacements[0]?.subLocation || 'No folder';
      const nextSpotLabel = updates.subLocation || 'No folder';
      await recordAuditEvent(db, {
        type: 'spot', propertyId: existing.propertyId, itemId: existing.id,
        itemName: updates.name || existing.name, roomId: updates.roomId || existing.roomId,
        spot: updates.subLocation ?? '',
        summary: `Moved from ${prevSpotLabel} to ${nextSpotLabel}`,
        before: prevSpotLabel, after: nextSpotLabel, actor: 'Host / Admin'
      });
    }

    return NextResponse.json({ ...existing, ...updates, photoDataUrl: nextPhotoDataUrl });
  } catch (error) {
    console.error('PATCH /api/assets/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to update asset in MongoDB' },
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
    const col = db.collection<AssetItem>('assets');
    const existing = await col.findOne({ id }, { projection: { _id: 0 } });
    if (!existing) return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }
    await recordAuditEvent(db, {
      type: 'removed', propertyId: existing.propertyId, itemId: existing.id,
      itemName: existing.name, roomId: existing.placements?.[0]?.roomId || existing.roomId || '', spot: existing.placements?.[0]?.subLocation || existing.subLocation || '',
      summary: 'Fixed asset removed from inventory', before: existing.placements?.[0]?.condition || existing.condition,
      actor: 'Host / Admin'
    });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/assets/[id] failed:', error);
    return NextResponse.json(
      { error: 'Failed to delete asset in MongoDB' },
      { status: 500 }
    );
  }
}
