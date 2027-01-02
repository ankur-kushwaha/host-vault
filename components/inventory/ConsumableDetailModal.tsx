'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, LoaderCircle, X } from 'lucide-react';
import { COMMON_CONSUMABLE_UNITS } from '@/lib/inventory-utils';
import type { ConsumableItem, RoomDef } from '@/lib/types';
import { ItemPhotoField } from './ItemPhotoField';
import { SpotTagPicker } from './SpotTagPicker';

export function ConsumableDetailModal({
  item,
  rooms,
  getRoomSpots,
  onClose,
  onSave,
}: {
  item: ConsumableItem;
  rooms: RoomDef[];
  getRoomSpots: (roomId: string) => string[];
  onClose: () => void;
  onSave: (updatedItem: ConsumableItem) => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSaving]);

  const [name, setName] = useState(item.name);
  const [parLevel, setParLevel] = useState(item.parLevel);
  const [unit, setUnit] = useState(item.unit);
  const [unitCost, setUnitCost] = useState(item.unitCost);
  const [photoDataUrl, setPhotoDataUrl] = useState(item.photoDataUrl);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [placements, setPlacements] = useState(() =>
    item.placements?.length
      ? item.placements
      : [{ roomId: item.roomId, subLocation: item.subLocation, currentQty: item.currentQty }]
  );
  const currentQty = placements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || !name.trim()) return;
    setIsSaving(true);
    try {
      await onSave({
        ...item,
        name: name.trim(),
        roomId: placements[0]?.roomId || item.roomId,
        subLocation: (placements[0]?.subLocation ?? '').trim(),
        placements: placements.map((placement) => ({
          ...placement,
          subLocation: (placement.subLocation ?? '').trim(),
          currentQty: Math.max(0, Number(placement.currentQty) || 0),
        })),
        currentQty,
        parLevel: Math.max(1, parLevel),
        unit: unit.trim() || 'pcs',
        unitCost: Math.max(0, unitCost),
        photoDataUrl,
        removePhoto,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-2 sm:p-4"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="shrink-0 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">Consumable</span>
            <h3 className="font-bold text-slate-900 text-base">Edit {item.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
            aria-label="Close edit form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
            <input
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <ItemPhotoField
            value={photoDataUrl}
            onChange={(photo) => {
              setPhotoDataUrl(photo);
              setRemovePhoto(!photo && Boolean(item.photoDataUrl));
            }}
          />
          <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800">Room quantities</h4>
                <p className="text-[11px] text-slate-500">
                  Pick a spot tag to put it in a folder, or leave unselected for the room.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPlacements((rows) => [
                    ...rows,
                    {
                      roomId: rooms.find((room) => !rows.some((row) => row.roomId === room.id))?.id || rooms[0]?.id || item.roomId,
                      subLocation: '',
                      currentQty: 0,
                    },
                  ])
                }
                className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800"
              >
                + Add room
              </button>
            </div>
            {placements.map((placement, index) => (
              <div key={`${placement.roomId}-${index}`} className="rounded-xl border border-teal-100 bg-white p-2.5 space-y-2">
                <div className="grid grid-cols-[1fr_5.5rem_auto] gap-2 items-end">
                  <label className="text-[11px] font-semibold text-slate-600">
                    Room
                    <select
                      value={placement.roomId}
                      onChange={(e) =>
                        setPlacements((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, roomId: e.target.value, subLocation: '' } : row))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                    >
                      {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-slate-600">
                    Count
                    <input
                      type="number"
                      min="0"
                      value={placement.currentQty}
                      onChange={(e) =>
                        setPlacements((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, currentQty: Number(e.target.value) } : row))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Remove room"
                    disabled={placements.length < 2}
                    onClick={() => setPlacements((rows) => rows.filter((_, i) => i !== index))}
                    className="mb-0.5 rounded-lg px-2 py-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <SpotTagPicker
                  accent="teal"
                  availableSpots={getRoomSpots(placement.roomId)}
                  selectedSpot={placement.subLocation || ''}
                  onSelect={(spot) =>
                    setPlacements((rows) => rows.map((row, i) => (i === index ? { ...row, subLocation: spot } : row)))
                  }
                />
              </div>
            ))}
          </section>
          <div className="grid grid-cols-2 sm:grid-cols-[0.85fr_1.35fr_0.85fr_0.95fr] gap-3">
            <label className="text-xs font-semibold text-slate-700">
              Current Qty
              <input
                type="number"
                min="0"
                value={currentQty}
                readOnly
                aria-readonly="true"
                title="Sum of quantities assigned to rooms"
                className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-600"
              />
            </label>
            <div className="text-xs font-semibold text-slate-700">
              <label htmlFor="edit-par-target">Par Target</label>
              <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:border-indigo-500">
                <button
                  type="button"
                  aria-label="Decrease par target"
                  disabled={parLevel <= 1}
                  onClick={() => setParLevel((prev) => Math.max(1, (Number(prev) || 1) - 1))}
                  className="w-7 h-9 shrink-0 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 font-bold cursor-pointer"
                >
                  −
                </button>
                <input
                  id="edit-par-target"
                  type="number"
                  min="1"
                  value={parLevel}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setParLevel(Number(e.target.value))}
                  className="min-w-0 flex-1 w-full border-0 bg-transparent px-1 py-2 text-center text-sm font-normal text-slate-900 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="Increase par target"
                  onClick={() => setParLevel((prev) => Math.max(1, (Number(prev) || 0) + 1))}
                  className="w-7 h-9 shrink-0 flex items-center justify-center text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <label className="text-xs font-semibold text-slate-700">
              Unit
              <span className="relative mt-1 block">
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm font-normal"
                >
                  {[...new Set([...COMMON_CONSUMABLE_UNITS, unit])].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
              </span>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Unit Cost (₹)
              <input
                type="number"
                min="0"
                value={unitCost}
                onChange={(e) => setUnitCost(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
          </div>
        </div>
        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70 text-white text-xs font-semibold cursor-pointer"
          >
            {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {isSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
