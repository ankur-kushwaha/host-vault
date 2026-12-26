import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import type { AssetCheck, AssetItem, ConsumableItem } from '@/lib/types';
import { recordAuditEvent } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const propertyId = String(body.propertyId || '');
    const assetChecks: Record<string, AssetCheck> = body.assetChecks || {};
    const consumableUsage: Record<string, number> = body.consumableUsage || {};

    if (!propertyId) {
      return NextResponse.json({ error: 'propertyId is required' }, { status: 400 });
    }

    const db = await getDb();
    const consumablesCol = db.collection<ConsumableItem>('consumables');
    const assetsCol = db.collection<AssetItem>('assets');

    // 1. Deduct used consumables
    const usageEntries = Object.entries(consumableUsage).filter(([, used]) => used > 0);
    if (usageEntries.length > 0) {
      const targetCons = await consumablesCol
        .find({ propertyId, id: { $in: usageEntries.map(([id]) => id) } })
        .toArray();

      const ops = targetCons.map((con) => {
        const used = consumableUsage[con.id] || 0;
        const placements = con.placements?.length ? con.placements : [{ roomId: con.roomId, subLocation: con.subLocation || 'General Room Area', currentQty: con.currentQty || 0 }];
        let remaining = used;
        const nextPlacements = placements.map((placement) => {
          const consumed = Math.min(Math.max(0, placement.currentQty), remaining);
          remaining -= consumed;
          return { ...placement, currentQty: Math.max(0, placement.currentQty - consumed) };
        });
        return {
          updateOne: {
            filter: { id: con.id, propertyId },
            update: { $set: { placements: nextPlacements }, $unset: { currentQty: '', roomId: '', subLocation: '' } }
          }
        };
      });
      if (ops.length > 0) {
        //@ts-ignore
        await consumablesCol.bulkWrite(ops);
        await Promise.all(targetCons.map((item) => {
          const used = consumableUsage[item.id] || 0;
          const currentQty = item.placements?.reduce((sum, placement) => sum + placement.currentQty, 0) ?? item.currentQty ?? 0;
          const nextQty = Math.max(0, currentQty - used);
          const roomId = item.placements?.[0]?.roomId || item.roomId || '';
          const spot = item.placements?.[0]?.subLocation || item.subLocation || '';
          return used > 0 ? recordAuditEvent(db, {
            type: 'turnover', propertyId: item.propertyId, itemId: item.id,
            itemName: item.name, roomId, spot,
            summary: `Deducted ${used} ${item.unit} after guest checkout turnover`,
            before: `${item.currentQty} ${item.unit}`, after: `${nextQty} ${item.unit}`, actor: 'Housekeeping Staff'
          }) : Promise.resolve();
        }));
      }
    }

    // 2. Flag damaged/missing assets (when autoFlagTurnoverDamage is enabled)
    const settingsDoc = await db
      .collection<{ autoFlagTurnoverDamage?: boolean }>('settings')
      .findOne({ id: 'app-settings' });
    const shouldAutoFlag = settingsDoc?.autoFlagTurnoverDamage !== false;

    const flaggedEntries = Object.entries(assetChecks).filter(
      ([, check]) => check && check.status === 'Flagged'
    );
    if (shouldAutoFlag && flaggedEntries.length > 0) {
      const targetAssets = await assetsCol
        .find({ propertyId, id: { $in: flaggedEntries.map(([id]) => id) } })
        .toArray();

      const ops = targetAssets.map((asset) => {
        const check = assetChecks[asset.id];
        const placements = asset.placements?.length ? asset.placements : [{ roomId: asset.roomId, subLocation: asset.subLocation || '', condition: asset.condition || 'Good', quantity: 1 }];
        const nextPlacements = placements.map((placement) => ({ ...placement, condition: 'Needs Repair' }));
        const nextNotes = check?.note
          ? `[Checkout Flag] ${check.note}`
          : '[Checkout Flag] Flagged during guest turnover inspection.';
        return {
          updateOne: {
            filter: { id: asset.id, propertyId },
            update: { $set: { placements: nextPlacements, notes: nextNotes }, $unset: { condition: '', roomId: '', subLocation: '' } }
          }
        };
      });
      if (ops.length > 0) {
        //@ts-ignore
        await assetsCol.bulkWrite(ops);
        await Promise.all(targetAssets.map((asset) => {
          const check = assetChecks[asset.id];
          if (check?.status !== 'Flagged') return Promise.resolve();
          return recordAuditEvent(db, {
            type: 'condition', propertyId: asset.propertyId, itemId: asset.id,
            itemName: asset.name, roomId: asset.placements?.[0]?.roomId || asset.roomId || '', spot: asset.placements?.[0]?.subLocation || asset.subLocation || '',
            summary: `Condition updated to Needs Repair${check.note ? ` (${check.note})` : ''}`,
            before: asset.condition, after: 'Needs Repair', actor: 'Housekeeping Staff'
          });
        }));
      }
    }

    // 3. Log turnover record
    const flaggedCount = flaggedEntries.length;
    const totalUsedItems = Object.values(consumableUsage).reduce((a, b) => a + b, 0);
    await db.collection('turnovers').insertOne({
      id: `trn-${Date.now()}`,
      propertyId,
      assetChecks,
      consumableUsage,
      flaggedCount,
      totalUsedItems,
      auditLogged: true,
      completedAt: new Date().toISOString()
    });

    const [rawConsumables, rawAssets] = await Promise.all([
      consumablesCol.find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
      assetsCol.find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
    ]);
    const updatedConsumables = rawConsumables.map((item) => ({ ...item, roomId: item.placements?.[0]?.roomId || '', subLocation: item.placements?.[0]?.subLocation || 'General Room Area', currentQty: item.placements?.reduce((sum, placement) => sum + placement.currentQty, 0) || 0 }));
    const updatedAssets = rawAssets.map((item) => ({ ...item, roomId: item.placements?.[0]?.roomId || '', subLocation: item.placements?.[0]?.subLocation || 'General Room Area', condition: item.placements?.[0]?.condition || 'Good' }));

    return NextResponse.json({
      consumables: updatedConsumables,
      assets: updatedAssets
    });
  } catch (error) {
    console.error('POST /api/turnover failed:', error);
    return NextResponse.json(
      { error: 'Failed to submit turnover inspection to MongoDB' },
      { status: 500 }
    );
  }
}
