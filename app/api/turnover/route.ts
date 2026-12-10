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
        const nextQty = Math.max(0, con.currentQty - used);
        return {
          updateOne: {
            filter: { id: con.id, propertyId },
            update: { $set: { currentQty: nextQty } }
          }
        };
      });
      if (ops.length > 0) {
        await consumablesCol.bulkWrite(ops);
        await Promise.all(targetCons.map((item) => {
          const used = consumableUsage[item.id] || 0;
          const nextQty = Math.max(0, item.currentQty - used);
          return used > 0 ? recordAuditEvent(db, {
            type: 'turnover', propertyId: item.propertyId, itemId: item.id,
            itemName: item.name, roomId: item.roomId, spot: item.subLocation,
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
        const nextNotes = check?.note
          ? `[Checkout Flag • ${asset.subLocation}] ${check.note}`
          : `[Checkout Flag • ${asset.subLocation}] Flagged during guest turnover inspection.`;
        return {
          updateOne: {
            filter: { id: asset.id, propertyId },
            update: {
              $set: {
                condition: 'Needs Repair',
                notes: nextNotes
              }
            }
          }
        };
      });
      if (ops.length > 0) {
        await assetsCol.bulkWrite(ops);
        await Promise.all(targetAssets.map((asset) => {
          const check = assetChecks[asset.id];
          if (check?.status !== 'Flagged') return Promise.resolve();
          return recordAuditEvent(db, {
            type: 'condition', propertyId: asset.propertyId, itemId: asset.id,
            itemName: asset.name, roomId: asset.roomId, spot: asset.subLocation,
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

    const [updatedConsumables, updatedAssets] = await Promise.all([
      consumablesCol.find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
      assetsCol.find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
    ]);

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
