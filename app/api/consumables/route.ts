import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { CONSUMABLE_CATEGORIES } from '@/lib/constants';
import type { ConsumableItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Consumable name is required' }, { status: 400 });
    }

    const photoDataUrl = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : undefined;
    if (photoDataUrl && (!/^data:image\/(jpeg|png|webp);base64,/.test(photoDataUrl) || photoDataUrl.length > 900_000)) {
      return NextResponse.json({ error: 'Photo must be a JPEG, PNG, or WebP under 650 KB' }, { status: 400 });
    }

    const db = await getDb();
    const settingsDoc = await db
      .collection<{ defaultReorderPercent?: number; defaultSupplier?: string }>('settings')
      .findOne({ id: 'app-settings' });

    const parLevel = Math.max(1, Number(body.parLevel || 1));
    const placements = Array.isArray(body.placements) && body.placements.length
      ? body.placements.map((placement: { roomId?: unknown; subLocation?: unknown; currentQty?: unknown }) => ({
          roomId: String(placement.roomId || body.roomId),
          subLocation: String(placement.subLocation || '').trim() || 'General Room Area',
          currentQty: Math.max(0, Number(placement.currentQty || 0))
        })).filter((placement: { roomId: string }) => Boolean(placement.roomId))
      : [{ roomId: String(body.roomId), subLocation: String(body.subLocation || '').trim() || 'General Room Area', currentQty: Math.max(0, Number(body.currentQty || 0)) }];
    const currentQty = placements.reduce((sum: number, placement: { currentQty: number }) => sum + placement.currentQty, 0);
    const reorderPct = (settingsDoc?.defaultReorderPercent ?? 40) / 100;
    const newItem: ConsumableItem = {
      id: `con-${Date.now()}`,
      propertyId: String(body.propertyId),
      roomId: placements[0].roomId,
      subLocation: placements[0].subLocation,
      name,
      category: String(body.category || CONSUMABLE_CATEGORIES[0]),
      currentQty,
      placements,
      parLevel,
      reorderThreshold: Math.max(1, Math.floor(parLevel * reorderPct)),
      unit: String(body.unit || 'pcs'),
      unitCost: Math.max(0, Number(body.unitCost || 0)),
      supplier: String(body.supplier || settingsDoc?.defaultSupplier || 'Blinkit / Local Vendor'),
      ...(photoDataUrl ? { photoDataUrl } : {})
    };

    const { roomId: _roomId, subLocation: _subLocation, currentQty: _currentQty, ...storedItem } = newItem;
    await db.collection('consumables').insertOne({ ...storedItem, createdAt: Date.now() });
    await recordAuditEvent(db, {
      type: 'added', propertyId: newItem.propertyId, itemId: newItem.id,
      itemName: newItem.name, roomId: newItem.roomId, spot: newItem.subLocation,
      summary: 'Consumable added to inventory', after: newItem.currentQty,
      actor: 'Host / Admin'
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error) {
    console.error('POST /api/consumables failed:', error);
    return NextResponse.json(
      { error: 'Failed to create consumable in MongoDB' },
      { status: 500 }
    );
  }
}
