'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, ClipboardCheck, Layers, MapPin, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { assetPlacementRows, assetsForRoom, consumablePlacementRows, consumablesForRoom, formatINR } from '@/lib/inventory-utils';
import type { AssetCheck, AssetItem, ConsumableItem, Property, RoomDef, SpotGroup } from '@/lib/types';
import { RoomIcon } from './RoomIcon';

export function TurnoverInspectionView({
  properties,
  rooms,
  propertyId,
  setPropertyId,
  assets,
  consumables,
  step,
  setStep,
  assetChecks,
  setAssetChecks,
  consumableUsage,
  setConsumableUsage,
  completed,
  onSubmit,
  onExit
}: {
  properties: Property[];
  rooms: RoomDef[];
  propertyId: string;
  setPropertyId: (id: string) => void;
  assets: AssetItem[];
  consumables: ConsumableItem[];
  step: number;
  setStep: React.Dispatch<React.SetStateAction<number>>;
  assetChecks: Record<string, AssetCheck>;
  setAssetChecks: React.Dispatch<React.SetStateAction<Record<string, AssetCheck>>>;
  consumableUsage: Record<string, number>;
  setConsumableUsage: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  completed: boolean;
  onSubmit: () => void;
  onExit: () => void;
}) {
  const currentRoom = rooms[step] || rooms[0];
  const roomAssets = assetsForRoom(assets, currentRoom?.id || '');
  const roomConsumables = consumablesForRoom(consumables, currentRoom?.id || '');
  const currentProp = properties.find((p) => p.id === propertyId);

  // Group current room's assets & consumables by subLocation (Spot / Furniture Zone)
  const spotGroups = useMemo(() => {
    const map: Record<string, SpotGroup> = {};
    roomAssets.forEach((a) => {
      const spot = a.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].assets.push(a);
    });
    roomConsumables.forEach((c) => {
      const spot = c.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].consumables.push(c);
    });
    return Object.values(map);
  }, [roomAssets, roomConsumables]);

  const toggleAssetStatus = (assetId: string, status: string) => {
    setAssetChecks((prev) => ({
      ...prev,
      [assetId]: { status, note: prev[assetId]?.note || '' }
    }));
  };

  const updateAssetNote = (assetId: string, note: string) => {
    setAssetChecks((prev) => ({
      ...prev,
      [assetId]: { status: 'Flagged', note }
    }));
  };

  const adjustUsedConsumable = (conId: string, delta: number, maxAvailable: number) => {
    setConsumableUsage((prev) => {
      const current = prev[conId] || 0;
      const next = Math.max(0, Math.min(maxAvailable, current + delta));
      return { ...prev, [conId]: next };
    });
  };

  if (completed) {
    const flaggedCount = Object.values(assetChecks).filter((c) => c.status === 'Flagged').length;
    const totalUsedItems = Object.values(consumableUsage).reduce((a, b) => a + b, 0);

    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Checkout Inspection Completed!</h2>
        <p className="text-sm text-slate-500 mt-1.5">
          All room & wardrobe/spot checks for <strong>{currentProp?.name}</strong> have been synced to your live inventory.
        </p>

        <div className="grid grid-cols-2 gap-3 my-6 text-left">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block">Consumables Deducted</span>
            <strong className="text-lg font-bold text-slate-900">{totalUsedItems} units</strong>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block">New Asset Flags</span>
            <strong
              className={`text-lg font-bold ${flaggedCount > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
            >
              {flaggedCount} {flaggedCount === 1 ? 'issue' : 'issues'}
            </strong>
          </div>
        </div>

        <button
          onClick={onExit}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
        >
          Return to Action Center
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF385C]">
            Spot-by-Spot Housekeeping Walkthrough
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            Turnover Inspection Mode
          </h1>
          <p className="text-xs text-slate-500">
            Last Guest: {currentProp?.lastGuest} • Check each wardrobe, cabinet, and furniture spot in one pass.
          </p>
        </div>

        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Room Stepper */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {rooms.map((r, idx) => (
          <button
            key={r.id}
            onClick={() => setStep(idx)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${step === idx
              ? 'bg-[#FF385C] text-white shadow-xs'
              : idx < step
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-white text-slate-600 border border-slate-200'
              }`}
          >
            {idx + 1}. {r.name}
          </button>
        ))}
      </div>

      {/* Room Checklist Card Grouped by Spot / Furniture Zone */}
      {currentRoom && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">
              Room {step + 1} of {rooms.length}: {currentRoom.name}
            </h2>
            <span className="text-xs text-slate-500">
              {spotGroups.length} Spots • {roomAssets.length} Assets • {roomConsumables.length}{' '}
              Consumables
            </span>
          </div>

          <div className="p-5 space-y-6">
            {spotGroups.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No inventory items in this room.</p>
            ) : (
              spotGroups.map((spotGroup) => (
                <div
                  key={spotGroup.spotName}
                  className="rounded-2xl border border-indigo-200/70 bg-indigo-50/20 overflow-hidden"
                >
                  {/* Spot Heading */}
                  <div className="px-4 py-2.5 bg-indigo-50/80 border-b border-indigo-200/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-xs sm:text-sm font-bold text-indigo-950">
                        {spotGroup.spotName}
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-700">
                      {spotGroup.assets.length + spotGroup.consumables.length} items to verify
                    </span>
                  </div>

                  <div className="p-4 space-y-3 bg-white">
                    {/* Fixed Assets inside this Spot */}
                    {spotGroup.assets.map((asset) => {
                      const check = assetChecks[asset.id] || { status: 'Intact', note: '' };
                      const isFlagged = check.status === 'Flagged';

                      return (
                        <div
                          key={asset.id}
                          className={`p-3.5 rounded-xl border ${isFlagged ? 'bg-rose-50/40 border-rose-200' : 'bg-white border-slate-200'
                            }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                  ASSET
                                </span>
                                <span className="text-xs text-slate-500">{asset.brandModel}</span>
                              </div>
                              <p className="text-sm font-bold text-slate-900">{asset.name}</p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleAssetStatus(asset.id, 'Intact')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border cursor-pointer ${!isFlagged
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-600 border-slate-200'
                                  }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                Intact
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAssetStatus(asset.id, 'Flagged')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border cursor-pointer ${isFlagged
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50'
                                  }`}
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Flag Issue
                              </button>
                            </div>
                          </div>

                          {isFlagged && (
                            <div className="mt-3">
                              <input
                                type="text"
                                value={check.note}
                                onChange={(e) => updateAssetNote(asset.id, e.target.value)}
                                placeholder="Describe damage or missing item for AirCover report..."
                                className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Consumables inside this Spot */}
                    {spotGroup.consumables.map((con) => {
                      const usedQty = consumableUsage[con.id] || 0;
                      return (
                        <div
                          key={con.id}
                          className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 bg-slate-50/40"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/70">
                                CONSUMABLE
                              </span>
                              <span className="text-xs text-slate-500">
                                In stock: <strong>{con.currentQty} {con.unit}</strong>
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-slate-900">{con.name}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-slate-500 hidden sm:inline">Used:</span>
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => adjustUsedConsumable(con.id, -1, con.currentQty)}
                                disabled={usedQty === 0}
                                className="w-8 h-8 rounded-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-3 text-xs font-bold text-slate-900">{usedQty}</span>
                              <button
                                type="button"
                                onClick={() => adjustUsedConsumable(con.id, 1, con.currentQty)}
                                disabled={usedQty >= con.currentQty}
                                className="w-8 h-8 rounded-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Previous Room
            </button>

            {step < rooms.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: {rooms[step + 1]?.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmit}
                className="px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete Inspection & Sync</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
