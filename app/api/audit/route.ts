//@ts-nocheck

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { AuditEvent, AuditEventType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const allowedTypes: AuditEventType[] = ['turnover', 'restock', 'stock', 'condition', 'spot', 'added', 'removed'];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const propertyId = searchParams.get('propertyId');
    const itemId = searchParams.get('itemId');
    const type = searchParams.get('type');
    const query = searchParams.get('q')?.trim();
    const filter: Record<string, unknown> = {};
    if (propertyId && propertyId !== 'all') filter.propertyId = propertyId;
    if (itemId) filter.itemId = itemId;
    if (type && type !== 'all' && allowedTypes.includes(type as AuditEventType)) filter.type = type;
    if (query) filter.$or = [
      { itemName: { $regex: query, $options: 'i' } },
      { spot: { $regex: query, $options: 'i' } },
      { summary: { $regex: query, $options: 'i' } }
    ];

    const db = await getDb();
    const events = await db.collection<AuditEvent>('auditEvents')
      .find(filter, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();

    // Surface older checkout records created before the audit event log existed.
    const turnoverFilter = propertyId && propertyId !== 'all'
      ? { propertyId, auditLogged: { $ne: true } }
      : { auditLogged: { $ne: true } };
    const turnovers = await db.collection('turnovers').find(turnoverFilter)
      .sort({ completedAt: -1 }).limit(250).toArray();
    const allConsumables = (await db.collection('consumables').find({}, { projection: { _id: 0 } }).toArray()).map((item) => ({ ...item, roomId: item.placements?.[0]?.roomId || item.roomId || '', subLocation: item.placements?.[0]?.subLocation || item.subLocation || '' }));
    const allAssets = (await db.collection('assets').find({}, { projection: { _id: 0 } }).toArray()).map((item) => ({ ...item, roomId: item.placements?.[0]?.roomId || item.roomId || '', subLocation: item.placements?.[0]?.subLocation || item.subLocation || '' }));
    const consumableById = new Map(allConsumables.map((item) => [item.id, item]));
    const assetById = new Map(allAssets.map((item) => [item.id, item]));
    const historical: AuditEvent[] = [];
    for (const turnover of turnovers) {
      const completedAt = String(turnover.completedAt || '');
      for (const [itemId, rawUsed] of Object.entries((turnover.consumableUsage || {}) as Record<string, unknown>)) {
        const used = Number(rawUsed);
        if (!(used > 0)) continue;
        const item = consumableById.get(itemId);
        historical.push({
          id: `${turnover.id}-con-${itemId}`, type: 'turnover', propertyId: String(turnover.propertyId || ''),
          itemId, itemName: item?.name || 'Inventory item', roomId: item?.roomId || '', spot: item?.subLocation || '',
          summary: `Deducted ${used}${item?.unit ? ` ${item.unit}` : ''} after guest checkout turnover`,
          actor: 'Housekeeping Staff', createdAt: completedAt
        });
      }
      for (const [itemId, rawCheck] of Object.entries((turnover.assetChecks || {}) as Record<string, unknown>)) {
        const check = rawCheck as { status?: string; note?: string };
        if (check?.status !== 'Flagged') continue;
        const item = assetById.get(itemId);
        historical.push({
          id: `${turnover.id}-ast-${itemId}`, type: 'condition', propertyId: String(turnover.propertyId || ''),
          itemId, itemName: item?.name || 'Fixed asset', roomId: item?.roomId || '', spot: item?.subLocation || '',
          summary: `Flagged during guest checkout${check.note ? ` (${check.note})` : ''}`,
          actor: 'Housekeeping Staff', createdAt: completedAt
        });
      }
    }
    const legacyEvents = historical.filter((event) => {
      if (itemId && event.itemId !== itemId) return false;
      if (type && type !== 'all' && allowedTypes.includes(type as AuditEventType) && event.type !== type) return false;
      if (!query) return true;
      return `${event.itemName} ${event.spot} ${event.summary}`.toLowerCase().includes(query.toLowerCase());
    });
    return NextResponse.json([...events, ...legacyEvents].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 500));
  } catch (error) {
    console.error('GET /api/audit failed:', error);
    return NextResponse.json({ error: 'Failed to load audit history' }, { status: 500 });
  }
}
