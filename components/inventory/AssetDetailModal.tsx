'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AssetItem, RoomDef } from '@/lib/types';
import { ItemPhotoField } from './ItemPhotoField';
import { SpotTagPicker } from './SpotTagPicker';

export function AssetDetailModal({
  asset,
  rooms,
  getRoomSpots,
  onClose,
  onSave,
}: {
  asset: AssetItem;
  rooms: RoomDef[];
  getRoomSpots: (roomId: string) => string[];
  onClose: () => void;
  onSave: (updatedAsset: AssetItem) => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const [placements, setPlacements] = useState(() =>
    asset.placements?.length
      ? asset.placements
      : [{ roomId: asset.roomId, subLocation: asset.subLocation ?? '', condition: asset.condition, quantity: 1 }]
  );
  const [condition] = useState(asset.condition);
  const [roomId] = useState(asset.roomId);
  const [subLocation] = useState(asset.subLocation ?? '');
  const [name, setName] = useState(asset.name);
  const [brandModel, setBrandModel] = useState(asset.brandModel);
  const [purchaseDate, setPurchaseDate] = useState(asset.purchaseDate);
  const [purchaseCost, setPurchaseCost] = useState(asset.purchaseCost);
  const [warrantyExpiry, setWarrantyExpiry] = useState(asset.warrantyExpiry);
  const [serialId, setSerialId] = useState(asset.serialId);
  const [notes, setNotes] = useState(asset.notes);
  const [repairEstimate, setRepairEstimate] = useState(asset.repairEstimate || 0);
  const [photoDataUrl, setPhotoDataUrl] = useState(asset.photoDataUrl);
  const [removePhoto, setRemovePhoto] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...asset,
      name: name.trim() || asset.name,
      brandModel,
      purchaseDate,
      purchaseCost: Math.max(0, purchaseCost),
      warrantyExpiry,
      serialId,
      condition: placements[0]?.condition || condition,
      roomId: placements[0]?.roomId || roomId,
      subLocation: (placements[0]?.subLocation ?? subLocation).trim(),
      placements: placements.map((placement) => ({
        ...placement,
        subLocation: (placement.subLocation ?? '').trim(),
        quantity: Math.max(1, Number(placement.quantity) || 1),
      })),
      notes,
      repairEstimate: Number(repairEstimate),
      photoDataUrl,
      removePhoto,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-2 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="shrink-0 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400">#{asset.serialId}</span>
            <h3 className="font-bold text-slate-900 text-base">Edit {asset.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-700">
              Item Name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Brand / Model
              <input
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Serial / Tag
              <input
                value={serialId}
                onChange={(e) => setSerialId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Purchase Cost (₹)
              <input
                type="number"
                min="0"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700">
              Purchase Date
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="mt-1 block min-w-0 max-w-full w-full box-border rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700">
              Warranty Expiry
              <input
                type="date"
                value={warrantyExpiry}
                onChange={(e) => setWarrantyExpiry(e.target.value)}
                className="mt-1 block min-w-0 max-w-full w-full box-border rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
              />
            </label>
          </div>
          <ItemPhotoField
            value={photoDataUrl}
            onChange={(photo) => {
              setPhotoDataUrl(photo);
              setRemovePhoto(!photo && Boolean(asset.photoDataUrl));
            }}
          />

          <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800">Room placements</h4>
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
                      roomId: rooms.find((room) => !rows.some((row) => row.roomId === room.id))?.id || rooms[0]?.id || asset.roomId,
                      subLocation: '',
                      condition: 'Good',
                      quantity: 1,
                    },
                  ])
                }
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-800"
              >
                + Add room
              </button>
            </div>
            {placements.map((placement, index) => (
              <div key={`${placement.roomId}-${index}`} className="rounded-xl border border-indigo-100 bg-white p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_5.5rem_1fr_auto] items-end">
                  <label className="text-[11px] font-semibold text-slate-600">
                    Room
                    <select
                      value={placement.roomId}
                      onChange={(e) =>
                        setPlacements((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, roomId: e.target.value, subLocation: '' } : row))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    >
                      {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-slate-600">
                    Qty
                    <input
                      type="number"
                      min="1"
                      value={placement.quantity}
                      onChange={(e) =>
                        setPlacements((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, quantity: Number(e.target.value) } : row))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    />
                  </label>
                  <label className="text-[11px] font-semibold text-slate-600">
                    Condition
                    <select
                      value={placement.condition}
                      onChange={(e) =>
                        setPlacements((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, condition: e.target.value } : row))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    >
                      {['Excellent', 'Good', 'Needs Repair', 'Damaged'].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={placements.length < 2}
                    onClick={() => setPlacements((rows) => rows.filter((_, i) => i !== index))}
                    className="mb-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-30"
                  >
                    Remove
                  </button>
                </div>
                <SpotTagPicker
                  accent="indigo"
                  availableSpots={getRoomSpots(placement.roomId)}
                  selectedSpot={placement.subLocation || ''}
                  onSelect={(spot) =>
                    setPlacements((rows) => rows.map((row, i) => (i === index ? { ...row, subLocation: spot } : row)))
                  }
                />
              </div>
            ))}
          </section>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Inspection & Damage Log (AirCover Claim Ready)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>

          {placements.some((placement) => placement.condition === 'Needs Repair' || placement.condition === 'Damaged') && (
            <div>
              <label className="block text-xs font-semibold text-rose-700 mb-1.5">
                Estimated Repair / Replacement Cost (₹ INR)
              </label>
              <input
                type="number"
                min="0"
                value={repairEstimate}
                onChange={(e) => setRepairEstimate(Number(e.target.value))}
                className="w-full rounded-xl border border-rose-300 bg-rose-50/40 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Save Asset Changes
          </button>
        </div>
      </form>
    </div>
  );
}
