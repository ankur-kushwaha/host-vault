'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  SlidersHorizontal,
  DoorOpen,
  Database,
  Download,
  RotateCcw,
  MapPin,
  Calendar,
  UserCheck,
  Save,
  Copy
} from 'lucide-react';
import type {
  AppSettings,
  AssetItem,
  ConsumableItem,
  Property,
  RoomDef
} from '@/lib/types';

const PROPERTY_STATUS_OPTIONS = [
  'Turnover Pending',
  'Ready for Check-In',
  'Guest Checked-In',
  'Maintenance Hold'
];

interface SettingsViewProps {
  properties: Property[];
  rooms: RoomDef[];
  assets: AssetItem[];
  consumables: ConsumableItem[];
  settings: AppSettings;
  onAddProperty: (payload: {
    name: string;
    shortName: string;
    location: string;
    status: string;
    nextCheckIn: string;
    lastGuest: string;
    assignStandardRooms: boolean;
  }) => Promise<void>;
  onUpdateProperty: (id: string, updates: Partial<Property>) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
  onAddRoom: (name: string, properties: string[]) => Promise<void>;
  onCopyInventory: (sourceId: string, options: { targetPropertyId: string; copyAssets: boolean; copyConsumables: boolean; roomMap: Record<string, string>; duplicateMode: 'separate' | 'merge' | 'skip' }) => Promise<{ added: number; merged: number; skipped: number }>;
  onUpdateRoom: (id: string, updates: Partial<RoomDef>) => Promise<void>;
  onDeleteRoom: (id: string) => Promise<void>;
  onUpdateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  onResetDatabase: () => Promise<void>;
}

