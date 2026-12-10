import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { DEFAULT_SETTINGS, ensureSeeded } from '@/lib/seed-data';
import type { AppSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeeded(db);
    const settings =
      (await db
        .collection<AppSettings>('settings')
        .findOne({ id: 'app-settings' }, { projection: { _id: 0 } })) ?? {
        ...DEFAULT_SETTINGS
      };
    return NextResponse.json(settings);
  } catch (error) {
    console.error('GET /api/settings failed:', error);
    return NextResponse.json(
      { error: 'Failed to load settings from MongoDB' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const db = await getDb();
    await ensureSeeded(db);

    const col = db.collection<AppSettings>('settings');
    const existing =
      (await col.findOne({ id: 'app-settings' }, { projection: { _id: 0 } })) ?? {
        ...DEFAULT_SETTINGS
      };

    const allowedCurrencies = ['INR', 'USD', 'EUR', 'GBP'] as const;
    const currency = allowedCurrencies.includes(body.currency)
      ? body.currency
      : existing.currency;

    const updated: AppSettings = {
      ...existing,
      workspaceName:
        typeof body.workspaceName === 'string' && body.workspaceName.trim()
          ? body.workspaceName.trim()
          : existing.workspaceName,
      workspaceSubtitle:
        typeof body.workspaceSubtitle === 'string' && body.workspaceSubtitle.trim()
          ? body.workspaceSubtitle.trim()
          : existing.workspaceSubtitle,
      managerName:
        typeof body.managerName === 'string' && body.managerName.trim()
          ? body.managerName.trim()
          : existing.managerName,
      currency,
      defaultReorderPercent:
        typeof body.defaultReorderPercent === 'number' &&
        Number.isFinite(body.defaultReorderPercent)
          ? Math.min(90, Math.max(5, Math.round(body.defaultReorderPercent)))
          : existing.defaultReorderPercent,
      defaultSupplier:
        typeof body.defaultSupplier === 'string' && body.defaultSupplier.trim()
          ? body.defaultSupplier.trim()
          : existing.defaultSupplier,
      autoFlagTurnoverDamage:
        typeof body.autoFlagTurnoverDamage === 'boolean'
          ? body.autoFlagTurnoverDamage
          : existing.autoFlagTurnoverDamage,
      includeSpotInReorderExport:
        typeof body.includeSpotInReorderExport === 'boolean'
          ? body.includeSpotInReorderExport
          : existing.includeSpotInReorderExport
    };

    await col.updateOne(
      { id: 'app-settings' },
      { $set: updated },
      { upsert: true }
    );

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/settings failed:', error);
    return NextResponse.json(
      { error: 'Failed to update settings in MongoDB' },
      { status: 500 }
    );
  }
}
