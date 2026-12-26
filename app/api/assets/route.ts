import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { AssetItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Asset name is required' }, { status: 400 });
    }

    const photoDataUrl = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : undefined;
    if (photoDataUrl && (!/^data:image\/(jpeg|png|webp);base64,/.test(photoDataUrl) || photoDataUrl.length > 900_000)) {
      return NextResponse.json({ error: 'Photo must be a JPEG, PNG, or WebP under 650 KB' }, { status: 400 });
    }

    const newAsset: AssetItem = {
      id: `ast-${Date.now()}`,
      propertyId: String(body.propertyId),
      roomId: String(body.roomId),
      subLocation: String(body.subLocation || '').trim() || 'General Room Area',
      name,
      brandModel: String(body.brandModel || 'Standard Model'),
      purchaseDate: String(body.purchaseDate || '2026-12-10'),
      purchaseCost: Math.max(0, Number(body.purchaseCost || 0)),
      warrantyExpiry: String(body.warrantyExpiry || 'N/A'),
      serialId: String(body.serialId || `TAG-${Math.floor(1000 + Math.random() * 9000)}`),
      condition: String(body.condition || 'Excellent'),
      notes: String(body.notes || 'Added to room asset register.'),
      repairEstimate: Math.max(0, Number(body.repairEstimate || 0)),
      ...(photoDataUrl ? { photoDataUrl } : {})
    };

    const db = await getDb();
    const { roomId: _roomId, subLocation: _subLocation, condition: _condition, ...storedAsset } = newAsset;
    await db.collection('assets').insertOne({ ...storedAsset, placements: [{ roomId: newAsset.roomId, subLocation: newAsset.subLocation, condition: newAsset.condition, quantity: 1 }], createdAt: Date.now() });
    await recordAuditEvent(db, {
      type: 'added', propertyId: newAsset.propertyId, itemId: newAsset.id,
      itemName: newAsset.name, roomId: newAsset.roomId, spot: newAsset.subLocation,
      summary: 'Fixed asset added to inventory', after: newAsset.condition,
      actor: 'Host / Admin'
    });

    return NextResponse.json(newAsset, { status: 201 });
  } catch (error) {
    console.error('POST /api/assets failed:', error);
    return NextResponse.json(
      { error: 'Failed to create asset in MongoDB' },
      { status: 500 }
    );
  }
}
