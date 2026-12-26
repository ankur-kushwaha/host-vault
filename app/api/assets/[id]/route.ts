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
      condition: typeof body.condition === 'string' ? body.condition : existing.condition,
      roomId: typeof body.roomId === 'string' ? body.roomId : existing.roomId,
      ...(Array.isArray(body.placements) ? { placements: body.placements } : {}),
      subLocation:
        typeof body.subLocation === 'string'
          ? body.subLocation.trim() || 'General Room Area'
          : existing.subLocation,
      notes: typeof body.notes === 'string' ? body.notes : existing.notes,
      repairEstimate:
        typeof body.repairEstimate === 'number'
          ? Math.max(0, body.repairEstimate)
          : existing.repairEstimate,
      ...(nextPhotoDataUrl ? { photoDataUrl: nextPhotoDataUrl } : {})
    };

    await col.updateOne({ id }, {
      $set: updates,
      ...(body.removePhoto ? { $unset: { photoDataUrl: '' } } : {})
    });

    if (existing.condition !== updates.condition) {
      await recordAuditEvent(db, {
        type: 'condition', propertyId: existing.propertyId, itemId: existing.id,
        itemName: existing.name, roomId: updates.roomId || existing.roomId,
        spot: updates.subLocation || existing.subLocation,
        summary: `Condition updated to ${updates.condition}${updates.notes !== existing.notes ? ` (${updates.notes})` : ''}`,
        before: existing.condition, after: updates.condition, actor: 'Host / Inspector'
      });
    }
    if (existing.roomId !== updates.roomId || existing.subLocation !== updates.subLocation) {
      await recordAuditEvent(db, {
        type: 'spot', propertyId: existing.propertyId, itemId: existing.id,
        itemName: existing.name, roomId: updates.roomId || existing.roomId,
        spot: updates.subLocation || existing.subLocation,
        summary: `Moved from ${existing.subLocation} to ${updates.subLocation}`,
        before: existing.subLocation, after: updates.subLocation, actor: 'Host / Admin'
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
      itemName: existing.name, roomId: existing.roomId, spot: existing.subLocation,
      summary: 'Fixed asset removed from inventory', before: existing.condition,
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
