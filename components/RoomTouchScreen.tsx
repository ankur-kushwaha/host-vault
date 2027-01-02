'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { AssetItem, ConsumableItem, Property, RoomDef } from '@/lib/types';

interface RoomTouchScreenProps {
  room: RoomDef;
  properties: Property[];
  initialPropertyId?: string;
  initialConsumables: ConsumableItem[];
  initialAssets: AssetItem[];
}

type FilterTab = 'all' | 'low' | 'consumables' | 'assets';

const CONDITION_OPTIONS = ['Good', 'Fair', 'Needs Repair', 'Damaged'] as const;

function getConditionStyle(condition: string, active: boolean) {
  if (!active) {
    return 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/80';
  }
  switch (condition) {
    case 'Good':
      return 'bg-emerald-600 text-white border-emerald-600 shadow-sm';
    case 'Fair':
      return 'bg-amber-500 text-white border-amber-500 shadow-sm';
    case 'Needs Repair':
      return 'bg-orange-600 text-white border-orange-600 shadow-sm';
    case 'Damaged':
      return 'bg-rose-600 text-white border-rose-600 shadow-sm';
    default:
      return 'bg-slate-800 text-white border-slate-800';
  }
}

export default function RoomTouchScreen({
  room,
  properties,
  initialPropertyId,
  initialConsumables,
  initialAssets,
}: RoomTouchScreenProps) {
  const availableProperties = useMemo(() => {
    if (!room.properties?.length) return properties;
    const filtered = properties.filter((p) => room.properties.includes(p.id));
    return filtered.length ? filtered : properties;
  }, [properties, room.properties]);

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    initialPropertyId && availableProperties.some((p) => p.id === initialPropertyId)
      ? initialPropertyId
      : availableProperties[0]?.id || ''
  );

  // Restore persisted site from localStorage if no ?propertyId= was in the URL
  useEffect(() => {
    if (initialPropertyId && availableProperties.some((p) => p.id === initialPropertyId)) {
      try {
        localStorage.setItem(`stockstay:screen:property:${room.id}`, initialPropertyId);
      } catch {
        // ignore storage errors
      }
      return;
    }
    try {
      const saved = localStorage.getItem(`stockstay:screen:property:${room.id}`);
      if (saved && availableProperties.some((p) => p.id === saved)) {
        setSelectedPropertyId(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [availableProperties, initialPropertyId, room.id]);

  const handlePropertyChange = (nextPropertyId: string) => {
    setSelectedPropertyId(nextPropertyId);
    try {
      localStorage.setItem(`stockstay:screen:property:${room.id}`, nextPropertyId);
    } catch {
      // ignore storage errors
    }
    const url = new URL(window.location.href);
    url.searchParams.set('propertyId', nextPropertyId);
    window.history.replaceState({}, '', url.toString());
  };
  const [consumables, setConsumables] = useState<ConsumableItem[]>(initialConsumables);
  const [assets, setAssets] = useState<AssetItem[]>(initialAssets);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [noteModalAsset, setNoteModalAsset] = useState<AssetItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<{ src: string; title: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshInventory = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/inventory', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to refresh');
      const data = await res.json();
      if (Array.isArray(data.consumables)) setConsumables(data.consumables);
      if (Array.isArray(data.assets)) setAssets(data.assets);
    } catch {
      showToast('Could not refresh room data', 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [showToast]);

  // Keep wall-mounted screen synced every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshInventory();
    }, 30_000);
    return () => clearInterval(interval);
  }, [refreshInventory]);

  const roomConsumables = useMemo(() => {
    return consumables
      .filter((item) => {
        if (selectedPropertyId && item.propertyId !== selectedPropertyId) return false;
        const placements = item.placements?.length
          ? item.placements
          : [{ roomId: item.roomId, subLocation: item.subLocation ?? '', currentQty: item.currentQty ?? 0 }];
        return placements.some((p) => p.roomId === room.id);
      })
      .map((item) => {
        const placements = item.placements?.length
          ? item.placements
          : [{ roomId: item.roomId, subLocation: item.subLocation ?? '', currentQty: item.currentQty ?? 0 }];
        const placement = placements.find((p) => p.roomId === room.id) || placements[0];
        return {
          ...item,
          roomQty: placement?.currentQty ?? 0,
          roomSpot: placement?.subLocation || item.subLocation || '',
        };
      });
  }, [consumables, room.id, selectedPropertyId]);

  const roomAssets = useMemo(() => {
    return assets
      .filter((item) => {
        if (selectedPropertyId && item.propertyId !== selectedPropertyId) return false;
        const placements = item.placements?.length
          ? item.placements
          : [{ roomId: item.roomId, subLocation: item.subLocation ?? '', condition: item.condition || 'Good', quantity: 1 }];
        return placements.some((p) => p.roomId === room.id);
      })
      .map((item) => {
        const placements = item.placements?.length
          ? item.placements
          : [{ roomId: item.roomId, subLocation: item.subLocation ?? '', condition: item.condition || 'Good', quantity: 1 }];
        const placement = placements.find((p) => p.roomId === room.id) || placements[0];
        return {
          ...item,
          roomCondition: placement?.condition || item.condition || 'Good',
          roomSpot: placement?.subLocation || item.subLocation || '',
          roomQuantity: placement?.quantity ?? 1,
        };
      });
  }, [assets, room.id, selectedPropertyId]);

  const lowStockCount = useMemo(
    () => roomConsumables.filter((c) => c.roomQty <= c.reorderThreshold).length,
    [roomConsumables]
  );

  const attentionAssetsCount = useMemo(
    () => roomAssets.filter((a) => a.roomCondition === 'Needs Repair' || a.roomCondition === 'Damaged').length,
    [roomAssets]
  );

  const filteredConsumables = useMemo(() => {
    if (activeTab === 'assets') return [];
    return roomConsumables.filter((item) => {
      if (activeTab === 'low' && item.roomQty > item.reorderThreshold) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.roomSpot.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, roomConsumables, searchQuery]);

  const filteredAssets = useMemo(() => {
    if (activeTab === 'consumables' || activeTab === 'low') return [];
    return roomAssets.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.brandModel.toLowerCase().includes(q) ||
          item.roomSpot.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, roomAssets, searchQuery]);

  const updateConsumableQty = async (
    item: ConsumableItem & { roomQty: number },
    payload: { delta?: number; restockToPar?: boolean }
  ) => {
    const key = `c-${item.id}`;
    if (busyIds[key]) return;

    const nextQty = payload.restockToPar
      ? item.parLevel
      : Math.max(0, item.roomQty + (payload.delta ?? 0));

    if (nextQty === item.roomQty) return;

    const previousConsumables = consumables;
    setBusyIds((prev) => ({ ...prev, [key]: true }));
    setConsumables((prev) =>
      prev.map((c) => {
        if (c.id !== item.id) return c;
        const placements = c.placements?.length
          ? c.placements
          : [{ roomId: c.roomId, subLocation: c.subLocation ?? '', currentQty: c.currentQty ?? 0 }];
        return {
          ...c,
          placements: placements.map((p) =>
            p.roomId === room.id ? { ...p, currentQty: nextQty } : p
          ),
        };
      })
    );

    try {
      const res = await fetch(`/api/consumables/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placementRoomId: room.id,
          ...payload,
        }),
      });
      if (!res.ok) throw new Error('Update failed');
      const updated = await res.json();
      setConsumables((prev) => prev.map((c) => (c.id === item.id ? updated : c)));
      showToast(
        payload.restockToPar
          ? `${item.name} refilled to ${item.parLevel} ${item.unit}`
          : `${item.name}: ${nextQty} ${item.unit}`
      );
    } catch {
      setConsumables(previousConsumables);
      showToast(`Failed to update ${item.name}`, 'error');
    } finally {
      setBusyIds((prev) => ({ ...prev, [key]: false }));
    }
  };

  const updateAssetCondition = async (
    item: AssetItem,
    nextCondition: string,
    nextNotes?: string
  ) => {
    const key = `a-${item.id}`;
    if (busyIds[key]) return;

    const previousAssets = assets;
    const basePlacements = item.placements?.length
      ? item.placements
      : [{ roomId: item.roomId, subLocation: item.subLocation ?? '', condition: item.condition || 'Good', quantity: 1 }];

    const nextPlacements = basePlacements.map((p) =>
      p.roomId === room.id ? { ...p, condition: nextCondition } : p
    );

    setBusyIds((prev) => ({ ...prev, [key]: true }));
    setAssets((prev) =>
      prev.map((a) =>
        a.id === item.id
          ? {
              ...a,
              condition: nextCondition,
              placements: nextPlacements,
              ...(typeof nextNotes === 'string' ? { notes: nextNotes } : {}),
            }
          : a
      )
    );

    try {
      const res = await fetch(`/api/assets/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placements: nextPlacements,
          ...(typeof nextNotes === 'string' ? { notes: nextNotes } : {}),
        }),
      });
      if (!res.ok) throw new Error('Update failed');
      const updated = await res.json();
      setAssets((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      showToast(`${item.name} marked ${nextCondition}`);
    } catch {
      setAssets(previousAssets);
      showToast(`Failed to update ${item.name}`, 'error');
    } finally {
      setBusyIds((prev) => ({ ...prev, [key]: false }));
    }
  };

  const currentProperty = availableProperties.find((p) => p.id === selectedPropertyId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 select-none touch-manipulation flex flex-col">
      {/* Top Kiosk Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={`/room/${room.id}`}
              className="h-12 w-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition"
              title="Exit Room Screen"
            >
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {room.name}
                </h1>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Room Screen
                </span>
              </div>
              <p className="text-sm text-slate-500">
                {currentProperty ? currentProperty.name : 'All Properties'} · Tap to update stock or condition
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {availableProperties.length > 1 && (
              <select
                value={selectedPropertyId}
                onChange={(e) => handlePropertyChange(e.target.value)}
                className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-sm font-medium text-slate-700"
              >
                {availableProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName || p.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={refreshInventory}
              disabled={isRefreshing}
              className="h-12 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-medium flex items-center gap-2 transition"
            >
              <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </div>

        {/* Filter Pills & Search */}
        <div className="max-w-6xl mx-auto mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `All (${roomConsumables.length + roomAssets.length})` },
                { id: 'low', label: `Low Stock (${lowStockCount})`, alert: lowStockCount > 0 },
                { id: 'consumables', label: `Supplies (${roomConsumables.length})` },
                { id: 'assets', label: `Equipment (${roomAssets.length})`, alert: attentionAssetsCount > 0 },
              ] as { id: FilterTab; label: string; alert?: boolean }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-12 px-5 rounded-2xl font-semibold text-sm sm:text-base transition active:scale-95 flex items-center gap-2 ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                  {tab.alert && !active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-72">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full h-12 pl-11 pr-10 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Touch Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        {/* Supplies / Consumables */}
        {filteredConsumables.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-slate-700">
              <Package className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-bold">Supplies & Consumables</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredConsumables.map((item) => {
                const isOut = item.roomQty === 0;
                const isLow = item.roomQty <= item.reorderThreshold;
                const isBusy = Boolean(busyIds[`c-${item.id}`]);

                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl bg-white border shadow-sm transition overflow-hidden flex items-stretch ${
                      isOut
                        ? 'border-rose-300 bg-rose-50/30'
                        : isLow
                        ? 'border-amber-300 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    {item.photoDataUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ src: item.photoDataUrl!, title: item.name })}
                        className="w-28 sm:w-32 shrink-0 relative bg-slate-100 border-r border-slate-200/70 overflow-hidden active:opacity-90 transition"
                        aria-label={`View photo of ${item.name}`}
                      >
                        <img
                          src={item.photoDataUrl}
                          alt={item.name}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-28 sm:w-32 shrink-0 bg-slate-100/80 border-r border-slate-200/70 flex items-center justify-center text-slate-400">
                        <Package className="w-8 h-8" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{item.name}</h3>
                          <p className="text-xs sm:text-sm text-slate-500 truncate">
                            {item.roomSpot || item.category} · Par {item.parLevel} {item.unit}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                            isOut
                              ? 'bg-rose-100 text-rose-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={isBusy || item.roomQty <= 0}
                            onClick={() => updateConsumableQty(item, { delta: -1 })}
                            className="h-12 w-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-40 flex items-center justify-center text-slate-800 transition"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="w-6 h-6" />
                          </button>

                          <div className="min-w-[60px] text-center">
                            <div className="text-2xl font-extrabold tabular-nums text-slate-900 leading-none">
                              {item.roomQty}
                            </div>
                            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">
                              {item.unit}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateConsumableQty(item, { delta: 1 })}
                            className="h-12 w-12 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 disabled:opacity-40 flex items-center justify-center text-white transition"
                            aria-label={`Increase ${item.name}`}
                          >
                            <Plus className="w-6 h-6" />
                          </button>
                        </div>

                        {item.roomQty < item.parLevel && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateConsumableQty(item, { restockToPar: true })}
                            className="h-12 px-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 active:scale-95 text-indigo-700 font-semibold text-xs sm:text-sm flex items-center gap-1.5 border border-indigo-200 transition"
                          >
                            <RotateCcw className="w-4 h-4" />
                            Refill ({item.parLevel})
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Assets / Equipment */}
        {filteredAssets.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-slate-700">
              <Wrench className="w-5 h-5 text-slate-700" />
              <h2 className="text-lg font-bold">Room Equipment & Assets</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAssets.map((item) => {
                const isBusy = Boolean(busyIds[`a-${item.id}`]);
                const needsAttention =
                  item.roomCondition === 'Needs Repair' || item.roomCondition === 'Damaged';

                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl bg-white border shadow-sm transition overflow-hidden flex items-stretch ${
                      needsAttention ? 'border-orange-300 bg-orange-50/20' : 'border-slate-200'
                    }`}
                  >
                    {item.photoDataUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ src: item.photoDataUrl!, title: item.name })}
                        className="w-28 sm:w-32 shrink-0 bg-slate-100 border-r border-slate-200/70 overflow-hidden active:opacity-90 transition"
                        aria-label={`View photo of ${item.name}`}
                      >
                        <img
                          src={item.photoDataUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-28 sm:w-32 shrink-0 bg-slate-100/80 border-r border-slate-200/70 flex items-center justify-center text-slate-400">
                        <Wrench className="w-8 h-8" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-xl font-bold text-slate-900 truncate">{item.name}</h3>
                            <p className="text-sm text-slate-500 mt-0.5 truncate">
                              {[item.brandModel, item.roomSpot].filter(Boolean).join(' · ') || 'Room Asset'}
                              {item.roomQuantity > 1 ? ` · Qty ${item.roomQuantity}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setNoteModalAsset(item);
                              setNoteDraft(item.notes || '');
                            }}
                            className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 shrink-0"
                          >
                            {item.notes ? 'Edit Note' : '+ Note'}
                          </button>
                        </div>

                        {item.notes && (
                          <p className="mt-2 text-sm text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                            {item.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CONDITION_OPTIONS.map((cond) => {
                          const active = item.roomCondition === cond;
                          return (
                            <button
                              key={cond}
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateAssetCondition(item, cond)}
                              className={`h-12 px-2 rounded-2xl border text-xs sm:text-sm font-semibold transition active:scale-95 ${getConditionStyle(
                                cond,
                                active
                              )}`}
                            >
                              {cond}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {filteredConsumables.length === 0 && filteredAssets.length === 0 && (
          <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center">
            <Sparkles className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800">No matching items in {room.name}</h3>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search or switching filter tabs.
            </p>
          </div>
        )}
      </main>

      {/* Note Modal */}
      {noteModalAsset && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">
                Note for {noteModalAsset.name}
              </h3>
              <button
                type="button"
                onClick={() => setNoteModalAsset(null)}
                className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={4}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Describe any issue, missing part, or maintenance note..."
              className="w-full rounded-2xl border border-slate-200 p-4 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setNoteModalAsset(null)}
                className="flex-1 h-12 rounded-2xl bg-slate-100 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = noteModalAsset;
                  const currentCond =
                    target.placements?.find((p) => p.roomId === room.id)?.condition ||
                    target.condition ||
                    'Good';
                  setNoteModalAsset(null);
                  updateAssetCondition(target, currentCond, noteDraft.trim());
                }}
                className="flex-1 h-12 rounded-2xl bg-slate-900 text-white font-semibold"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 truncate">{previewPhoto.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="h-10 w-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center">
              <img
                src={previewPhoto.src}
                alt={previewPhoto.title}
                className="max-h-[70vh] w-auto rounded-2xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
          <div
            className={`px-5 py-3.5 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-semibold text-white ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
