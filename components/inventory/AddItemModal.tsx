'use client';

import React, { useEffect, useState } from 'react';
import { Armchair, ChevronDown, LoaderCircle, Package, Plus, X } from 'lucide-react';
import { ROOM_SPOT_SUGGESTIONS } from '@/lib/constants';
import { COMMON_CONSUMABLE_UNITS } from '@/lib/inventory-utils';
import type { AddItemPayload, AddModalConfig, RoomDef } from '@/lib/types';
import { ItemPhotoField } from './ItemPhotoField';
import { SpotTagPicker } from './SpotTagPicker';

export function AddItemModal({
  rooms,
  defaultPropertyId,
  defaultType,
  defaultRoomId,
  defaultSubLocation,
  getRoomSpots,
  onClose,
  onAdd
}: {
  rooms: RoomDef[];
  defaultPropertyId: string;
  defaultType?: 'asset' | 'consumable';
  defaultRoomId?: string;
  defaultSubLocation?: string;
  getRoomSpots: (roomId: string) => string[];
  onClose: () => void;
  onAdd: (type: 'consumable' | 'asset', payload: AddItemPayload) => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !isSaving) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSaving]);
  const [itemType, setItemType] = useState<'consumable' | 'asset'>(defaultType || 'consumable');
  const propertyId = defaultPropertyId;
  const initialRoomId = defaultRoomId && defaultRoomId !== 'all' ? defaultRoomId : rooms.find((room) => room.properties.includes(propertyId))?.id || 'master-bed';
  const initialSubLocation = (defaultSubLocation || '').trim();
  const [placements, setPlacements] = useState(() => [{ roomId: initialRoomId, subLocation: initialSubLocation, currentQty: 1, quantity: 1, condition: 'Excellent' }]);
  const [name, setName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();

  // Consumable Fields
  const [parLevel, setParLevel] = useState(1);
  const [unit, setUnit] = useState('pcs');
  const [unitCost, setUnitCost] = useState(250);

  // Asset Fields
  const [brandModel, setBrandModel] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('2026-12-10');
  const [purchaseCost, setPurchaseCost] = useState(15000);
  const [warrantyExpiry, setWarrantyExpiry] = useState('2028-12-10');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('stockstay-add-item-defaults');
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (typeof saved.itemType === 'string' && (saved.itemType === 'asset' || saved.itemType === 'consumable')) setItemType(saved.itemType);
      if (Array.isArray(saved.placements) && !initialSubLocation) {
        const restoredPlacements = saved.placements.filter((placement): placement is Record<string, unknown> => Boolean(placement && typeof placement === 'object')).map((placement) => {
          const roomId = typeof placement.roomId === 'string' && rooms.some((room) => room.id === placement.roomId && room.properties.includes(propertyId)) ? placement.roomId : initialRoomId;
          return { roomId, subLocation: typeof placement.subLocation === 'string' ? placement.subLocation : '', currentQty: typeof placement.currentQty === 'number' ? placement.currentQty : 1, quantity: typeof placement.quantity === 'number' ? placement.quantity : 1, condition: typeof placement.condition === 'string' ? placement.condition : 'Excellent' };
        });
        if (restoredPlacements.length) setPlacements(restoredPlacements);
      }
      if (typeof saved.unit === 'string') setUnit(saved.unit);
      if (typeof saved.unitCost === 'number') setUnitCost(saved.unitCost);
      if (typeof saved.brandModel === 'string') setBrandModel(saved.brandModel);
      if (typeof saved.purchaseCost === 'number') setPurchaseCost(saved.purchaseCost);
      if (typeof saved.warrantyExpiry === 'string') setWarrantyExpiry(saved.warrantyExpiry);
      if (typeof saved.notes === 'string') setNotes(saved.notes);
    } catch {
      sessionStorage.removeItem('stockstay-add-item-defaults');
    }
  }, [rooms, propertyId, initialRoomId, initialSubLocation]);

  const availableRooms = rooms.filter((r) => r.properties.includes(propertyId));
  const currentQty = placements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
  const roomId = placements[0]?.roomId || initialRoomId;
  const subLocation = placements[0]?.subLocation || initialSubLocation;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || !name.trim()) return;
    setIsSaving(true);
    try {
      try {
        sessionStorage.setItem('stockstay-add-item-defaults', JSON.stringify({
          itemType, placements, parLevel, unit, unitCost,
          brandModel, purchaseCost, warrantyExpiry, notes
        }));
      } catch { /* The dialog still works if browser storage is unavailable. */ }
      if (itemType === 'consumable') {
        await onAdd('consumable', {
          propertyId,
          roomId,
          subLocation: subLocation.trim(),
          placements: placements.map((placement) => ({ roomId: placement.roomId, subLocation: placement.subLocation.trim(), currentQty: Math.max(0, Number(placement.currentQty) || 0) })),
          name,
          photoDataUrl,
          currentQty,
          parLevel,
          unit,
          unitCost
        });
      } else {
        await onAdd('asset', {
          propertyId,
          roomId,
          subLocation: subLocation.trim(),
          placements: placements.map((placement) => ({ roomId: placement.roomId, subLocation: placement.subLocation.trim(), condition: placement.condition, quantity: Math.max(1, Number(placement.quantity) || 1) })),
          name,
          photoDataUrl,
          brandModel,
          purchaseDate,
          purchaseCost,
          warrantyExpiry,
          condition: placements[0]?.condition || 'Excellent',
          notes
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-2 sm:p-4"
      onClick={() => { if (!isSaving) onClose(); }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="shrink-0 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Add Item to Room & Spot</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setItemType('asset')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${itemType === 'asset'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Fixed Asset
            </button>
            <button
              type="button"
              onClick={() => setItemType('consumable')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${itemType === 'consumable'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Consumable & Amenity
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={itemType === 'consumable' ? 'e.g., Extra Microfiber Duvet Cover' : 'e.g., Dyson V8 Cordless Vacuum'}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>
          <ItemPhotoField value={photoDataUrl} onChange={(photo) => {
            setPhotoDataUrl(photo);
          }} />

          <section className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3"><div><h4 className="text-xs font-bold text-slate-800">Room placements</h4><p className="text-[11px] text-slate-500">Pick a spot tag to attach to a folder, or leave unselected for the room.</p></div><button type="button" onClick={() => setPlacements((rows) => [...rows, { roomId: availableRooms.find((room) => !rows.some((row) => row.roomId === room.id))?.id || availableRooms[0]?.id || initialRoomId, subLocation: '', currentQty: 0, quantity: 1, condition: 'Excellent' }])} className="shrink-0 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-800">+ Add room</button></div>
            {placements.map((placement, index) => (
              <div key={`${placement.roomId}-${index}`} className="rounded-xl border border-indigo-100 bg-white p-3 space-y-2.5">
                <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_6.5rem_auto] lg:grid-cols-[1fr_6.5rem_8rem_auto]">
                  <label className="text-[11px] font-semibold text-slate-600">Room<select value={placement.roomId} onChange={(event) => setPlacements((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, roomId: event.target.value, subLocation: '' } : row))} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">{availableRooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
                  <label className="text-[11px] font-semibold text-slate-600">Count<input type="number" min={itemType === 'consumable' ? 0 : 1} value={itemType === 'consumable' ? placement.currentQty : placement.quantity} onChange={(event) => setPlacements((rows) => rows.map((row, rowIndex) => rowIndex === index ? itemType === 'consumable' ? { ...row, currentQty: Number(event.target.value) } : { ...row, quantity: Number(event.target.value) } : row))} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" /></label>
                  {itemType === 'asset' && <label className="text-[11px] font-semibold text-slate-600">Condition<select value={placement.condition} onChange={(event) => setPlacements((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, condition: event.target.value } : row))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">{['Excellent', 'Good', 'Needs Repair', 'Damaged'].map((value) => <option key={value}>{value}</option>)}</select></label>}
                  <button type="button" disabled={placements.length < 2} onClick={() => setPlacements((rows) => rows.filter((_, rowIndex) => rowIndex !== index))} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-30">Remove</button>
                </div>
                <SpotTagPicker
                  accent="indigo"
                  availableSpots={getRoomSpots(placement.roomId)}
                  selectedSpot={placement.subLocation || ''}
                  onSelect={(spot) => setPlacements((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, subLocation: spot } : row))}
                />
              </div>
            ))}
            {itemType === 'consumable' && <p className="text-xs text-slate-600">Total current quantity: <strong className="text-slate-900">{currentQty}</strong></p>}
          </section>

          {itemType === 'consumable' ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="add-par-target" className="block text-xs font-semibold text-slate-700 mb-1">
                    Par Target
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:border-indigo-500">
                    <button
                      type="button"
                      aria-label="Decrease par target"
                      disabled={parLevel <= 1}
                      onClick={() => setParLevel((prev) => Math.max(1, (Number(prev) || 1) - 1))}
                      className="w-8 h-9 shrink-0 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 font-bold cursor-pointer"
                    >−</button>
                    <input
                      id="add-par-target"
                      type="number"
                      min="1"
                      value={parLevel}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => setParLevel(Number(e.target.value))}
                      className="min-w-0 flex-1 w-full border-0 bg-transparent px-1 py-2 text-center text-sm text-slate-900 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase par target"
                      onClick={() => setParLevel((prev) => Math.max(1, (Number(prev) || 0) + 1))}
                      className="w-8 h-9 shrink-0 flex items-center justify-center text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                    >+</button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <span className="relative mt-1 block"><select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm">
                    {[...new Set([...COMMON_CONSUMABLE_UNITS, unit])].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select><ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /></span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Cost (₹ INR)</label>
                <input type="number" min="0" value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </>
          ) : (
            <>
              <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand & Model
                  </label>
                  <input
                    type="text"
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    placeholder="e.g., Dyson V8 Absolute"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Replacement Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={purchaseCost}
                    onChange={(e) => setPurchaseCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0 sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Warranty Expiry
                  </label>
                  <input
                    type="date"
                    value={warrantyExpiry}
                    onChange={(e) => setWarrantyExpiry(e.target.value)}
                    className="block min-w-0 max-w-full w-full box-border rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Shelf placement, serial tag, or condition note"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] disabled:cursor-wait disabled:opacity-70 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {isSaving ? 'Saving…' : `Save to ${subLocation.trim() || availableRooms.find((r) => r.id === roomId)?.name || 'Room'}`}
          </button>
        </div>
      </form>
    </div>
  );
}