export default function SettingsView({
  properties,
  rooms,
  assets,
  consumables,
  settings,
  onAddProperty,
  onUpdateProperty,
  onDeleteProperty,
  onAddRoom,
  onCopyInventory,
  onUpdateRoom,
  onDeleteRoom,
  onUpdateSettings,
  onResetDatabase
}: SettingsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'properties' | 'rooms' | 'operations' | 'data'>(
    'properties'
  );

  // Add Property State
  const [showNewPropForm, setShowNewPropForm] = useState(false);
  const [newPropName, setNewPropName] = useState('');
  const [newPropShortName, setNewPropShortName] = useState('');
  const [newPropLocation, setNewPropLocation] = useState('');
  const [newPropStatus, setNewPropStatus] = useState(PROPERTY_STATUS_OPTIONS[1]);
  const [newPropCheckIn, setNewPropCheckIn] = useState('Tomorrow, 2:00 PM');
  const [newPropLastGuest, setNewPropLastGuest] = useState('New Listing');
  const [assignStandardRooms, setAssignStandardRooms] = useState(true);
  const [savingProp, setSavingProp] = useState(false);

  // Edit Property State
  const [editingPropId, setEditingPropId] = useState<string | null>(null);
  const [editPropForm, setEditPropForm] = useState<Partial<Property>>({});

  // Delete Property Confirm State
  const [confirmDeletePropId, setConfirmDeletePropId] = useState<string | null>(null);
  const [copySourceId, setCopySourceId] = useState<string | null>(null);
  const [copyTargetId, setCopyTargetId] = useState('');
  const [copyAssets, setCopyAssets] = useState(true);
  const [copyConsumables, setCopyConsumables] = useState(true);
  const [duplicateMode, setDuplicateMode] = useState<'separate' | 'merge' | 'skip'>('separate');
  const [roomMap, setRoomMap] = useState<Record<string, string>>({});
  const [copyingInventory, setCopyingInventory] = useState(false);
  const [copyError, setCopyError] = useState('');

  // Edit Room State
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editRoomName, setEditRoomName] = useState('');
  const [confirmDeleteRoomId, setConfirmDeleteRoomId] = useState<string | null>(null);
  const [showNewRoomForm, setShowNewRoomForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomProperties, setNewRoomProperties] = useState<string[]>([]);
  const [savingRoom, setSavingRoom] = useState(false);
  const [newRoomError, setNewRoomError] = useState('');

  // Operations Settings Form State
  const [settingsForm, setSettingsForm] = useState<AppSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!copySourceId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !copyingInventory) setCopySourceId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [copySourceId, copyingInventory]);

  // Reset DB Confirm State
  const [confirmReset, setConfirmReset] = useState(false);
  const [resettingDb, setResettingDb] = useState(false);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropName.trim()) return;
    setSavingProp(true);
    try {
      await onAddProperty({
        name: newPropName.trim(),
        shortName: newPropShortName.trim() || newPropName.trim(),
        location: newPropLocation.trim() || 'India',
        status: newPropStatus,
        nextCheckIn: newPropCheckIn.trim() || 'TBD',
        lastGuest: newPropLastGuest.trim() || 'New Listing',
        assignStandardRooms
      });
      setNewPropName('');
      setNewPropShortName('');
      setNewPropLocation('');
      setNewPropStatus(PROPERTY_STATUS_OPTIONS[1]);
      setNewPropCheckIn('Tomorrow, 2:00 PM');
      setNewPropLastGuest('New Listing');
      setShowNewPropForm(false);
    } finally {
      setSavingProp(false);
    }
  };

  const startEditProperty = (prop: Property) => {
    setEditingPropId(prop.id);
    setEditPropForm({ ...prop });
    setConfirmDeletePropId(null);
  };

  const startCopyInventory = (sourceId: string) => {
    const target = properties.find((property) => property.id !== sourceId);
    if (!target) return;
    setCopySourceId(sourceId);
    setCopyTargetId(target.id);
    setCopyAssets(true);
    setCopyConsumables(true);
    setCopyError('');
    setDuplicateMode('separate');
    const sourceRoomIds = [...new Set([...assets.filter((item) => item.propertyId === sourceId).flatMap((item) => item.placements?.map((placement) => placement.roomId) ?? [item.roomId]), ...consumables.filter((item) => item.propertyId === sourceId).flatMap((item) => item.placements?.map((placement) => placement.roomId) ?? [item.roomId])])];
    const targetRooms = rooms.filter((room) => room.properties.includes(target.id));
    setRoomMap(Object.fromEntries(sourceRoomIds.map((id) => [id, targetRooms.some((room) => room.id === id) ? id : targetRooms[0]?.id || ''])));
  };

  const submitCopyInventory = async () => {
    if (!copySourceId || !copyTargetId || (!copyAssets && !copyConsumables)) return;
    setCopyingInventory(true);
    try {
      const result = await onCopyInventory(copySourceId, { targetPropertyId: copyTargetId, copyAssets, copyConsumables, roomMap, duplicateMode });
      setCopySourceId(null);
      window.alert(`Inventory copy complete: ${result.added} added, ${result.merged} merged, ${result.skipped} skipped.`);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : 'Inventory copy failed.');
    } finally {
      setCopyingInventory(false);
    }
  };

  const handleSavePropertyEdit = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    setSavingProp(true);
    try {
      await onUpdateProperty(id, editPropForm);
      setEditingPropId(null);
    } finally {
      setSavingProp(false);
    }
  };

  const handleToggleRoomProperty = async (room: RoomDef, propId: string) => {
    const exists = room.properties.includes(propId);
    const nextProperties = exists
      ? room.properties.filter((id) => id !== propId)
      : [...room.properties, propId];
    await onUpdateRoom(room.id, { properties: nextProperties });
  };

  const handleSaveRoomName = async (roomId: string) => {
    if (!editRoomName.trim()) return;
    await onUpdateRoom(roomId, { name: editRoomName.trim() });
    setEditingRoomId(null);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateSettings(settingsForm);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      properties,
      rooms,
      assets,
      consumables
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hostvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDb = async () => {
    setResettingDb(true);
    try {
      await onResetDatabase();
      setConfirmReset(false);
    } finally {
      setResettingDb(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 mb-1.5">
            <SlidersHorizontal className="w-3 h-3 text-[#FF385C]" />
            Workspace & Portfolio Configuration
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Settings & Property Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage Airbnb listings, room assignments, reorder thresholds, currency, and MongoDB backups.
          </p>
        </div>

        {/* Sub-navigation pills */}
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          {[
            { id: 'properties', label: 'Properties', icon: Building2 },
            { id: 'rooms', label: 'Rooms', icon: DoorOpen },
            { id: 'operations', label: 'Operations', icon: SlidersHorizontal },
            { id: 'data', label: 'Backup & Data', icon: Database }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF385C]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: PROPERTIES MANAGEMENT
      ===================================================================== */}
      {activeSubTab === 'properties' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Managed Properties ({properties.length})
              </h2>
              <p className="text-xs text-slate-500">
                Add new units, update check-in status, or edit listing details stored in MongoDB.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewPropForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewPropForm ? 'Close Form' : 'Add Property'}</span>
            </button>
          </div>

          {/* Create New Property Form */}
          {showNewPropForm && (
            <form
              onSubmit={handleCreateProperty}
              className="bg-white rounded-2xl border border-[#FF385C]/30 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Register New Airbnb Property</h3>
                <button
                  type="button"
                  onClick={() => setShowNewPropForm(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Listing Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPropName}
                    onChange={(e) => setNewPropName(e.target.value)}
                    placeholder="e.g., 3BHK Sky Villa - Indiranagar"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Name (Sidebar & Badges)
                  </label>
                  <input
                    type="text"
                    value={newPropShortName}
                    onChange={(e) => setNewPropShortName(e.target.value)}
                    placeholder="e.g., Indiranagar Villa (3BHK)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location / Neighborhood
                  </label>
                  <input
                    type="text"
                    value={newPropLocation}
                    onChange={(e) => setNewPropLocation(e.target.value)}
                    placeholder="e.g., Bengaluru, Indiranagar"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Operational Status
                  </label>
                  <select
                    value={newPropStatus}
                    onChange={(e) => setNewPropStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 bg-white"
                  >
                    {PROPERTY_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Next Check-In
                  </label>
                  <input
                    type="text"
                    value={newPropCheckIn}
                    onChange={(e) => setNewPropCheckIn(e.target.value)}
                    placeholder="e.g., 16 Dec, 2:00 PM"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Last / Current Guest
                  </label>
                  <input
                    type="text"
                    value={newPropLastGuest}
                    onChange={(e) => setNewPropLastGuest(e.target.value)}
                    placeholder="e.g., Priya Nair (3 Nights)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assignStandardRooms}
                  onChange={(e) => setAssignStandardRooms(e.target.checked)}
                  className="rounded border-slate-300 text-[#FF385C] focus:ring-[#FF385C]"
                />
                <span>
                  Auto-assign starter rooms (Living Room, Master Bedroom, Kitchen, Bathrooms)
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewPropForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProp}
                  className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingProp ? 'Saving...' : 'Save Property'}
                </button>
              </div>
            </form>
          )}

          {/* Property Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {properties.map((prop) => {
              const propAssets = assets.filter((a) => a.propertyId === prop.id);
              const propConsumables = consumables.filter((c) => c.propertyId === prop.id);
              const propRooms = rooms.filter((r) => r.properties.includes(prop.id));
              const isEditing = editingPropId === prop.id;

              return (
                <div
                  key={prop.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSavePropertyEdit(e, prop.id)}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#FF385C]">
                          Editing Property
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingPropId(null)}
                          className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={editPropForm.name || ''}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, name: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Short Name
                          </label>
                          <input
                            type="text"
                            required
                            value={editPropForm.shortName || ''}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, shortName: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Location
                          </label>
                          <input
                            type="text"
                            value={editPropForm.location || ''}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, location: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Status
                          </label>
                          <select
                            value={editPropForm.status || PROPERTY_STATUS_OPTIONS[0]}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, status: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 bg-white"
                          >
                            {PROPERTY_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Next Check-In
                          </label>
                          <input
                            type="text"
                            value={editPropForm.nextCheckIn || ''}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, nextCheckIn: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Last / Current Guest
                          </label>
                          <input
                            type="text"
                            value={editPropForm.lastGuest || ''}
                            onChange={(e) =>
                              setEditPropForm((f) => ({ ...f, lastGuest: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingPropId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingProp}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              {prop.status}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">#{prop.id}</span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900">{prop.name}</h3>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{prop.location}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {properties.length > 1 && <button type="button" onClick={() => startCopyInventory(prop.id)} className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer" title="Copy inventory to another property"><Copy className="w-3.5 h-3.5" /></button>}
                          <button
                            type="button"
                            onClick={() => startEditProperty(prop)}
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                            title="Edit Property"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {properties.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeletePropId(
                                  confirmDeletePropId === prop.id ? null : prop.id
                                )
                              }
                              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                              title="Delete Property"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            Next: <strong className="text-slate-800">{prop.nextCheckIn}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{prop.lastGuest}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                        <span>{propRooms.length} Rooms</span>
                        <span>{propAssets.length} Fixed Assets</span>
                        <span>{propConsumables.length} Consumables</span>
                      </div>

                      {confirmDeletePropId === prop.id && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-rose-800">
                            Delete property and its {propAssets.length + propConsumables.length} items?
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePropId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteProperty(prop.id);
                                setConfirmDeletePropId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: ROOMS & PROPERTY ASSIGNMENTS
      ===================================================================== */}
      {activeSubTab === 'rooms' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
            <h2 className="text-base font-bold text-slate-900">
              Room Directory & Property Mapping ({rooms.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rename rooms or control which properties include each room in their navigation tree.
            </p>
            </div>
            <button type="button" onClick={() => { setShowNewRoomForm((show) => !show); setNewRoomName(''); setNewRoomError(''); setNewRoomProperties(properties.map((property) => property.id)); }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> Add room
            </button>
          </div>

          {showNewRoomForm && (
            <form className="border-b border-slate-200 bg-slate-50 px-5 py-4 space-y-3" onSubmit={async (event) => {
              event.preventDefault();
              const name = newRoomName.trim();
              if (!name || newRoomProperties.length === 0) return;
              setSavingRoom(true);
              setNewRoomError('');
              try {
                await onAddRoom(name, newRoomProperties);
                setShowNewRoomForm(false);
                setNewRoomName('');
              } catch (error) {
                setNewRoomError(error instanceof Error ? error.message : 'Failed to add room.');
              } finally {
                setSavingRoom(false);
              }
            }}>
              <label className="block text-xs font-semibold text-slate-700">Room name
                <input autoFocus value={newRoomName} onChange={(event) => setNewRoomName(event.target.value)} placeholder="e.g. Laundry Room" className="mt-1 block w-full max-w-md rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900" />
              </label>
              <fieldset>
                <legend className="mb-1.5 text-xs font-semibold text-slate-700">Add to properties</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {properties.map((property) => <label key={property.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={newRoomProperties.includes(property.id)} onChange={(event) => setNewRoomProperties((current) => event.target.checked ? [...current, property.id] : current.filter((id) => id !== property.id))} className="accent-[#FF385C]" />{property.shortName}</label>)}
                </div>
              </fieldset>
              {newRoomError && <p role="alert" className="text-xs text-rose-600">{newRoomError}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={savingRoom || !newRoomName.trim() || newRoomProperties.length === 0} className="rounded-lg bg-[#FF385C] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer">{savingRoom ? 'Adding…' : 'Add room'}</button>
                <button type="button" onClick={() => setShowNewRoomForm(false)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100">
            {rooms.map((room) => {
              const roomItemsCount =
                assets.filter((a) => a.roomId === room.id).length +
                consumables.filter((c) => c.roomId === room.id).length;
              const isEditingRoom = editingRoomId === room.id;

              return (
                <div
                  key={room.id}
                  className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isEditingRoom ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editRoomName}
                          onChange={(e) => setEditRoomName(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRoomName(room.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRoomId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-bold text-slate-900">{room.name}</p>
                        <p className="text-[11px] text-slate-500">
                          ID: <span className="font-mono">{room.id}</span> • {roomItemsCount} items assigned
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {properties.map((p) => {
                      const assigned = room.properties.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleToggleRoomProperty(room, p.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            assigned
                              ? 'bg-[#FF385C]/10 text-[#FF385C] border-[#FF385C]/30'
                              : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {assigned ? '✓ ' : '+ '}
                          {p.shortName}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoomId(room.id);
                        setEditRoomName(room.name);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                      title="Rename Room"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {rooms.length > 1 && roomItemsCount === 0 && (
                      confirmDeleteRoomId === room.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteRoom(room.id);
                            setConfirmDeleteRoomId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRoomId(room.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                          title="Delete Empty Room"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: WORKSPACE & OPERATIONS SETTINGS
      ===================================================================== */}
      {activeSubTab === 'operations' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-6"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Workspace, Currency & Inventory Thresholds
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved directly to MongoDB and applied across all views immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Workspace Brand Name
              </label>
              <input
                type="text"
                value={settingsForm.workspaceName}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, workspaceName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Workspace Subtitle
              </label>
              <input
                type="text"
                value={settingsForm.workspaceSubtitle}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, workspaceSubtitle: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operations Manager / Host Name
              </label>
              <input
                type="text"
                value={settingsForm.managerName}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, managerName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Currency Display
              </label>
              <select
                value={settingsForm.currency}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    currency: e.target.value as AppSettings['currency']
                  }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
              >
                <option value="INR">INR (₹ Indian Rupee)</option>
                <option value="USD">USD ($ US Dollar)</option>
                <option value="EUR">EUR (€ Euro)</option>
                <option value="GBP">GBP (£ British Pound)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Low-Stock Threshold (% of Par Level)
              </label>
              <input
                type="number"
                min={10}
                max={90}
                value={settingsForm.defaultReorderPercent}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    defaultReorderPercent: Number(e.target.value)
                  }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Used to calculate reorder alert thresholds on newly created consumables.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Quick-Restock Supplier
              </label>
              <input
                type="text"
                value={settingsForm.defaultSupplier}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, defaultSupplier: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <input
                type="checkbox"
                checked={settingsForm.autoFlagTurnoverDamage}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, autoFlagTurnoverDamage: e.target.checked }))
                }
                className="mt-0.5 rounded border-slate-300 text-[#FF385C]"
              />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Auto-flag damaged assets during Turnover Check
                </p>
                <p className="text-[11px] text-slate-500">
                  Automatically moves flagged items to &ldquo;Needs Repair&rdquo; and surfaces Action Center alerts when a checkout inspection is submitted.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <input
                type="checkbox"
                checked={settingsForm.includeSpotInReorderExport}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    includeSpotInReorderExport: e.target.checked
                  }))
                }
                className="mt-0.5 rounded border-slate-300 text-[#FF385C]"
              />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Include Room & Wardrobe/Spot tags in WhatsApp / Blinkit Reorder Export
                </p>
                <p className="text-[11px] text-slate-500">
                  Helps housekeeping staff place restocked items straight into the right shelf or cabinet.
                </p>
              </div>
            </label>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E02849] disabled:opacity-50 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Settings to MongoDB'}</span>
            </button>
          </div>
        </form>
      )}

      {/* =====================================================================
          TAB 4: BACKUP & DATABASE UTILITIES
      ===================================================================== */}
      {activeSubTab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Export MongoDB Inventory Backup</h3>
              <p className="text-xs text-slate-500 mt-1">
                Download a complete JSON snapshot of your properties, rooms, fixed assets, consumables, and workspace settings.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download JSON Snapshot</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-2xs flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-rose-800">Restore Demo Seed Data</h3>
              <p className="text-xs text-slate-500 mt-1">
                Replaces all current MongoDB properties, rooms, assets, consumables, and settings with the original starter dataset.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore Starter Dataset</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={handleResetDb}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {resettingDb ? 'Restoring...' : 'Yes, Reset Database'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {copySourceId && (() => {
        const source = properties.find((property) => property.id === copySourceId);
        const targetRooms = rooms.filter((room) => room.properties.includes(copyTargetId));
        const sourceRooms = rooms.filter((room) => room.properties.includes(copySourceId));
        const sourceAssets = assets.filter((item) => item.propertyId === copySourceId);
        const sourceConsumables = consumables.filter((item) => item.propertyId === copySourceId);
        return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4" onClick={() => !copyingInventory && setCopySourceId(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="copy-inventory-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><h2 id="copy-inventory-title" className="text-base font-bold text-slate-900">Copy inventory</h2><p className="mt-0.5 text-xs text-slate-500">Copy from {source?.name}. The source stays unchanged.</p></div><button type="button" disabled={copyingInventory} onClick={() => setCopySourceId(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button></header>
            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
              <label className="block text-xs font-semibold text-slate-700">Destination property<select value={copyTargetId} onChange={(event) => { const id = event.target.value; setCopyTargetId(id); const destRooms = rooms.filter((room) => room.properties.includes(id)); setRoomMap(Object.fromEntries(sourceRooms.map((room) => [room.id, destRooms.some((candidate) => candidate.id === room.id) ? room.id : destRooms[0]?.id || '']))); }} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">{properties.filter((property) => property.id !== copySourceId).map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}</select></label>
              <fieldset className="space-y-2"><legend className="mb-2 text-xs font-semibold text-slate-700">Items to copy</legend><label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={copyConsumables} onChange={(event) => setCopyConsumables(event.target.checked)} />Consumables <span className="text-xs text-slate-500">({sourceConsumables.length})</span></label><label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={copyAssets} onChange={(event) => setCopyAssets(event.target.checked)} />Fixed assets <span className="text-xs text-slate-500">({sourceAssets.length})</span></label></fieldset>
              <div><h3 className="mb-2 text-xs font-semibold text-slate-700">Room mapping</h3>{sourceRooms.length === 0 ? <p className="text-xs text-slate-500">No rooms are assigned to this property.</p> : <div className="space-y-2">{sourceRooms.map((room) => <label key={room.id} className="grid grid-cols-2 items-center gap-3 text-xs text-slate-600"><span>{room.name}</span><select value={roomMap[room.id] || ''} onChange={(event) => setRoomMap((current) => ({ ...current, [room.id]: event.target.value }))} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"><option value="">Skip this room</option>{targetRooms.map((targetRoom) => <option key={targetRoom.id} value={targetRoom.id}>{targetRoom.name}</option>)}</select></label>)}</div>}</div>
              <label className="block text-xs font-semibold text-slate-700">If an item with the same name exists<select value={duplicateMode} onChange={(event) => setDuplicateMode(event.target.value as 'separate' | 'merge' | 'skip')} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="separate">Add as a separate item</option><option value="merge">Merge consumable quantities; keep assets separate</option><option value="skip">Skip matching items</option></select></label>
              <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">{copyConsumables ? sourceConsumables.length : 0} consumables and {copyAssets ? sourceAssets.length : 0} assets are available to copy. Unmapped room placements will be skipped.</p>
              {copyError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{copyError}</p>}
            </div>
            <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4"><button type="button" disabled={copyingInventory} onClick={() => setCopySourceId(null)} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button><button type="button" disabled={copyingInventory || (!copyAssets && !copyConsumables) || !targetRooms.length} onClick={submitCopyInventory} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{copyingInventory ? 'Copying…' : 'Copy inventory'}</button></footer>
          </section>
        </div>;
      })()}
    </div>
  );
}
