'use client';

import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import ActionCenterTodoList from '@/components/ActionCenterTodoList';
import VoiceOpsAgent from '@/components/VoiceOpsAgent';
import {
  LayoutDashboard,
  Package,
  Armchair,
  ClipboardCheck,
  Plus,
  Search,
  Building2,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Wrench,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  RefreshCw,
  MapPin,
  X,
  Layers,
  Sofa,
  BedDouble,
  BedSingle,
  UtensilsCrossed,
  Bath,
  Sun,
  DoorOpen,
  Menu,
  Folder,
  FolderOpen,
  FolderPlus,
  GripVertical,
  ImagePlus,
  LayoutGrid,
  ListFilter,
  Pencil,
  Settings as SettingsIcon,
  History as HistoryIcon,
  LoaderCircle,
  Trash2
} from 'lucide-react';
import SettingsView from '@/components/SettingsView';
import AuditHistoryView from '@/components/AuditHistoryView';
import { ROOM_SPOT_SUGGESTIONS } from '@/lib/constants';
import type {
  AddItemPayload,
  AddModalConfig,
  AuditEvent,
  AssetCheck,
  AssetItem,
  ConsumableItem,
  InventoryData,
  AppSettings,
  Property,
  RoomDef,
  RoomStats,
  SpotFolderMeta,
  SpotGroup
} from '@/lib/types';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const formatINR = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

async function compressItemPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not read image'));
    });
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not process this photo.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const compressed = canvas.toDataURL('image/jpeg', 0.72);
    if (compressed.length > 900_000) throw new Error('Photo is too large after compression. Choose a smaller image.');
    return compressed;
  } finally {
    URL.revokeObjectURL(source);
  }
}

function SpotFolderThumbnail({
  customPhoto,
  itemPhotos,
  spotName,
  size = 'card'
}: {
  customPhoto?: string;
  itemPhotos: string[];
  spotName: string;
  size?: 'card' | 'compact';
}) {
  const uniquePhotos = useMemo(() => Array.from(new Set(itemPhotos.filter(Boolean))), [itemPhotos]);
  const previewPhotos = uniquePhotos.slice(0, 4);
  const extraCount = Math.max(0, uniquePhotos.length - 4);
  const isCompact = size === 'compact';

  if (customPhoto) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-100">
        <img src={customPhoto} alt={spotName} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
      </div>
    );
  }

  if (previewPhotos.length === 0) {
    return (
      <div className="relative h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-50 to-slate-100 text-indigo-400">
        <Folder className={isCompact ? 'w-5 h-5' : 'w-11 h-11 stroke-[1.5]'} />
        {!isCompact && (
          <span className="mt-1.5 text-[11px] font-medium text-slate-400">No photos yet</span>
        )}
      </div>
    );
  }

  if (previewPhotos.length === 1) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-100">
        <img src={previewPhotos[0]} alt={spotName} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
      </div>
    );
  }

  if (previewPhotos.length === 2) {
    return (
      <div className={`relative h-full w-full grid grid-cols-2 grid-rows-1 ${isCompact ? 'gap-[1px]' : 'gap-0.5'} bg-white overflow-hidden`}>
        {previewPhotos.map((src, idx) => (
          <img key={idx} src={src} alt={`${spotName} item ${idx + 1}`} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
        ))}
      </div>
    );
  }

  if (previewPhotos.length === 3) {
    return (
      <div className={`relative h-full w-full grid grid-cols-2 grid-rows-2 ${isCompact ? 'gap-[1px]' : 'gap-0.5'} bg-white overflow-hidden`}>
        <img src={previewPhotos[0]} alt={`${spotName} item 1`} className="row-span-2 block h-full w-full min-h-0 min-w-0 object-cover object-center" />
        <img src={previewPhotos[1]} alt={`${spotName} item 2`} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
        <img src={previewPhotos[2]} alt={`${spotName} item 3`} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full grid grid-cols-2 grid-rows-2 ${isCompact ? 'gap-[1px]' : 'gap-0.5'} bg-white overflow-hidden`}>
      {previewPhotos.map((src, idx) => (
        <div key={idx} className="relative h-full w-full min-h-0 min-w-0 overflow-hidden">
          <img src={src} alt={`${spotName} item ${idx + 1}`} className="block h-full w-full min-h-0 min-w-0 object-cover object-center" />
          {!isCompact && idx === 3 && extraCount > 0 && (
            <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center text-white text-xs font-bold">
              +{extraCount}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function SpotTagPicker({
  availableSpots,
  selectedSpot,
  onSelect,
  accent = 'indigo'
}: {
  availableSpots: string[];
  selectedSpot: string;
  onSelect: (spot: string) => void;
  accent?: 'indigo' | 'teal';
}) {
  const [addingCustom, setAddingCustom] = useState(false);
  const [customDraft, setCustomDraft] = useState('');

  const trimmedSelected = selectedSpot.trim();
  const options = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of [...(trimmedSelected ? [trimmedSelected] : []), ...availableSpots]) {
      const value = raw.trim();
      if (!value) continue;
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(value);
    }
    return list;
  }, [availableSpots, trimmedSelected]);

  const activeClasses =
    accent === 'teal'
      ? 'border-teal-600 bg-teal-600 text-white shadow-2xs'
      : 'border-indigo-600 bg-indigo-600 text-white shadow-2xs';
  const inactiveClasses =
    accent === 'teal'
      ? 'border-teal-200 bg-white text-teal-800 hover:border-teal-400'
      : 'border-indigo-200 bg-white text-indigo-800 hover:border-indigo-400';

  const commitCustomSpot = () => {
    const clean = customDraft.trim();
    if (clean) onSelect(clean);
    setCustomDraft('');
    setAddingCustom(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-0.5">Spot (optional):</span>
        {options.map((spot) => {
          const isActive = trimmedSelected.toLowerCase() === spot.toLowerCase();
          return (
            <button
              key={spot}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(isActive ? '' : spot)}
              title={isActive ? 'Click to unlink from folder' : `Attach to ${spot}`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${isActive ? activeClasses : inactiveClasses
                }`}
            >
              <Folder className={`w-3 h-3 shrink-0 ${isActive ? 'text-white/90' : 'opacity-60'}`} />
              <span>{spot}</span>
            </button>
          );
        })}
        {addingCustom ? (
          <div className="inline-flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitCustomSpot();
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  setCustomDraft('');
                  setAddingCustom(false);
                }
              }}
              placeholder="New spot name..."
              className="w-36 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={commitCustomSpot}
              className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => { setCustomDraft(''); setAddingCustom(false); }}
              className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Cancel new spot"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingCustom(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>New spot</span>
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500">
        {trimmedSelected
          ? `Attached to "${trimmedSelected}" folder. Click the selected tag again to move directly to the room.`
          : 'No spot selected — linked directly to the room.'}
      </p>
    </div>
  );
}

function ItemPhotoField({ value, onChange }: { value?: string; onChange: (photo?: string) => void }) {
  const [error, setError] = useState('');
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">Item Photo</label>
      <input type="file" accept="image/*" capture="environment"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          setError('');
          if (!file) return;
          try { onChange(await compressItemPhoto(file)); }
          catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not process this photo.'); }
        }}
        className="block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold" />
      <p className="mt-1 text-[11px] text-slate-500">Stored with the item.</p>
      {error && <p role="alert" className="mt-1 text-xs text-rose-600">{error}</p>}
      {value && <div className="mt-2 flex items-start gap-2">
        <img src={value} alt="Item" className="h-24 w-24 rounded-lg border border-slate-200 object-cover" />
        <button type="button" onClick={() => { onChange(undefined); setError(''); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700">Remove photo</button>
      </div>}
    </div>
  );
}

const getConsumableStatus = (item: ConsumableItem): 'Out of Stock' | 'Low Stock' | 'Healthy' => {
  if (item.currentQty === 0) return 'Out of Stock';
  if (item.currentQty <= item.reorderThreshold) return 'Low Stock';
  return 'Healthy';
};

const consumablePlacementRows = (item: ConsumableItem) => item.placements?.length
  ? item.placements
  : [{ roomId: item.roomId, subLocation: item.subLocation, currentQty: item.currentQty }];

const assetPlacementRows = (item: AssetItem) => item.placements?.length
  ? item.placements
  : [{ roomId: item.roomId, subLocation: item.subLocation, condition: item.condition, quantity: 1 }];

const consumablesForRoom = (items: ConsumableItem[], roomId: string) => items.flatMap((item) =>
  consumablePlacementRows(item).filter((placement) => roomId === 'all' || placement.roomId === roomId).map((placement) => ({
    ...item, roomId: placement.roomId, subLocation: placement.subLocation, currentQty: placement.currentQty,
    activePlacementRoomId: placement.roomId
  }))
);

const assetsForRoom = (items: AssetItem[], roomId: string) => items.flatMap((item) =>
  assetPlacementRows(item).filter((placement) => roomId === 'all' || placement.roomId === roomId).map((placement) => ({
    ...item, roomId: placement.roomId, subLocation: placement.subLocation, condition: placement.condition,
    placementQuantity: Math.max(1, Number(placement.quantity) || 1),
    activePlacementRoomId: placement.roomId
  }))
);

function getProgressColors(pct: number) {
  if (pct <= 33) return { bar: '#f43f5e', text: 'text-rose-600' };
  if (pct < 75) return { bar: '#f59e0b', text: 'text-amber-700' };
  return { bar: '#10b981', text: 'text-emerald-700' };
}

function ConsumableRoomSliders({
  itemId,
  itemName,
  placements,
  parLevel,
  unit,
  activeRoomId,
  highlightRoomId,
  getRoomName,
  onCommit
}: {
  itemId: string;
  itemName: string;
  placements: { roomId: string; subLocation: string; currentQty: number }[];
  parLevel: number;
  unit: string;
  activeRoomId: string;
  highlightRoomId?: string;
  getRoomName: (roomId: string) => string;
  onCommit: (placementIndex: number, nextQty: number) => void;
}) {
  const [drafts, setDrafts] = useState<Record<number, number>>({});
  const pendingRef = useRef<Record<number, number | null>>({});
  const maxVal = Math.max(1, Number(parLevel) || 1);

  const effectiveTotal = placements.reduce((sum, placement, index) => {
    const baseQty = Math.max(0, Number(placement.currentQty) || 0);
    return sum + (drafts[index] ?? baseQty);
  }, 0);
  const totalPct = Math.min(100, Math.round((effectiveTotal / maxVal) * 100));
  const { bar: barColor, text: countColor } = getProgressColors(totalPct);

  const commitIndex = (index: number, originalQty: number) => {
    const nextQty = pendingRef.current[index] ?? null;
    pendingRef.current[index] = null;
    setDrafts((prev) => {
      if (!(index in prev)) return prev;
      const next = { ...prev };
      delete next[index];
      return next;
    });
    if (nextQty !== null && nextQty !== originalQty) {
      onCommit(index, nextQty);
    }
  };

  return (
    <div
      className="mt-3 pt-3 border-t border-slate-100 space-y-2"
      draggable={false}
      onDragStart={(e) => { e.preventDefault(); e.stopPropagation(); }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {placements.length > 1 && (
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          <span>Stock by room ({placements.length})</span>
          <span className={`tabular-nums normal-case font-bold ${countColor}`}>
            Total: {effectiveTotal}/{maxVal} {unit}
          </span>
        </div>
      )}
      {placements.map((placement, index) => {
        const qty = Math.max(0, Number(placement.currentQty) || 0);
        const displayQty = drafts[index] ?? qty;
        const clampedValue = Math.min(maxVal, Math.max(0, displayQty));
        const pct = Math.min(100, Math.round((clampedValue / maxVal) * 100));
        const isHighlighted = activeRoomId !== 'all' && placements.length > 1 && placement.roomId === highlightRoomId;
        const roomName = getRoomName(placement.roomId);

        return (
          <div
            key={`${itemId}-${placement.roomId}-${index}`}
            className={`rounded-xl border px-2.5 py-2 transition-colors ${isHighlighted
              ? 'border-indigo-200 bg-indigo-50/40'
              : 'border-slate-100 bg-slate-50/70'
              }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="min-w-0 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: barColor }}
                />
                <span className="truncate">{roomName}</span>
                {placement.subLocation && (
                  <span className="truncate text-[10px] font-normal text-slate-400">
                    · {placement.subLocation}
                  </span>
                )}
              </span>
              <span className={`shrink-0 text-[11px] font-bold tabular-nums ${countColor}`}>
                {displayQty}/{maxVal} {unit}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={maxVal}
              step={1}
              value={clampedValue}
              aria-label={`Stock for ${itemName} in ${roomName}`}
              onChange={(e) => {
                const next = Math.max(0, Number(e.target.value));
                pendingRef.current[index] = next;
                setDrafts((prev) => ({ ...prev, [index]: next }));
              }}
              onPointerUp={() => commitIndex(index, qty)}
              onTouchEnd={() => commitIndex(index, qty)}
              onKeyUp={() => commitIndex(index, qty)}
              onBlur={() => commitIndex(index, qty)}
              className="stock-slider block w-full cursor-pointer"
              style={{
                ['--slider-color' as string]: barColor,
                background: `linear-gradient(to right, ${barColor} 0%, ${barColor} ${pct}%, #e2e8f0 ${pct}%, #e2e8f0 100%)`
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

const RoomIcon = ({ type, className = 'w-4 h-4' }: { type: string; className?: string }) => {
  switch (type) {
    case 'sofa':
      return <Sofa className={className} />;
    case 'bed-double':
      return <BedDouble className={className} />;
    case 'bed-single':
      return <BedSingle className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'bath':
      return <Bath className={className} />;
    case 'sun':
      return <Sun className={className} />;
    default:
      return <DoorOpen className={className} />;
  }
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

type AppProps = {
  initialData?: InventoryData;
  initialView?: string;
  initialRoomId?: string;
};

const VALID_VIEWS = new Set(['overview', 'reorder', 'turnover', 'room', 'audit', 'settings']);
const COMMON_CONSUMABLE_UNITS = ['pcs', 'kg', 'g', 'l', 'ml', 'bottle', 'pack', 'roll'];

function viewFromPath(pathname: string) {
  const segments = pathname.split('/').filter(Boolean);
  const view = segments[0] === 'room' ? 'room' : segments[0] || 'overview';
  return {
    view: VALID_VIEWS.has(view) ? view : 'overview',
    roomId: segments[0] === 'room' ? segments[1] : undefined
  };
}

function pathForView(view: string, roomId: string) {
  return view === 'room' ? `/room/${encodeURIComponent(roomId)}` : `/${view}`;
}

export default function App({ initialData, initialView = 'overview', initialRoomId }: AppProps) {
  // Core Inventory State (loaded from MongoDB)
  const [properties, setProperties] = useState<Property[]>(initialData?.properties ?? []);
  const [rooms, setRooms] = useState<RoomDef[]>(initialData?.rooms ?? []);
  const [consumables, setConsumables] = useState<ConsumableItem[]>(initialData?.consumables ?? []);
  const [assets, setAssets] = useState<AssetItem[]>(initialData?.assets ?? []);
  const [spots, setSpots] = useState<SpotFolderMeta[]>(initialData?.spots ?? []);
  const [settings, setSettings] = useState<AppSettings>(initialData?.settings ?? {
    id: 'app-settings', workspaceName: 'HostVault', workspaceSubtitle: 'Airbnb Inventory OS',
    managerName: '', currency: 'INR', defaultReorderPercent: 40, defaultSupplier: '',
    autoFlagTurnoverDamage: true, includeSpotInReorderExport: true
  });
  const [isLoadingData, setIsLoadingData] = useState(!initialData);

  // Global Property & Navigation State
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    initialData?.properties[0]?.id ?? 'prop-1'
  ); // 'all' | propertyId
  const [propertyPreferenceReady, setPropertyPreferenceReady] = useState(false);
  const propertyPreferenceRestored = useRef(false);
  // activeView: 'overview' | 'reorder' | 'turnover' | 'room'
  const [activeView, setActiveView] = useState(initialView);
  const [activeRoomId, setActiveRoomId] = useState(
    initialRoomId ?? initialData?.rooms.find((r) => r.id === 'master-bed')?.id ?? initialData?.rooms[0]?.id ?? 'master-bed'
  );
  const lastSyncedPath = useRef<string | null>(null);

  useEffect(() => {
    if (!properties.length || propertyPreferenceRestored.current) return;
    propertyPreferenceRestored.current = true;
    try {
      const storedPropertyId = localStorage.getItem('stockstay-active-property');
      if (storedPropertyId && (storedPropertyId === 'all' || properties.some((property) => property.id === storedPropertyId))) {
        setSelectedPropertyId(storedPropertyId);
      } else {
        setSelectedPropertyId(properties[0].id);
      }
    } catch {
      setSelectedPropertyId(properties[0].id);
    }
    setPropertyPreferenceReady(true);
  }, [properties]);

  useEffect(() => {
    if (!propertyPreferenceReady) return;
    try { localStorage.setItem('stockstay-active-property', selectedPropertyId); } catch { /* Storage may be disabled. */ }
  }, [propertyPreferenceReady, selectedPropertyId]);

  useEffect(() => {
    const syncPath = () => {
      const nextPath = pathForView(activeView, activeRoomId);
      if (window.location.pathname === nextPath) {
        lastSyncedPath.current = nextPath;
        return;
      }
      if (lastSyncedPath.current === null) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
      lastSyncedPath.current = nextPath;
    };

    syncPath();
  }, [activeView, activeRoomId]);

  useEffect(() => {
    const restoreFromPath = () => {
      const route = viewFromPath(window.location.pathname);
      setActiveView(route.view);
      if (route.roomId) setActiveRoomId(decodeURIComponent(route.roomId));
    };
    window.addEventListener('popstate', restoreFromPath);
    return () => window.removeEventListener('popstate', restoreFromPath);
  }, []);
  // activeSubSection: 'all' | 'assets' | 'consumables'
  const [activeSubSection, setActiveSubSection] = useState('all');
  // Spot / Furniture Sub-location Filtering & Grouping State
  const [selectedSpotFilter, setSelectedSpotFilter] = useState('ALL');
  const [selectedAllViewRoomId, setSelectedAllViewRoomId] = useState('ALL');
  const [groupBySpot, setGroupBySpot] = useState(
    () => initialView === 'room' && initialRoomId !== 'all'
  );
  const [showAllExpanded, setShowAllExpanded] = useState(false);
  const pendingSpotRef = useRef<string | null>(null);
  const [editingSpotFolder, setEditingSpotFolder] = useState<{
    propertyId: string;
    roomId: string;
    spotName: string;
    currentPhoto?: string;
    itemPhotos: string[];
  } | null>(null);
  const [draggingItem, setDraggingItem] = useState<{
    itemType: 'asset' | 'consumable';
    itemId: string;
    sourceRoomId: string;
    sourceSpot: string;
    itemName: string;
  } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Drawers
  const [selectedAsset, setSelectedAsset] = useState<AssetItem | null>(null);
  const [selectedConsumable, setSelectedConsumable] = useState<ConsumableItem | null>(null);
  const [addModalConfig, setAddModalConfig] = useState<AddModalConfig | null>(null); // { type: 'asset' | 'consumable', roomId, subLocation }
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [copiedReorderList, setCopiedReorderList] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [auditDrawerItem, setAuditDrawerItem] = useState<Pick<AssetItem, 'id' | 'name' | 'subLocation'> | Pick<ConsumableItem, 'id' | 'name' | 'subLocation'> | null>(null);
  const [itemAuditEvents, setItemAuditEvents] = useState<AuditEvent[]>([]);
  const [recentActivity, setRecentActivity] = useState<AuditEvent[]>([]);
  const [ajaxPending, setAjaxPending] = useState(0);
  const [itemAuditLoading, setItemAuditLoading] = useState(false);
  const [itemAuditError, setItemAuditError] = useState('');

  // Turnover Inspection State
  const [turnoverPropertyId, setTurnoverPropertyId] = useState(
    initialData?.properties[0]?.id ?? 'prop-1'
  );
  const [turnoverStep, setTurnoverStep] = useState(0);
  const [inspectionAssetChecks, setInspectionAssetChecks] = useState<Record<string, AssetCheck>>({});
  const [inspectionConsumableUsage, setInspectionConsumableUsage] = useState<Record<string, number>>({});
  const [turnoverCompleted, setTurnoverCompleted] = useState(false);

  useLayoutEffect(() => {
    const originalFetch = window.fetch;
    let pending = 0;
    const trackedFetch: typeof window.fetch = (input, init) => {
      pending += 1;
      setAjaxPending(pending);
      return originalFetch.call(window, input, init).finally(() => {
        pending = Math.max(0, pending - 1);
        setAjaxPending(pending);
      });
    };

    window.fetch = trackedFetch;
    return () => {
      if (window.fetch === trackedFetch) window.fetch = originalFetch;
    };
  }, []);

  // Fallback fetch if rendered client-only without SSR initialData
  useEffect(() => {
    if (initialData) return;
    let active = true;
    fetch('/api/inventory')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load inventory');
        return res.json();
      })
      .then((data: InventoryData) => {
        if (!active) return;
        setProperties(data.properties);
        setRooms(data.rooms);
        setConsumables(data.consumables);
        setAssets(data.assets);
        setSpots(data.spots ?? []);
        setSettings(data.settings);
        if (data.properties[0]) {
          setSelectedPropertyId(data.properties[0].id);
          setTurnoverPropertyId(data.properties[0].id);
        }
        setIsLoadingData(false);
      })
      .catch(() => {
        if (active) setIsLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [initialData]);

  useEffect(() => {
    if (!auditDrawerItem) {
      setItemAuditEvents([]);
      setItemAuditError('');
      return;
    }
    const controller = new AbortController();
    setItemAuditLoading(true);
    setItemAuditError('');
    fetch(`/api/audit?itemId=${encodeURIComponent(auditDrawerItem.id)}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Could not load this item’s audit history');
        return res.json();
      })
      .then((events: AuditEvent[]) => setItemAuditEvents(events))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setItemAuditError(error.message);
      })
      .finally(() => { if (!controller.signal.aborted) setItemAuditLoading(false); });
    return () => controller.abort();
  }, [auditDrawerItem?.id]);

  useEffect(() => {
    if (activeView !== 'overview') return;
    const controller = new AbortController();
    fetch(`/api/audit?propertyId=${encodeURIComponent(selectedPropertyId)}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Could not load recent activity');
        return res.json();
      })
      .then((events: AuditEvent[]) => setRecentActivity(events.slice(0, 4)))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setRecentActivity([]);
      });
    return () => controller.abort();
  }, [activeView, selectedPropertyId]);

  // Reset spot filter whenever room or property changes (unless navigating straight into a spot)
  useEffect(() => {
    if (pendingSpotRef.current !== null) {
      pendingSpotRef.current = null;
      return;
    }
    setSelectedSpotFilter('ALL');
    setShowAllExpanded(false);
  }, [activeRoomId, selectedPropertyId]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Visible Rooms based on Selected Property
  const visibleRooms = useMemo(() => {
    return rooms.filter((room) =>
      selectedPropertyId === 'all' ? true : room.properties.includes(selectedPropertyId)
    );
  }, [rooms, selectedPropertyId]);

  // Property-scoped Inventory
  const propertyConsumables = useMemo(() => {
    return consumables.filter((item) =>
      selectedPropertyId === 'all' ? true : item.propertyId === selectedPropertyId
    );
  }, [consumables, selectedPropertyId]);

  const propertyAssets = useMemo(() => {
    return assets.filter((item) =>
      selectedPropertyId === 'all' ? true : item.propertyId === selectedPropertyId
    );
  }, [assets, selectedPropertyId]);

  // Room-level Stats Helper
  const roomStatsMap = useMemo(() => {
    const map: Record<string, RoomStats> = {};
    visibleRooms.forEach((room) => {
      const rAssets = assetsForRoom(propertyAssets, room.id);
      const rConsumables = consumablesForRoom(propertyConsumables, room.id);
      const lowConsumables = rConsumables.filter((c) => getConsumableStatus(c) !== 'Healthy');
      const damagedAssets = rAssets.filter(
        (a) => a.condition === 'Needs Repair' || a.condition === 'Damaged'
      );
      const totalAssetValue = rAssets.reduce((sum, a) => sum + Number(a.purchaseCost || 0) * (a.placementQuantity || 1), 0);
      const totalAssetUnits = rAssets.reduce((sum, asset) => sum + (asset.placementQuantity || 1), 0);
      const totalItems = totalAssetUnits + rConsumables.length;
      const issueCount = lowConsumables.length + damagedAssets.length;
      const healthScore =
        totalItems === 0 ? 100 : Math.max(0, Math.round(((totalItems - issueCount) / totalItems) * 100));

      const uniqueSpots = new Set([
        ...rAssets.map((a) => a.subLocation || 'General Room Area'),
        ...rConsumables.map((c) => c.subLocation || 'General Room Area')
      ]);

      map[room.id] = {
        assetsCount: totalAssetUnits,
        consumablesCount: rConsumables.length,
        totalItems,
        spotsCount: uniqueSpots.size,
        lowConsumablesCount: lowConsumables.length,
        damagedAssetsCount: damagedAssets.length,
        hasCriticalAlert:
          damagedAssets.length > 0 || rConsumables.some((c) => c.currentQty === 0),
        hasWarningAlert: lowConsumables.length > 0,
        totalAssetValue,
        healthScore
      };
    });
    return map;
  }, [visibleRooms, propertyAssets, propertyConsumables]);

  // Global Portfolio KPIs
  const kpis = useMemo(() => {
    const totalAssetValue = propertyAssets.reduce((acc, item) => acc + Number(item.purchaseCost || 0), 0);
    const lowOrOutConsumables = propertyConsumables.filter(
      (item) => getConsumableStatus(item) !== 'Healthy'
    );
    const outOfStockCount = propertyConsumables.filter((item) => item.currentQty === 0).length;
    const maintenanceIssues = propertyAssets.filter(
      (item) => item.condition === 'Needs Repair' || item.condition === 'Damaged'
    );

    return {
      totalAssetValue,
      totalAssetsCount: propertyAssets.length,
      lowOrOutCount: lowOrOutConsumables.length,
      outOfStockCount,
      maintenanceIssuesCount: maintenanceIssues.length,
      lowOrOutConsumables,
      maintenanceIssues
    };
  }, [propertyAssets, propertyConsumables]);

  // Reorder List Items
  const reorderItems = useMemo(() => {
    return consumablesForRoom(propertyConsumables, 'all')
      .filter((item) => item.currentQty < item.parLevel)
      .map((item) => {
        const qtyNeeded = item.parLevel - item.currentQty;
        return {
          ...item,
          qtyNeeded,
          estimatedTotal: qtyNeeded * item.unitCost
        };
      });
  }, [propertyConsumables]);

  const reorderGrandTotal = useMemo(
    () => reorderItems.reduce((sum, item) => sum + item.estimatedTotal, 0),
    [reorderItems]
  );

  // Left Nav Selection Handlers
  const handleSelectRoomSubsection = (roomId: string, subSection = 'all', spotName = 'ALL') => {
    if (roomId !== activeRoomId) {
      pendingSpotRef.current = spotName;
    }
    setActiveView('room');
    setActiveRoomId(roomId);
    setActiveSubSection(subSection);
    setSelectedSpotFilter(spotName);
    setGroupBySpot(roomId !== 'all');
    setShowAllExpanded(false);
    setMobileNavOpen(false);
  };

  const handleSelectAllInventory = (subSection: 'assets' | 'consumables') => {
    setActiveView('room');
    setActiveRoomId('all');
    setActiveSubSection(subSection);
    setSelectedSpotFilter('ALL');
    setSelectedAllViewRoomId('ALL');
    setGroupBySpot(false);
    setShowAllExpanded(false);
    setMobileNavOpen(false);
  };

  const handleOpenSpotFolder = (spotName: string) => {
    setSelectedSpotFilter(spotName);
    setShowAllExpanded(false);
  };

  const handleBackToFolders = () => {
    setSelectedSpotFilter('ALL');
    setShowAllExpanded(false);
    if (searchQuery.trim().length > 0 && selectedSpotFilter === 'ALL' && !showAllExpanded) {
      setSearchQuery('');
    }
  };

  const getSpotMeta = (propertyId: string, roomId: string, spotName: string): SpotFolderMeta | undefined => {
    const normalized = spotName.trim().toLowerCase();
    const exact = spots.find(
      (s) => s.propertyId === propertyId && s.roomId === roomId && s.spotName.trim().toLowerCase() === normalized
    );
    if (exact) return exact;
    if (propertyId === 'all') {
      return spots.find(
        (s) => s.roomId === roomId && s.spotName.trim().toLowerCase() === normalized && Boolean(s.photoDataUrl)
      );
    }
    return undefined;
  };

  const handleSaveSpotPhoto = async (
    target: { propertyId: string; roomId: string; spotName: string },
    photoDataUrl?: string,
    removePhoto?: boolean,
    newSpotName?: string
  ) => {
    const trimmedNewName = (newSpotName || '').trim();
    const isRenaming = Boolean(trimmedNewName && trimmedNewName !== target.spotName);
    const finalSpotName = isRenaming ? trimmedNewName : target.spotName;

    const res = await fetch('/api/spots', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propertyId: target.propertyId,
        roomId: target.roomId,
        spotName: target.spotName,
        newSpotName: isRenaming ? finalSpotName : undefined,
        photoDataUrl,
        removePhoto
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save folder');

    const oldNormalized = target.spotName.trim().toLowerCase();
    const newNormalized = finalSpotName.trim().toLowerCase();

    if (isRenaming) {
      setAssets((prev) =>
        prev.map((a) => {
          if (a.propertyId !== target.propertyId) return a;
          const nextSubLocation =
            a.roomId === target.roomId && (a.subLocation || '').trim().toLowerCase() === oldNormalized
              ? finalSpotName
              : a.subLocation;
          const nextPlacements = a.placements?.map((p) =>
            p.roomId === target.roomId && (p.subLocation || '').trim().toLowerCase() === oldNormalized
              ? { ...p, subLocation: finalSpotName }
              : p
          );
          return {
            ...a,
            subLocation: nextSubLocation,
            ...(nextPlacements ? { placements: nextPlacements } : {})
          };
        })
      );
      setConsumables((prev) =>
        prev.map((c) => {
          if (c.propertyId !== target.propertyId) return c;
          const nextSubLocation =
            c.roomId === target.roomId && (c.subLocation || '').trim().toLowerCase() === oldNormalized
              ? finalSpotName
              : c.subLocation;
          const nextPlacements = c.placements?.map((p) =>
            p.roomId === target.roomId && (p.subLocation || '').trim().toLowerCase() === oldNormalized
              ? { ...p, subLocation: finalSpotName }
              : p
          );
          return {
            ...c,
            subLocation: nextSubLocation,
            ...(nextPlacements ? { placements: nextPlacements } : {})
          };
        })
      );
      if (selectedSpotFilter.trim().toLowerCase() === oldNormalized) {
        setSelectedSpotFilter(finalSpotName);
      }
    }

    setSpots((prev) => {
      const filtered = prev.filter(
        (s) =>
          !(
            s.propertyId === target.propertyId &&
            s.roomId === target.roomId &&
            (s.spotName.trim().toLowerCase() === oldNormalized ||
              s.spotName.trim().toLowerCase() === newNormalized)
          )
      );
      if (removePhoto || !data.photoDataUrl) return filtered;
      return [...filtered, data as SpotFolderMeta];
    });
    triggerToast(
      isRenaming
        ? `Renamed folder to "${finalSpotName}"`
        : removePhoto
          ? `Removed custom photo for "${finalSpotName}"`
          : photoDataUrl
            ? `Updated photo for "${finalSpotName}"`
            : `Saved folder "${finalSpotName}"`
    );
  };

  // Property Change Handler
  const handlePropertySwitch = (newPropId: string) => {
    setSelectedPropertyId(newPropId);
    if (newPropId !== 'all') {
      const validRooms = rooms.filter((r) => r.properties.includes(newPropId));
      if (activeView === 'room' && activeRoomId !== 'all' && !validRooms.some((r) => r.id === activeRoomId)) {
        setActiveRoomId(validRooms[0]?.id || 'living');
      }
    }
  };

  // Consumable & Asset Mutations (persisted to MongoDB)
  const handleAdjustConsumable = async (id: string, delta: number, roomId?: string) => {
    const previous = consumables;
    setConsumables((prev) =>
      prev.map((item) =>
        item.id !== id ? item : item.placements?.length && roomId
          ? (() => { const placements = item.placements.map((placement) => placement.roomId === roomId ? { ...placement, currentQty: Math.max(0, placement.currentQty + delta) } : placement); return { ...item, placements, currentQty: placements.reduce((sum, placement) => sum + placement.currentQty, 0) }; })()
          : { ...item, currentQty: Math.max(0, item.currentQty + delta) }
      )
    );
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta, placementRoomId: roomId })
      });
      if (!res.ok) throw new Error('Update failed');
      const updated: ConsumableItem = await res.json();
      setConsumables((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch {
      setConsumables(previous);
      triggerToast('Failed to save stock update to database');
    }
  };

  const handleSetConsumableQty = async (id: string, placementIndex: number, nextQtyValue: number) => {
    const target = consumables.find((c) => c.id === id);
    if (!target) return;
    const clampedQty = Math.max(0, Math.round(nextQtyValue));
    const currentPlacements = consumablePlacementRows(target);
    if (!currentPlacements[placementIndex]) return;
    const updatedPlacements = currentPlacements.map((placement, index) =>
      index === placementIndex ? { ...placement, currentQty: clampedQty } : placement
    );
    const updatedTotalQty = updatedPlacements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);
    const previous = consumables;
    setConsumables((prev) =>
      prev.map((item) =>
        item.id !== id
          ? item
          : { ...item, placements: updatedPlacements, currentQty: updatedTotalQty }
      )
    );
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placements: updatedPlacements })
      });
      if (!res.ok) throw new Error('Update failed');
      const updated: ConsumableItem = await res.json();
      setConsumables((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch {
      setConsumables(previous);
      triggerToast('Failed to save stock update to database');
    }
  };

  const handleRestockToPar = async (id: string, roomId?: string) => {
    const target = consumables.find((c) => c.id === id);
    if (!target) return;
    const previous = consumables;
    setConsumables((prev) => prev.map((item) => {
      if (item.id !== id) return item;
      if (roomId && item.placements?.length) {
        const placements = item.placements.map((placement) => placement.roomId === roomId ? { ...placement, currentQty: item.parLevel } : placement);
        return { ...item, placements, currentQty: placements.reduce((sum, placement) => sum + placement.currentQty, 0) };
      }
      return { ...item, currentQty: item.parLevel };
    }));
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restockToPar: true, placementRoomId: roomId })
      });
      if (!res.ok) throw new Error('Restock failed');
      const updated: ConsumableItem = await res.json();
      setConsumables((prev) => prev.map((item) => (item.id === id ? updated : item)));
      triggerToast(`Restocked "${target.name}" to Par (${target.parLevel} ${target.unit})`);
    } catch {
      setConsumables(previous);
      triggerToast('Failed to restock item in database');
    }
  };

  const getAvailableSpotsForRoom = (roomId: string, propertyId = selectedPropertyId): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    const add = (raw?: string) => {
      const value = (raw || '').trim();
      if (!value) return;
      const key = value.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(value);
    };

    const matchesProp = (propId: string) => propertyId === 'all' || propId === propertyId;
    assets.forEach((a) => {
      if (!matchesProp(a.propertyId)) return;
      assetPlacementRows(a).forEach((p) => {
        if (p.roomId === roomId) add(p.subLocation);
      });
    });
    consumables.forEach((c) => {
      if (!matchesProp(c.propertyId)) return;
      consumablePlacementRows(c).forEach((p) => {
        if (p.roomId === roomId) add(p.subLocation);
      });
    });
    spots.forEach((s) => {
      if (matchesProp(s.propertyId) && s.roomId === roomId) add(s.spotName);
    });
    (ROOM_SPOT_SUGGESTIONS[roomId] || ROOM_SPOT_SUGGESTIONS.default).forEach(add);
    return result;
  };

  const handleMoveConsumable = async (item: ConsumableItem, subLocation: string, explicitRoomId?: string) => {
    const previous = consumables;
    const cleanSpot = subLocation.trim();
    const roomId = explicitRoomId || item.activePlacementRoomId || item.roomId;
    const placements = consumablePlacementRows(item).map((placement) =>
      placement.roomId === roomId ? { ...placement, subLocation: cleanSpot } : placement
    );
    setConsumables((prev) =>
      prev.map((current) =>
        current.id === item.id
          ? { ...current, placements, subLocation: placements[0]?.subLocation ?? cleanSpot }
          : current
      )
    );
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subLocation: cleanSpot, placements, placementRoomId: roomId })
      });
      if (!res.ok) throw new Error('Location update failed');
      const updated: ConsumableItem = await res.json();
      setConsumables((prev) => prev.map((current) => (current.id === item.id ? updated : current)));
      triggerToast(
        cleanSpot
          ? `Moved "${item.name}" to ${cleanSpot}`
          : `Moved "${item.name}" directly to ${getRoomName(roomId)}`
      );
    } catch {
      setConsumables(previous);
      triggerToast('Failed to update item location');
    }
  };

  const handleMoveAsset = async (item: AssetItem, subLocation: string, explicitRoomId?: string) => {
    const previous = assets;
    const cleanSpot = subLocation.trim();
    const roomId = explicitRoomId || item.activePlacementRoomId || item.roomId;
    const placements = assetPlacementRows(item).map((placement) =>
      placement.roomId === roomId ? { ...placement, subLocation: cleanSpot } : placement
    );
    const firstPlacement = placements[0];
    setAssets((prev) =>
      prev.map((current) =>
        current.id === item.id
          ? {
            ...current,
            placements,
            roomId: firstPlacement?.roomId || current.roomId,
            subLocation: firstPlacement?.subLocation ?? cleanSpot,
            condition: firstPlacement?.condition || current.condition
          }
          : current
      )
    );
    try {
      const res = await fetch(`/api/assets/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placements,
          subLocation: firstPlacement?.subLocation ?? cleanSpot
        })
      });
      if (!res.ok) throw new Error('Location update failed');
      const saved: AssetItem = await res.json();
      setAssets((prev) => prev.map((current) => (current.id === item.id ? saved : current)));
      triggerToast(
        cleanSpot
          ? `Moved "${item.name}" to ${cleanSpot}`
          : `Moved "${item.name}" directly to ${getRoomName(roomId)}`
      );
    } catch {
      setAssets(previous);
      triggerToast('Failed to update item location');
    }
  };

  const handleDropItemOnSpot = (e: React.DragEvent, targetSpot: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);
    let payload = draggingItem;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/x-stockstay-item');
        if (raw) payload = JSON.parse(raw);
      } catch {
        payload = null;
      }
    }
    setDraggingItem(null);
    if (!payload) return;
    const cleanTarget = targetSpot.trim();
    if (payload.sourceSpot.trim().toLowerCase() === cleanTarget.toLowerCase()) return;

    if (payload.itemType === 'consumable') {
      const item = consumables.find((c) => c.id === payload!.itemId);
      if (item) void handleMoveConsumable(item, cleanTarget, payload.sourceRoomId);
    } else {
      const item = assets.find((a) => a.id === payload!.itemId);
      if (item) void handleMoveAsset(item, cleanTarget, payload.sourceRoomId);
    }
  };

  const handleUpdateConsumable = async (updatedItem: ConsumableItem) => {
    const previous = consumables;
    setConsumables((current) => current.map((item) => item.id === updatedItem.id ? updatedItem : item));
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(updatedItem.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem)
      });
      if (!res.ok) throw new Error('Consumable update failed');
      const saved: ConsumableItem = await res.json();
      setConsumables((current) => current.map((item) => item.id === saved.id ? saved : item));
      setSelectedConsumable(null);
      triggerToast(`Updated "${saved.name}"`);
    } catch {
      setConsumables(previous);
      triggerToast('Failed to save consumable changes to database');
    }
  };

  const handleDeleteAsset = async (asset: AssetItem) => {
    if (!window.confirm(`Remove ${asset.name} from inventory?`)) return;
    try {
      const res = await fetch(`/api/assets/${encodeURIComponent(asset.id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setAssets((prev) => prev.filter((item) => item.id !== asset.id));
      triggerToast(`Removed "${asset.name}"`);
    } catch { triggerToast('Failed to remove fixed asset'); }
  };

  const handleDeleteConsumable = async (item: ConsumableItem) => {
    if (!window.confirm(`Remove ${item.name} from inventory?`)) return;
    try {
      const res = await fetch(`/api/consumables/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setConsumables((prev) => prev.filter((current) => current.id !== item.id));
      triggerToast(`Removed "${item.name}"`);
    } catch { triggerToast('Failed to remove consumable'); }
  };

  const showItemHistory = (item: Pick<AssetItem, 'id' | 'name' | 'subLocation'> | Pick<ConsumableItem, 'id' | 'name' | 'subLocation'>) => {
    setAuditDrawerItem(item);
  };

  const handleUpdateAsset = async (updatedAsset: AssetItem) => {
    const previous = assets;
    const firstPlacement = updatedAsset.placements?.[0];
    const normalizedAsset = firstPlacement ? { ...updatedAsset, roomId: firstPlacement.roomId, subLocation: firstPlacement.subLocation, condition: firstPlacement.condition } : updatedAsset;
    setAssets((prev) => prev.map((a) => (a.id === updatedAsset.id ? normalizedAsset : a)));
    setSelectedAsset(null);
    try {
      const res = await fetch(`/api/assets/${encodeURIComponent(updatedAsset.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updatedAsset.name,
          brandModel: updatedAsset.brandModel,
          purchaseDate: updatedAsset.purchaseDate,
          purchaseCost: updatedAsset.purchaseCost,
          warrantyExpiry: updatedAsset.warrantyExpiry,
          serialId: updatedAsset.serialId,
          condition: normalizedAsset.condition,
          roomId: normalizedAsset.roomId,
          subLocation: normalizedAsset.subLocation,
          placements: updatedAsset.placements,
          notes: updatedAsset.notes,
          repairEstimate: updatedAsset.repairEstimate,
          photoDataUrl: updatedAsset.photoDataUrl,
          removePhoto: updatedAsset.removePhoto
        })
      });
      if (!res.ok) throw new Error('Asset update failed');
      const saved: AssetItem = await res.json();
      setAssets((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
      triggerToast(
        saved.subLocation
          ? `Updated "${saved.name}" (${saved.condition} • ${saved.subLocation})`
          : `Updated "${saved.name}" (${saved.condition})`
      );
    } catch {
      setAssets(previous);
      triggerToast('Failed to save asset changes to database');
    }
  };

  const handleAddNewItem = async (type: 'consumable' | 'asset', payload: AddItemPayload) => {
    const cleanSubLocation = (payload.subLocation || '').trim();
    try {
      if (type === 'consumable') {
        const res = await fetch('/api/consumables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, subLocation: cleanSubLocation })
        });
        if (!res.ok) throw new Error('Failed to create consumable');
        const newCon: ConsumableItem = await res.json();
        setConsumables((prev) => [newCon, ...prev]);
        triggerToast(
          cleanSubLocation
            ? `Added "${newCon.name}" to ${cleanSubLocation}`
            : `Added "${newCon.name}" to ${getRoomName(newCon.roomId)}`
        );
      } else {
        const res = await fetch('/api/assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, subLocation: cleanSubLocation })
        });
        if (!res.ok) throw new Error('Failed to create asset');
        const newAst: AssetItem = await res.json();
        setAssets((prev) => [newAst, ...prev]);
        triggerToast(
          cleanSubLocation
            ? `Registered "${newAst.name}" under ${cleanSubLocation}`
            : `Registered "${newAst.name}" in ${getRoomName(newAst.roomId)}`
        );
      }
      setAddModalConfig(null);
    } catch {
      triggerToast('Failed to save new item to database');
    }
  };

  const handleAddNewRoom = async (roomName: string, iconKey: string, propScope: string) => {
    const slug = `${roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const roomProperties = propScope === 'all' ? properties.map((p) => p.id) : [propScope];
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: slug,
          name: roomName.trim(),
          icon: iconKey,
          properties: roomProperties
        })
      });
      if (!res.ok) throw new Error('Failed to create room');
      const newRoom: RoomDef = await res.json();
      setRooms((prev) => [...prev, newRoom]);
      setShowAddRoomModal(false);
      handleSelectRoomSubsection(newRoom.id, 'all');
      triggerToast(`Created new room "${newRoom.name}"`);
    } catch {
      triggerToast('Failed to save new room to database');
    }
  };

  const handleAddRoomFromSettings = async (roomName: string, roomProperties: string[]) => {
    const id = `${roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name: roomName, icon: 'door', properties: roomProperties })
    });
    if (!res.ok) {
      const result = await res.json().catch(() => ({}));
      throw new Error(result.error || 'Failed to create room');
    }
    const newRoom: RoomDef = await res.json();
    setRooms((prev) => [...prev, newRoom]);
    triggerToast(`Created new room "${newRoom.name}"`);
  };

  const handleAddProperty = async (payload: {
    name: string; shortName: string; location: string; status: string;
    nextCheckIn: string; lastGuest: string; assignStandardRooms: boolean;
  }) => {
    const res = await fetch('/api/properties', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to add property');
    const data: { property: Property; rooms?: RoomDef[] } = await res.json();
    setProperties((prev) => [...prev, data.property]);
    if (data.rooms) setRooms(data.rooms);
    setSelectedPropertyId(data.property.id);
    setTurnoverPropertyId(data.property.id);
    triggerToast(`Added property "${data.property.name}"`);
  };

  const handleUpdateProperty = async (id: string, updates: Partial<Property>) => {
    const res = await fetch(`/api/properties/${encodeURIComponent(id)}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update property');
    const saved: Property = await res.json();
    setProperties((prev) => prev.map((property) => property.id === id ? saved : property));
    triggerToast(`Updated property "${saved.name}"`);
  };

  const handleDeleteProperty = async (id: string) => {
    const res = await fetch(`/api/properties/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete property');
    setProperties((prev) => prev.filter((property) => property.id !== id));
    setAssets((prev) => prev.filter((asset) => asset.propertyId !== id));
    setConsumables((prev) => prev.filter((item) => item.propertyId !== id));
    setRooms((prev) => prev.map((room) => ({ ...room, properties: room.properties.filter((propertyId) => propertyId !== id) })));
    if (selectedPropertyId === id) setSelectedPropertyId('all');
    if (turnoverPropertyId === id) setTurnoverPropertyId(properties.find((property) => property.id !== id)?.id ?? '');
    triggerToast('Property and its inventory were deleted');
  };

  const handleUpdateRoom = async (id: string, updates: Partial<RoomDef>) => {
    const res = await fetch(`/api/rooms/${encodeURIComponent(id)}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update room');
    const saved: RoomDef = await res.json();
    setRooms((prev) => prev.map((room) => room.id === id ? saved : room));
    triggerToast(`Updated room "${saved.name}"`);
  };

  const handleDeleteRoom = async (id: string) => {
    const res = await fetch(`/api/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete room');
    setRooms((prev) => prev.filter((room) => room.id !== id));
    triggerToast('Room deleted');
  };

  const handleUpdateSettings = async (updates: Partial<AppSettings>) => {
    const res = await fetch('/api/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to save settings');
    setSettings(await res.json());
    triggerToast('Settings saved');
  };

  const handleResetDatabase = async () => {
    const res = await fetch('/api/seed', { method: 'POST' });
    if (!res.ok) throw new Error('Failed to restore starter dataset');
    const data: InventoryData = await res.json();
    setProperties(data.properties); setRooms(data.rooms); setAssets(data.assets);
    setConsumables(data.consumables); setSpots(data.spots ?? []); setSettings(data.settings);
    setSelectedPropertyId(data.properties[0]?.id ?? 'all');
    setTurnoverPropertyId(data.properties[0]?.id ?? '');
    setActiveRoomId(data.rooms[0]?.id ?? '');
    triggerToast('Starter dataset restored');
  };

  const handleCopyReorderList = () => {
    const propName =
      selectedPropertyId === 'all'
        ? 'All Airbnb Properties'
        : properties.find((p) => p.id === selectedPropertyId)?.name;

    const lines = [
      `🛒 *QUICK COMMERCE RESTOCK ORDER* — ${propName}`,
      `Date: ${new Date().toLocaleDateString('en-IN')}`,
      `----------------------------------------`,
      ...reorderItems.map((item, idx) => {
        const roomName = rooms.find((r) => r.id === item.roomId)?.name || 'Room';
        return `${idx + 1}. ${item.name} [${roomName} • ${item.subLocation}]\n   Need: *${item.qtyNeeded} ${item.unit}* (In stock: ${item.currentQty}/${item.parLevel}) • Est: ${formatINR(item.estimatedTotal)}`;
      }),
      `----------------------------------------`,
      `*Estimated Total:* ${formatINR(reorderGrandTotal)}`
    ];

    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedReorderList(true);
    triggerToast('Shopping list copied for WhatsApp / Blinkit!');
    setTimeout(() => setCopiedReorderList(false), 2500);
  };

  // Start Turnover Mode
  const startTurnoverMode = (propId: string) => {
    const targetProp = propId && propId !== 'all' ? propId : properties[0]?.id || 'prop-1';
    setTurnoverPropertyId(targetProp);
    setTurnoverStep(0);
    setInspectionAssetChecks({});
    setInspectionConsumableUsage({});
    setTurnoverCompleted(false);
    setActiveView('turnover');
    setMobileNavOpen(false);
  };

  const handleCompleteTurnover = async () => {
    try {
      const res = await fetch('/api/turnover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: turnoverPropertyId,
          assetChecks: inspectionAssetChecks,
          consumableUsage: inspectionConsumableUsage
        })
      });
      if (!res.ok) throw new Error('Turnover sync failed');
      const data: { consumables: ConsumableItem[]; assets: AssetItem[] } = await res.json();
      setConsumables(data.consumables);
      setAssets(data.assets);
      setTurnoverCompleted(true);
      triggerToast('Turnover inspection synced to MongoDB! Inventory & alerts updated.');
    } catch {
      triggerToast('Failed to sync turnover inspection to database');
    }
  };

  const getRoomName = (roomId: string) => rooms.find((r) => r.id === roomId)?.name || 'Room';
  const getPropertyBadgeName = (propId: string) =>
    properties.find((p) => p.id === propId)?.shortName || 'Property';

  // Active Room Data (when activeView === 'room')
  const currentRoomObj = rooms.find((r) => r.id === activeRoomId) || visibleRooms[0];
  const currentRoomStats = roomStatsMap[currentRoomObj?.id] || {
    assetsCount: 0,
    consumablesCount: 0,
    totalItems: 0,
    spotsCount: 0,
    totalAssetValue: 0,
    healthScore: 100
  };

  // Base items in the active room (respecting subsection & search, before spot chip filter)
  const roomBaseAssets = useMemo(() => {
    if (!currentRoomObj) return [];
    if (activeSubSection === 'consumables') return [];
    const q = searchQuery.trim().toLowerCase();
    if (activeRoomId === 'all') {
      return propertyAssets.filter((a) => {
        if (!q) return true;
        const placements = assetPlacementRows(a);
        return (
          a.name.toLowerCase().includes(q) ||
          a.brandModel.toLowerCase().includes(q) ||
          a.serialId.toLowerCase().includes(q) ||
          (a.subLocation || '').toLowerCase().includes(q) ||
          placements.some((p) => (p.subLocation || '').toLowerCase().includes(q) || getRoomName(p.roomId).toLowerCase().includes(q))
        );
      });
    }
    return assetsForRoom(propertyAssets, currentRoomObj.id).filter((a) => {
      const matchesSearch =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.brandModel.toLowerCase().includes(q) ||
        a.serialId.toLowerCase().includes(q) ||
        (a.subLocation || '').toLowerCase().includes(q);
      return matchesSearch;
    });
  }, [propertyAssets, currentRoomObj, activeRoomId, activeSubSection, searchQuery, rooms]);

  const roomBaseConsumables = useMemo(() => {
    if (!currentRoomObj) return [];
    if (activeSubSection === 'assets') return [];
    const q = searchQuery.trim().toLowerCase();
    if (activeRoomId === 'all') {
      return propertyConsumables.filter((c) => {
        if (!q) return true;
        const placements = consumablePlacementRows(c);
        return (
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          (c.subLocation || '').toLowerCase().includes(q) ||
          placements.some((p) => (p.subLocation || '').toLowerCase().includes(q) || getRoomName(p.roomId).toLowerCase().includes(q))
        );
      });
    }
    return consumablesForRoom(propertyConsumables, currentRoomObj.id).filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.subLocation || '').toLowerCase().includes(q);
      return matchesSearch;
    });
  }, [propertyConsumables, currentRoomObj, activeRoomId, activeSubSection, searchQuery, rooms]);

  // Unique Spot / Furniture Zones in the active room (for filter chips in flat views)
  const roomSpotChips = useMemo(() => {
    const counts: Record<string, number> = {};
    roomBaseAssets.forEach((a) => {
      if (activeRoomId === 'all') {
        const uniqueSpots = new Set(assetPlacementRows(a).map((p) => (p.subLocation || '').trim()).filter(Boolean));
        uniqueSpots.forEach((spot) => { counts[spot] = (counts[spot] || 0) + 1; });
      } else {
        const spot = (a.subLocation || '').trim();
        if (spot) counts[spot] = (counts[spot] || 0) + 1;
      }
    });
    roomBaseConsumables.forEach((c) => {
      if (activeRoomId === 'all') {
        const uniqueSpots = new Set(consumablePlacementRows(c).map((p) => (p.subLocation || '').trim()).filter(Boolean));
        uniqueSpots.forEach((spot) => { counts[spot] = (counts[spot] || 0) + 1; });
      } else {
        const spot = (c.subLocation || '').trim();
        if (spot) counts[spot] = (counts[spot] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [roomBaseAssets, roomBaseConsumables, activeRoomId]);

  // Room counts for "All Fixed Assets" / "All Consumables & Amenities" view
  const allViewRoomCounts = useMemo(() => {
    if (activeRoomId !== 'all') return [];
    return visibleRooms.map((room) => {
      const assetsCount = roomBaseAssets.filter((a) =>
        assetPlacementRows(a).some((p) => p.roomId === room.id)
      ).length;
      const consumablesCount = roomBaseConsumables.filter((c) =>
        consumablePlacementRows(c).some((p) => p.roomId === room.id)
      ).length;
      return {
        room,
        count: assetsCount + consumablesCount,
      };
    });
  }, [activeRoomId, visibleRooms, roomBaseAssets, roomBaseConsumables]);

  // Final filtered assets & consumables after applying selectedSpotFilter and selectedAllViewRoomId
  const roomFilteredAssets = useMemo(() => {
    let list = roomBaseAssets;
    if (activeRoomId === 'all' && selectedAllViewRoomId !== 'ALL') {
      list = list.filter((a) =>
        assetPlacementRows(a).some((p) => p.roomId === selectedAllViewRoomId)
      );
    }
    if (selectedSpotFilter === 'ALL') return list;
    return list.filter((a) =>
      activeRoomId === 'all'
        ? assetPlacementRows(a).some((p) => (p.subLocation || '').trim() === selectedSpotFilter)
        : (a.subLocation || '').trim() === selectedSpotFilter
    );
  }, [roomBaseAssets, selectedSpotFilter, activeRoomId, selectedAllViewRoomId]);

  const roomFilteredConsumables = useMemo(() => {
    let list = roomBaseConsumables;
    if (activeRoomId === 'all' && selectedAllViewRoomId !== 'ALL') {
      list = list.filter((c) =>
        consumablePlacementRows(c).some((p) => p.roomId === selectedAllViewRoomId)
      );
    }
    if (selectedSpotFilter === 'ALL') return list;
    return list.filter((c) =>
      activeRoomId === 'all'
        ? consumablePlacementRows(c).some((p) => (p.subLocation || '').trim() === selectedSpotFilter)
        : (c.subLocation || '').trim() === selectedSpotFilter
    );
  }, [roomBaseConsumables, selectedSpotFilter, activeRoomId, selectedAllViewRoomId]);

  // Spot folders (non-empty spot) vs loose items linked directly to the room (empty spot)
  const groupedSpotSections = useMemo(() => {
    const map: Record<string, SpotGroup> = {};
    roomFilteredAssets.forEach((a) => {
      const spot = (a.subLocation || '').trim();
      if (!spot) return;
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].assets.push(a);
    });
    roomFilteredConsumables.forEach((c) => {
      const spot = (c.subLocation || '').trim();
      if (!spot) return;
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].consumables.push(c);
    });

    return Object.values(map).map((group) => {
      const assetValue = group.assets.reduce((sum, a) => sum + Number(a.purchaseCost || 0) * (a.placementQuantity || 1), 0);
      const lowStockCount = group.consumables.filter(
        (c) => getConsumableStatus(c) !== 'Healthy'
      ).length;
      const issueAssetsCount = group.assets.filter(
        (a) => a.condition === 'Needs Repair' || a.condition === 'Damaged'
      ).length;
      const itemPhotos = Array.from(
        new Set(
          [...group.assets, ...group.consumables]
            .map((item) => item.photoDataUrl)
            .filter((photo): photo is string => Boolean(photo))
        )
      );
      return {
        ...group,
        totalItems: group.assets.length + group.consumables.length,
        assetValue,
        lowStockCount,
        issueAssetsCount,
        itemPhotos
      };
    });
  }, [roomFilteredAssets, roomFilteredConsumables]);

  const roomUnfiledAssets = useMemo(
    () => roomFilteredAssets.filter((a) => !(a.subLocation || '').trim()),
    [roomFilteredAssets]
  );

  const roomUnfiledConsumables = useMemo(
    () => roomFilteredConsumables.filter((c) => !(c.subLocation || '').trim()),
    [roomFilteredConsumables]
  );

  const isRoomFolderMode = activeRoomId !== 'all' && groupBySpot;
  const isSearchingInRoom = searchQuery.trim().length > 0;
  const isShowingFolderContents =
    selectedSpotFilter !== 'ALL' || showAllExpanded || isSearchingInRoom;

  const handleToggleExpandAllSpots = () => {
    if (isShowingFolderContents) {
      setSelectedSpotFilter('ALL');
      setShowAllExpanded(false);
      if (isSearchingInRoom) setSearchQuery('');
    } else {
      setSelectedSpotFilter('ALL');
      setShowAllExpanded(true);
    }
  };

  // ============================================================================
  // REUSABLE CARD RENDERERS FOR ASSETS & CONSUMABLES
  // ============================================================================
  const renderAssetCard = (asset: AssetItem, _showSpotBadge = true) => {
    const activeRoom = asset.activePlacementRoomId || asset.roomId;
    const spotsForRoom = getAvailableSpotsForRoom(activeRoom, asset.propertyId);
    const trimmedSpot = (asset.subLocation || '').trim();
    const locationOptions = trimmedSpot && !spotsForRoom.includes(trimmedSpot)
      ? [trimmedSpot, ...spotsForRoom]
      : spotsForRoom;
    const placements = assetPlacementRows(asset);
    const totalAssetQty = placements.reduce((sum, placement) => sum + Math.max(1, Number(placement.quantity) || 1), 0);
    const isDragging = draggingItem?.itemType === 'asset' && draggingItem.itemId === asset.id && draggingItem.sourceRoomId === activeRoom;
    return (
      <article
        key={`${asset.id}-${activeRoom}`}
        onDragStart={(e) => {
          if ((e.target as HTMLElement | null)?.closest('input, select, button')) {
            e.preventDefault();
            return;
          }
          const payload = {
            itemType: 'asset' as const,
            itemId: asset.id,
            sourceRoomId: activeRoom,
            sourceSpot: trimmedSpot,
            itemName: asset.name
          };
          setDraggingItem(payload);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('application/x-stockstay-item', JSON.stringify(payload));
        }}
        onDragEnd={() => {
          setDraggingItem(null);
          setDragOverTarget(null);
        }}
        onClick={() => setSelectedAsset(asset)}
        className={`bg-white rounded-2xl border p-4 transition-all cursor-pointer shadow-2xs ${isDragging
          ? 'opacity-50 scale-[0.98] border-indigo-400 ring-2 ring-indigo-200'
          : 'border-slate-200 hover:border-slate-300'
          }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {activeRoomId !== 'all' && (
              <span title="Drag to a folder" className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0 -ml-1">
                <GripVertical className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wide font-bold text-indigo-700 bg-indigo-50 border border-indigo-200">Fixed Asset</span>
            {(asset.placementQuantity || 1) > 1 && <span className="text-xs font-semibold text-slate-600">Qty {asset.placementQuantity}</span>}
            <span className="truncate text-xs text-slate-500">{asset.condition}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button type="button" title={`View history for ${asset.name}`} aria-label={`View history for ${asset.name}`}
              onClick={() => showItemHistory(asset)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50">
              <HistoryIcon className="w-4 h-4" />
            </button>
            <button type="button" title={`Remove ${asset.name}`} aria-label={`Remove ${asset.name}`}
              onClick={() => handleDeleteAsset(asset)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        {selectedPropertyId === 'all' && <p className="mt-2 text-[11px] font-medium text-slate-500">{getPropertyBadgeName(asset.propertyId)}</p>}
        <div className="mt-2 flex items-center gap-3">
          {asset.photoDataUrl && <img src={asset.photoDataUrl} alt={asset.name} draggable={false} className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover" />}
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-[13px] leading-snug">{asset.name}</h3>
            <p className="mt-1 text-xs text-slate-500 truncate">{asset.brandModel} · Tag: {asset.serialId} · {formatINR(asset.purchaseCost)}</p>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
          <select aria-label={`Location for ${asset.name}`} value={trimmedSpot}
            onChange={(e) => handleUpdateAsset({ ...asset, placements: assetPlacementRows(asset).map((placement) => placement.roomId === activeRoom ? { ...placement, subLocation: e.target.value } : placement), subLocation: e.target.value })}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700">
            <option value="">No folder (room)</option>
            {locationOptions.map((spot) => <option key={spot} value={spot}>{spot}</option>)}
          </select>
          <select aria-label={`Condition for ${asset.name}`} value={asset.condition}
            onChange={(e) => handleUpdateAsset({ ...asset, placements: assetPlacementRows(asset).map((placement) => placement.roomId === activeRoom ? { ...placement, condition: e.target.value } : placement), condition: e.target.value })}
            className={`min-w-0 w-[8.5rem] rounded-lg border px-2.5 py-2 text-xs font-semibold ${asset.condition === 'Damaged' ? 'border-rose-200 bg-rose-50 text-rose-700' : asset.condition === 'Needs Repair' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {[...new Set(['Excellent', 'Good', 'Needs Repair', 'Damaged', asset.condition])].map((condition) => <option key={condition} value={condition}>{condition}</option>)}
          </select>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          {placements.map((placement, index) => {
            const qty = Math.max(1, Number(placement.quantity) || 1);
            const isCurrentRoom = activeRoomId !== 'all' && placements.length > 1 && placement.roomId === activeRoom;
            return (
              <span
                key={`${placement.roomId}-${index}`}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${isCurrentRoom
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
              >
                <span className="truncate max-w-[10rem]">{getRoomName(placement.roomId)}</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-800 border border-slate-200/70 tabular-nums">
                  {qty}
                </span>
              </span>
            );
          })}
          {placements.length > 1 && (
            <span className="ml-auto text-[11px] font-semibold text-slate-500 tabular-nums">
              Total: {totalAssetQty}
            </span>
          )}
        </div>
      </article>
    );
  };

  const renderConsumableCard = (item: ConsumableItem, _showSpotBadge = true) => {
    const placements = consumablePlacementRows(item);
    const activeRoom = item.activePlacementRoomId || item.roomId;
    const trimmedSpot = (item.subLocation || '').trim();
    const isDragging = draggingItem?.itemType === 'consumable' && draggingItem.itemId === item.id && draggingItem.sourceRoomId === activeRoom;

    return (
      <article
        key={`${item.id}-${item.activePlacementRoomId || 'all'}`}
        onDragStart={(e) => {
          if ((e.target as HTMLElement | null)?.closest('input, select, button')) {
            e.preventDefault();
            return;
          }
          const payload = {
            itemType: 'consumable' as const,
            itemId: item.id,
            sourceRoomId: activeRoom,
            sourceSpot: trimmedSpot,
            itemName: item.name
          };
          setDraggingItem(payload);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('application/x-stockstay-item', JSON.stringify(payload));
        }}
        onDragEnd={() => {
          setDraggingItem(null);
          setDragOverTarget(null);
        }}
        onClick={() => setSelectedConsumable(item)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedConsumable(item); } }}
        className={`bg-white rounded-2xl border p-4 transition-all shadow-2xs cursor-pointer ${isDragging
          ? 'opacity-50 scale-[0.98] border-teal-400 ring-2 ring-teal-200'
          : 'border-slate-200 hover:border-slate-300'
          }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {activeRoomId !== 'all' && (
              <span title="Drag to a folder" className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0 -ml-1">
                <GripVertical className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wide font-bold text-teal-700 bg-teal-50 border border-teal-200">Consumable</span>
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button type="button" title={`View history for ${item.name}`} aria-label={`View history for ${item.name}`}
              onClick={() => showItemHistory(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50">
              <HistoryIcon className="w-4 h-4" />
            </button>
            <button type="button" title={`Remove ${item.name}`} aria-label={`Remove ${item.name}`}
              onClick={() => handleDeleteConsumable(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        {selectedPropertyId === 'all' && <p className="mt-2 text-[11px] font-medium text-slate-500">{getPropertyBadgeName(item.propertyId)}</p>}
        <div className="mt-2 flex items-center gap-3">
          {item.photoDataUrl && <img src={item.photoDataUrl} alt={item.name} draggable={false} className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover" />}
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-[13px] leading-snug">{item.name}</h3>
            <p className="mt-1 text-xs text-slate-500">Par Target: {item.parLevel} {item.unit} · {formatINR(item.unitCost)}/{item.unit}</p>
          </div>
        </div>
        <ConsumableRoomSliders
          itemId={item.id}
          itemName={item.name}
          placements={placements}
          parLevel={item.parLevel}
          unit={item.unit}
          activeRoomId={activeRoomId}
          highlightRoomId={activeRoom}
          getRoomName={getRoomName}
          onCommit={(index, nextQty) => handleSetConsumableQty(item.id, index, nextQty)}
        />
      </article>
    );
  };

  // ============================================================================
  // REUSABLE LEFT NAVIGATION SIDEBAR CONTENT (DESKTOP + MOBILE DRAWER)
  // ============================================================================
  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none">
      {/* Brand Logo */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center text-white shadow-sm shadow-indigo-500/30">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-white block leading-none">
              HostVault
            </span>
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
              Airbnb Inventory OS
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Top Property Switcher inside Left Nav */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-900/60 shrink-0">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
          Active Property
        </label>
        <div className="relative">
          <Building2 className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Property Switcher"
            value={selectedPropertyId}
            onChange={(e) => handlePropertySwitch(e.target.value)}
            className="w-full appearance-none bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl pl-8 pr-8 py-2 text-xs font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 shadow-2xs cursor-pointer truncate"
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortName}
              </option>
            ))}
            <option value="all">All Properties ({properties.length} Units)</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Scrollable Navigation Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* GLOBAL OVERVIEW SECTION */}
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Global Overview
          </div>
          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveView('overview');
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'overview'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Action Center
              </span>
              {kpis.lowOrOutCount + kpis.maintenanceIssuesCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-amber-500/20 text-amber-300 font-semibold">
                  {kpis.lowOrOutCount + kpis.maintenanceIssuesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveView('reorder');
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'reorder'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                Reorder List
              </span>
              {reorderItems.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-500 text-white font-semibold">
                  {reorderItems.length}
                </span>
              )}
            </button>

            <button
              onClick={() => startTurnoverMode(selectedPropertyId)}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'turnover'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                Turnover Check
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </button>

            <button
              type="button"
              onClick={() => { setActiveView('audit'); setMobileNavOpen(false); }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'audit' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
            >
              <span className="flex items-center gap-2.5"><HistoryIcon className="w-4 h-4 shrink-0" />Audit History</span>
            </button>
          </div>
        </div>

        {/* INVENTORY SECTION (ALL ASSETS & ALL CONSUMABLES) */}
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Inventory
          </div>
          <div className="space-y-1">
            {([
              { id: 'assets', label: 'All Fixed Assets', icon: Armchair, subsection: 'assets' },
              { id: 'consumables', label: 'All Consumables & Amenities', icon: Package, subsection: 'consumables' }
            ] as const).map((item) => {
              const Icon = item.icon;
              const isActive = activeView === 'room' && activeRoomId === 'all' && activeSubSection === item.subsection;
              const count = item.id === 'assets'
                ? propertyAssets.length
                : propertyConsumables.length;
              const hasAlert = visibleRooms.some((room) => {
                const stats = roomStatsMap[room.id];
                return item.id === 'assets'
                  ? (stats?.damagedAssetsCount ?? 0) > 0
                  : (stats?.lowConsumablesCount ?? 0) > 0;
              });

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectAllInventory(item.subsection)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0 ml-1">
                    {hasAlert && (
                      <span
                        title={item.id === 'assets' ? 'Damage or Repair Alert' : 'Low Consumable Stock'}
                        className={`w-2 h-2 rounded-full ${item.id === 'assets' ? 'bg-rose-500 ring-2 ring-rose-500/20' : 'bg-amber-400 ring-2 ring-amber-400/20'}`}
                      />
                    )}
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400'
                        }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ROOMS SECTION */}
        <div>
          <div className="px-2.5 pb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Rooms ({visibleRooms.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddRoomModal(true)}
              title="Add New Room"
              className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200 flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Room</span>
            </button>
          </div>

          <div className="space-y-1">
            {visibleRooms.map((room) => {
              const stats = roomStatsMap[room.id] || {
                totalItems: 0,
                assetsCount: 0,
                consumablesCount: 0,
                hasCriticalAlert: false,
                hasWarningAlert: false
              };
              const isRoomActive = activeView === 'room' && activeRoomId === room.id;

              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleSelectRoomSubsection(room.id, 'all')}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isRoomActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <RoomIcon
                      type={room.icon}
                      className={`w-4 h-4 shrink-0 ${isRoomActive ? 'text-white' : 'text-indigo-400'}`}
                    />
                    <span className="truncate">{room.name}</span>
                  </span>

                  {/* Alert Dot + Total Items Count Badge */}
                  <span className="flex items-center gap-1.5 shrink-0 ml-1">
                    {stats.hasCriticalAlert ? (
                      <span
                        title="Damage or Out-of-Stock Alert"
                        className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-rose-500/20"
                      />
                    ) : stats.hasWarningAlert ? (
                      <span
                        title="Low Consumable Stock"
                        className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-amber-400/20"
                      />
                    ) : null}

                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isRoomActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400'
                        }`}
                    >
                      {stats.totalItems}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Add Room Footer Button */}
      <div className="p-3.5 border-t border-slate-800 shrink-0 space-y-2">
        <button
          type="button"
          onClick={() => { setActiveView('settings'); setMobileNavOpen(false); }}
          className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${activeView === 'settings' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'}`}
        >
          <SettingsIcon className="w-3.5 h-3.5" />
          <span>Settings</span>
        </button>
        {/* <button
          onClick={() => setShowAddRoomModal(true)}
          className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5 text-indigo-400" />
          <span>Add Custom Room</span>
        </button> */}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans flex flex-col md:flex-row selection:bg-[#FF385C]/15 selection:text-[#FF385C]">
      {/* =====================================================================
          DESKTOP FIXED LEFT SIDEBAR
      ===================================================================== */}
      <aside className="hidden md:block md:w-72 md:fixed md:inset-y-0 border-r border-slate-800 z-30">
        {renderSidebarContent()}
      </aside>

      {/* =====================================================================
          MOBILE SLIDE-OVER NAVIGATION DRAWER
      ===================================================================== */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* =====================================================================
          MAIN WORKSPACE SHELL
      ===================================================================== */}
      <div className="flex-1 min-w-0 md:pl-72 flex flex-col min-h-screen">
        {/* TOP CONTEXTUAL BAR */}
        <header className={`sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-8 ${activeView === 'room' || activeView === 'reorder' ? 'min-h-[76px] py-3' : 'h-16'} flex items-center justify-between gap-2 sm:gap-3`}>
          {/* Left: Mobile Drawer Trigger + Breadcrumb */}
          <div className="flex flex-1 items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Room Navigation"
              className="md:hidden p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeView === 'room' && currentRoomObj && (
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-slate-900">{activeRoomId === 'all' ? (activeSubSection === 'assets' ? 'All Fixed Assets' : 'All Consumables & Amenities') : currentRoomObj.name}</h1>
                <p className="truncate text-xs sm:text-sm text-slate-500">
                  {selectedPropertyId === 'all' ? 'All Properties' : properties.find((p) => p.id === selectedPropertyId)?.name}
                  {selectedPropertyId !== 'all' && properties.find((p) => p.id === selectedPropertyId)?.location
                    ? ` · ${properties.find((p) => p.id === selectedPropertyId)?.location}`
                    : ''}
                </p>
              </div>
            )}
            {activeView === 'reorder' && (
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-slate-900">Consumables Reorder List</h1>
                <p className="truncate text-xs sm:text-sm text-slate-500">
                  {selectedPropertyId === 'all' ? 'All Properties' : properties.find((p) => p.id === selectedPropertyId)?.name}
                  {selectedPropertyId !== 'all' && properties.find((p) => p.id === selectedPropertyId)?.location
                    ? ` · ${properties.find((p) => p.id === selectedPropertyId)?.location}`
                    : ''}
                </p>
              </div>
            )}
            <div className={`items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 truncate ${activeView === 'room' || activeView === 'reorder' ? 'hidden' : 'flex'}`}>
              <span className="hidden sm:inline text-slate-400">
                {selectedPropertyId === 'all'
                  ? 'All Properties'
                  : properties.find((p) => p.id === selectedPropertyId)?.shortName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-slate-300 shrink-0" />
              {activeView === 'overview' && (
                <span className="font-bold text-slate-900">Action Center</span>
              )}
              {activeView === 'reorder' && (
                <span className="font-bold text-slate-900">Smart Reorder List</span>
              )}
              {activeView === 'turnover' && (
                <span className="font-bold text-slate-900">Turnover Inspection</span>
              )}
              {activeView === 'settings' && (
                <span className="font-bold text-slate-900">Settings</span>
              )}
              {activeView === 'audit' && (
                <span className="font-bold text-slate-900">Audit History</span>
              )}
            </div>
          </div>

          {/* Right: Search + Quick Add */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {(activeView === 'room' || activeView === 'reorder' || activeView === 'overview') && <button type="button" onClick={() => setActiveView('audit')}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <HistoryIcon className="h-4 w-4 text-indigo-600" /> History
            </button>}
            <div className={`relative w-52 lg:w-64 ${activeView === 'room' || activeView === 'reorder' ? 'hidden' : 'hidden sm:block'}`}>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, spot, wardrobe..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#FF385C]/25 focus:border-[#FF385C]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeView !== 'settings' && <button
              onClick={() =>
                setAddModalConfig({
                  type: activeSubSection === 'assets' ? 'asset' : 'consumable',
                  roomId: activeView === 'room' ? activeRoomId : visibleRooms[0]?.id || 'living',
                  subLocation: selectedSpotFilter !== 'ALL' ? selectedSpotFilter : ''
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-600/25 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>}
            <div
              role={ajaxPending > 0 ? 'status' : undefined}
              aria-label={ajaxPending > 0 ? 'Loading data' : undefined}
              aria-hidden={ajaxPending === 0}
              title={ajaxPending > 0 ? 'Loading' : undefined}
              className="flex h-8 w-8 shrink-0 items-center justify-center"
            >
              <LoaderCircle className={`h-4 w-4 text-indigo-600 ${ajaxPending > 0 ? 'animate-spin opacity-100' : 'opacity-0'}`} />
            </div>
          </div>
        </header>

        {/* TOAST FEEDBACK */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* MAIN CONTENT BODY */}
        <main className="flex-1 w-full px-4 sm:px-8 py-4 sm:py-6">
          {activeView === 'audit' && !isLoadingData && (
            <AuditHistoryView properties={properties} rooms={rooms} selectedPropertyId={selectedPropertyId} />
          )}
          {activeView === 'settings' && !isLoadingData && (
            <SettingsView
              properties={properties}
              rooms={rooms}
              assets={assets}
              consumables={consumables}
              settings={settings}
              onAddProperty={handleAddProperty}
              onAddRoom={handleAddRoomFromSettings}
              onUpdateProperty={handleUpdateProperty}
              onDeleteProperty={handleDeleteProperty}
              onCopyInventory={async (sourceId, options) => {
                const res = await fetch(`/api/properties/${encodeURIComponent(sourceId)}/copy-inventory`, {
                  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options)
                });
                const result = await res.json();
                if (!res.ok) throw new Error(result.error || 'Inventory copy failed');
                setAssets((current) => [...result.assets, ...current]);
                setConsumables((current) => [...result.consumables, ...current.filter((item) => !result.consumables.some((saved: ConsumableItem) => saved.id === item.id))]);
                return result.summary;
              }}
              onUpdateRoom={handleUpdateRoom}
              onDeleteRoom={handleDeleteRoom}
              onUpdateSettings={handleUpdateSettings}
              onResetDatabase={handleResetDatabase}
            />
          )}
          {/* =================================================================
              VIEW A: ROOM & SPOT/FURNITURE WORKSPACE
          ================================================================= */}
          {isLoadingData && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Loading inventory from MongoDB...
            </div>
          )}
          {!isLoadingData && activeView === 'room' && currentRoomObj && (() => {
            const showExplorerBarFirst = isRoomFolderMode && selectedSpotFilter !== 'ALL';
            const roomHeaderCard = (
              <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-2xs">
                {/* Row 1: Synchronized Subsection Tabs + "Group by: Spot / Furniture" Toggle */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {[
                      {
                        id: 'all',
                        label: 'All Items'
                      },
                      {
                        id: 'assets',
                        label: 'Fixed Assets'
                      },
                      {
                        id: 'consumables',
                        label: 'Consumables & Amenities'
                      }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveSubSection(tab.id)}
                        className={`px-3.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${activeSubSection === tab.id
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <label className="relative block flex-1 sm:flex-none sm:w-64">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search item or wardrobe..."
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none" />
                    </label>
                    {/* Expand / Collapse All Spot Folders button */}
                    {isRoomFolderMode && (groupedSpotSections.length > 0 || roomUnfiledAssets.length + roomUnfiledConsumables.length > 0 || isShowingFolderContents) && (
                      <button
                        type="button"
                        onClick={handleToggleExpandAllSpots}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium border transition-all cursor-pointer shrink-0 ${isShowingFolderContents
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100/80'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                      >
                        {isShowingFolderContents ? (
                          <Folder className="w-3.5 h-3.5" />
                        ) : (
                          <FolderOpen className="w-3.5 h-3.5" />
                        )}
                        <span>{isShowingFolderContents ? 'Collapse Folders' : 'Expand Folders'}</span>
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
            return (
            <div className="space-y-4">
              {!showExplorerBarFirst && roomHeaderCard}
              {/* Row 2: Room Count Cards (only in "All Fixed Assets" / "All Consumables & Amenities" view) */}
              {activeRoomId === 'all' && allViewRoomCounts.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedAllViewRoomId('ALL')}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${selectedAllViewRoomId === 'ALL'
                      ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                  >
                    <span className="truncate text-xs font-semibold">All Rooms</span>
                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${selectedAllViewRoomId === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                      }`}>
                      {roomBaseAssets.length + roomBaseConsumables.length}
                    </span>
                  </button>
                  {allViewRoomCounts.map(({ room, count }) => {
                    const isSelected = selectedAllViewRoomId === room.id;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedAllViewRoomId(isSelected ? 'ALL' : room.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                      >
                        <span className="truncate text-xs font-semibold">{room.name}</span>
                        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                          }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Row 3: Spot / Furniture Filter Chips Bar (only in flat "All Inventory" views) */}
              {!isRoomFolderMode && roomSpotChips.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  <span className="text-[13px] font-medium text-slate-500 flex items-center gap-1.5 shrink-0 mr-1">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                    Spots:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpotFilter('ALL')}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer border ${selectedSpotFilter === 'ALL'
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    All Spots ({roomBaseAssets.length + roomBaseConsumables.length})
                  </button>
                  {roomSpotChips.map((chip) => (
                    <button
                      key={chip.name}
                      type="button"
                      onClick={() => setSelectedSpotFilter(chip.name)}
                      className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer border ${selectedSpotFilter === chip.name
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <span>{chip.name}</span>
                      <span className="text-xs opacity-75">({chip.count})</span>
                    </button>
                  ))}
                </div>
              )}

              {/* =============================================================
                  MODE 1: FILE-SYSTEM FOLDER NAVIGATION (ROOM ROOT -> FOLDER)
              ============================================================= */}
              {isRoomFolderMode ? (
                (() => {
                  const totalRoomItems = roomFilteredAssets.length + roomFilteredConsumables.length;
                  const activeSpotGroup =
                    selectedSpotFilter !== 'ALL'
                      ? groupedSpotSections.find((g) => g.spotName === selectedSpotFilter) ?? {
                        spotName: selectedSpotFilter,
                        assets: [],
                        consumables: [],
                        totalItems: 0,
                        assetValue: 0,
                        lowStockCount: 0,
                        issueAssetsCount: 0,
                        itemPhotos: [] as string[]
                      }
                      : null;

                  const openEditFolderModal = (group: (typeof groupedSpotSections)[number]) => {
                    const spotMeta = getSpotMeta(selectedPropertyId, currentRoomObj.id, group.spotName);
                    setEditingSpotFolder({
                      propertyId: spotMeta?.propertyId ?? selectedPropertyId,
                      roomId: currentRoomObj.id,
                      spotName: group.spotName,
                      currentPhoto: spotMeta?.photoDataUrl,
                      itemPhotos: group.itemPhotos
                    });
                  };

                  const openAddToSpotModal = (spotName: string) => {
                    setAddModalConfig({
                      type: activeSubSection === 'assets' ? 'asset' : 'consumable',
                      roomId: currentRoomObj.id,
                      subLocation: spotName
                    });
                  };

                  // Level 2A: Inside a single Spot Folder (Finder / Explorer view)
                  if (activeSpotGroup) {
                    const spotMeta = getSpotMeta(selectedPropertyId, currentRoomObj.id, activeSpotGroup.spotName);
                    return (
                      <div className="space-y-4">
                        {/* Explorer Navigation Bar: Back + Breadcrumbs + Folder Actions */}
                        <div className="bg-white rounded-xl border border-slate-200 px-3 py-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={handleBackToFolders}
                              onDragOver={(e) => {
                                if (!draggingItem || !draggingItem.sourceSpot) return;
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                setDragOverTarget('__ROOT__');
                              }}
                              onDragLeave={() => setDragOverTarget((cur) => (cur === '__ROOT__' ? null : cur))}
                              onDrop={(e) => handleDropItemOnSpot(e, '')}
                              aria-label="Back to room folders"
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer shrink-0 ${dragOverTarget === '__ROOT__'
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-300'
                                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                                }`}
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>{dragOverTarget === '__ROOT__' ? 'Move to room' : 'Back'}</span>
                            </button>

                            <span className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" />

                            <nav aria-label="Folder breadcrumbs" className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
                              <button
                                type="button"
                                onClick={handleBackToFolders}
                                onDragOver={(e) => {
                                  if (!draggingItem || !draggingItem.sourceSpot) return;
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                  setDragOverTarget('__ROOT__');
                                }}
                                onDragLeave={() => setDragOverTarget((cur) => (cur === '__ROOT__' ? null : cur))}
                                onDrop={(e) => handleDropItemOnSpot(e, '')}
                                className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${dragOverTarget === '__ROOT__'
                                  ? 'bg-indigo-100 text-indigo-800 ring-2 ring-indigo-400'
                                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                              >
                                <RoomIcon type={currentRoomObj.icon} className="w-3.5 h-3.5 text-slate-400" />
                                <span>{currentRoomObj.name}</span>
                              </button>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                              <div className="inline-flex items-center gap-2 min-w-0 pr-1">
                                <div
                                  className="w-6 h-6 rounded-md border border-slate-200 overflow-hidden shrink-0 bg-slate-100"
                                  style={{ width: 24, height: 24 }}
                                >
                                  <SpotFolderThumbnail
                                    customPhoto={spotMeta?.photoDataUrl}
                                    itemPhotos={activeSpotGroup.itemPhotos}
                                    spotName={activeSpotGroup.spotName}
                                    size="compact"
                                  />
                                </div>
                                <span className="font-bold text-slate-900 text-xs sm:text-[13px] truncate">
                                  {activeSpotGroup.spotName}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 whitespace-nowrap shrink-0">
                                  {activeSpotGroup.totalItems} {activeSpotGroup.totalItems === 1 ? 'item' : 'items'}
                                </span>
                                {activeSpotGroup.issueAssetsCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 whitespace-nowrap shrink-0">
                                    {activeSpotGroup.issueAssetsCount} Needs Repair
                                  </span>
                                )}
                                {activeSpotGroup.lowStockCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 whitespace-nowrap shrink-0">
                                    {activeSpotGroup.lowStockCount} Low Stock
                                  </span>
                                )}
                              </div>
                            </nav>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditFolderModal(activeSpotGroup)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-slate-500" />
                              <span>Edit Folder</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openAddToSpotModal(activeSpotGroup.spotName)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Add to {activeSpotGroup.spotName}</span>
                              <span className="sm:hidden">Add</span>
                            </button>
                          </div>
                        </div>

                        {roomHeaderCard}

                        {/* Folder Contents directly on the open canvas */}
                        {activeSpotGroup.totalItems === 0 ? (
                          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                            <Folder className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-slate-700">
                              {isSearchingInRoom
                                ? `No items in ${activeSpotGroup.spotName} match "${searchQuery}"`
                                : `This folder is empty`}
                            </p>
                            {!isSearchingInRoom && (
                              <button
                                type="button"
                                onClick={() => openAddToSpotModal(activeSpotGroup.spotName)}
                                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add item to {activeSpotGroup.spotName}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                            {activeSpotGroup.assets.map((asset) => renderAssetCard(asset, false))}
                            {activeSpotGroup.consumables.map((con) => renderConsumableCard(con, false))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Level 2B: All folders expanded (or search results at room root)
                  if (showAllExpanded || isSearchingInRoom) {
                    return (
                      <div className="space-y-5">
                        {/* Explorer Navigation Bar */}
                        <div className="bg-white rounded-xl border border-slate-200 px-3 py-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={handleBackToFolders}
                              aria-label="Back to room folders"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Back</span>
                            </button>

                            <span className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" />

                            <nav aria-label="Folder breadcrumbs" className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
                              <button
                                type="button"
                                onClick={handleBackToFolders}
                                className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs sm:text-[13px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <RoomIcon type={currentRoomObj.icon} className="w-3.5 h-3.5 text-slate-400" />
                                <span>{currentRoomObj.name}</span>
                              </button>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                              <span className="font-bold text-slate-900 text-xs sm:text-[13px] whitespace-nowrap">
                                {isSearchingInRoom ? `Search: "${searchQuery}"` : 'All Items'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 whitespace-nowrap shrink-0">
                                {totalRoomItems} {totalRoomItems === 1 ? 'item' : 'items'}
                              </span>
                            </nav>
                          </div>

                          {isSearchingInRoom && (
                            <button
                              type="button"
                              onClick={() => setSearchQuery('')}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 self-end sm:self-center cursor-pointer"
                            >
                              Clear search
                            </button>
                          )}
                        </div>

                        {groupedSpotSections.length === 0 && roomUnfiledAssets.length + roomUnfiledConsumables.length === 0 ? (
                          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                            <p className="text-sm font-semibold text-slate-700">
                              No matching items found in {currentRoomObj.name}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {groupedSpotSections.map((group) => {
                              const spotMeta = getSpotMeta(selectedPropertyId, currentRoomObj.id, group.spotName);
                              const isDropTarget = dragOverTarget === `spot::${group.spotName}`;
                              return (
                                <section
                                  key={group.spotName}
                                  className={`space-y-3 rounded-2xl transition-all ${isDropTarget ? 'ring-2 ring-indigo-400 bg-indigo-50/40 p-2 -m-2' : ''
                                    }`}
                                  onDragOver={(e) => {
                                    if (!draggingItem || draggingItem.sourceSpot.toLowerCase() === group.spotName.toLowerCase()) return;
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = 'move';
                                    setDragOverTarget(`spot::${group.spotName}`);
                                  }}
                                  onDragLeave={(e) => {
                                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                                      setDragOverTarget((cur) => (cur === `spot::${group.spotName}` ? null : cur));
                                    }
                                  }}
                                  onDrop={(e) => handleDropItemOnSpot(e, group.spotName)}
                                >
                                  {/* Lightweight folder section header (no heavy box around items) */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenSpotFolder(group.spotName)}
                                      className="inline-flex items-center gap-2.5 min-w-0 group cursor-pointer"
                                    >
                                      <div
                                        className="w-7 h-7 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-white"
                                        style={{ width: 28, height: 28 }}
                                      >
                                        <SpotFolderThumbnail
                                          customPhoto={spotMeta?.photoDataUrl}
                                          itemPhotos={group.itemPhotos}
                                          spotName={group.spotName}
                                          size="compact"
                                        />
                                      </div>
                                      <FolderOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                                      <h2 className="font-bold text-slate-900 text-sm group-hover:text-indigo-700 transition-colors truncate">
                                        {group.spotName}
                                      </h2>
                                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 shrink-0">
                                        {group.totalItems} {group.totalItems === 1 ? 'item' : 'items'}
                                      </span>
                                      {isDropTarget && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white shrink-0">
                                          Drop to move here
                                        </span>
                                      )}
                                      {group.issueAssetsCount > 0 && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 shrink-0">
                                          {group.issueAssetsCount} Needs Repair
                                        </span>
                                      )}
                                      {group.lowStockCount > 0 && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 shrink-0">
                                          {group.lowStockCount} Low Stock
                                        </span>
                                      )}
                                    </button>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => openEditFolderModal(group)}
                                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Pencil className="w-3 h-3" />
                                        <span>Edit Folder</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openAddToSpotModal(group.spotName)}
                                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>Add</span>
                                      </button>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                                    {group.assets.map((asset) => renderAssetCard(asset, false))}
                                    {group.consumables.map((con) => renderConsumableCard(con, false))}
                                  </div>
                                </section>
                              );
                            })}

                            {(roomUnfiledAssets.length + roomUnfiledConsumables.length > 0 || (draggingItem && draggingItem.sourceSpot)) && (
                              <section
                                className={`space-y-3 rounded-2xl transition-all ${dragOverTarget === '__ROOT__'
                                  ? 'ring-2 ring-indigo-400 bg-indigo-50/40 p-2 -m-2'
                                  : ''
                                  }`}
                                onDragOver={(e) => {
                                  if (!draggingItem || !draggingItem.sourceSpot) return;
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                  setDragOverTarget('__ROOT__');
                                }}
                                onDragLeave={(e) => {
                                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                                    setDragOverTarget((cur) => (cur === '__ROOT__' ? null : cur));
                                  }
                                }}
                                onDrop={(e) => handleDropItemOnSpot(e, '')}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                                  <div className="inline-flex items-center gap-2">
                                    <RoomIcon type={currentRoomObj.icon} className="w-4 h-4 text-slate-500" />
                                    <h2 className="font-bold text-slate-900 text-sm">
                                      Directly in {currentRoomObj.name}
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                                      {roomUnfiledAssets.length + roomUnfiledConsumables.length}
                                    </span>
                                    {dragOverTarget === '__ROOT__' && (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                                        Drop to unlink from folder
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openAddToSpotModal('')}
                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Add</span>
                                  </button>
                                </div>
                                {roomUnfiledAssets.length + roomUnfiledConsumables.length === 0 ? (
                                  <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-4 text-center text-xs text-slate-500">
                                    Drop an item here to keep it directly in {currentRoomObj.name} without a folder.
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                                    {roomUnfiledAssets.map((asset) => renderAssetCard(asset, false))}
                                    {roomUnfiledConsumables.map((con) => renderConsumableCard(con, false))}
                                  </div>
                                )}
                              </section>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Level 1: Room Root — Spot Folders Grid + Unfiled Room Items
                  const unfiledCount = roomUnfiledAssets.length + roomUnfiledConsumables.length;
                  return (
                    <div className="space-y-5">
                      <nav
                        aria-label="Folder breadcrumbs"
                        className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-[13px] text-slate-500"
                      >
                        <div className="inline-flex items-center gap-1.5 min-w-0">
                          <RoomIcon type={currentRoomObj.icon} className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="font-bold text-slate-900 truncate">{currentRoomObj.name}</span>
                          <span className="text-slate-300">·</span>
                          <span className="whitespace-nowrap">
                            {groupedSpotSections.length} {groupedSpotSections.length === 1 ? 'folder' : 'folders'}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="whitespace-nowrap">
                            {totalRoomItems} {totalRoomItems === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        {groupedSpotSections.length > 0 && unfiledCount > 0 && (
                          <span className="text-[11px] text-slate-400">
                            Drag any item onto a folder to organize it
                          </span>
                        )}
                      </nav>

                      {groupedSpotSections.length === 0 && unfiledCount === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                          <Folder className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-semibold text-slate-700">
                            No items yet in {currentRoomObj.name}
                          </p>
                          <button
                            onClick={() => openAddToSpotModal('')}
                            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add item to this room
                          </button>
                        </div>
                      ) : (
                        <>
                          {groupedSpotSections.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 items-start">
                              {groupedSpotSections.map((group) => {
                                const spotMeta = getSpotMeta(selectedPropertyId, currentRoomObj.id, group.spotName);
                                const customPhoto = spotMeta?.photoDataUrl;
                                const dropKey = `spot::${group.spotName}`;
                                const isDropTarget = dragOverTarget === dropKey;

                                return (
                                  <div
                                    key={group.spotName}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handleOpenSpotFolder(group.spotName)}
                                    onDragOver={(e) => {
                                      if (!draggingItem || draggingItem.sourceSpot.toLowerCase() === group.spotName.toLowerCase()) return;
                                      e.preventDefault();
                                      e.dataTransfer.dropEffect = 'move';
                                      setDragOverTarget(dropKey);
                                    }}
                                    onDragLeave={(e) => {
                                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                                        setDragOverTarget((cur) => (cur === dropKey ? null : cur));
                                      }
                                    }}
                                    onDrop={(e) => handleDropItemOnSpot(e, group.spotName)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleOpenSpotFolder(group.spotName);
                                      }
                                    }}
                                    className={`group cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-2xl transition-transform ${isDropTarget ? 'scale-[1.02]' : ''
                                      }`}
                                  >
                                    {/* Folder Tab Lip */}
                                    <div
                                      className={`ml-3 h-2.5 w-20 rounded-t-lg border border-b-0 transition-colors ${isDropTarget
                                        ? 'bg-indigo-100 border-indigo-400'
                                        : 'border-slate-200 bg-slate-100/90 group-hover:bg-indigo-50 group-hover:border-indigo-200'
                                        }`}
                                    />
                                    <div
                                      className={`bg-white rounded-2xl rounded-tl-sm border overflow-hidden transition-all ${isDropTarget
                                        ? 'border-indigo-500 ring-2 ring-indigo-300 shadow-lg bg-indigo-50/40'
                                        : 'border-slate-200 group-hover:border-indigo-300 group-hover:shadow-md shadow-2xs'
                                        }`}
                                    >
                                      {/* Folder Preview Area: Custom photo or 4-item collage */}
                                      <div
                                        className="relative h-36 w-full overflow-hidden border-b border-slate-100 bg-slate-100"
                                        style={{ height: 144 }}
                                      >
                                        <SpotFolderThumbnail
                                          customPhoto={customPhoto}
                                          itemPhotos={group.itemPhotos}
                                          spotName={group.spotName}
                                        />
                                        {isDropTarget && (
                                          <div className="absolute inset-0 bg-indigo-600/35 backdrop-blur-[1px] flex items-center justify-center">
                                            <span className="px-3 py-1.5 rounded-full bg-indigo-600 text-white text-xs font-bold shadow-md">
                                              Drop to move here
                                            </span>
                                          </div>
                                        )}
                                        {!isDropTarget && (group.issueAssetsCount > 0 || group.lowStockCount > 0) && (
                                          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                                            {group.issueAssetsCount > 0 && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow-sm">
                                                {group.issueAssetsCount} Needs Repair
                                              </span>
                                            )}
                                            {group.lowStockCount > 0 && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-sm">
                                                {group.lowStockCount} Low Stock
                                              </span>
                                            )}
                                          </div>
                                        )}
                                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/70 text-white backdrop-blur-xs">
                                          {group.totalItems} {group.totalItems === 1 ? 'item' : 'items'}
                                        </span>
                                      </div>

                                      {/* Folder Footer */}
                                      <div className="p-3.5">
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="flex items-center gap-2 min-w-0">
                                            <Folder className="w-4 h-4 text-indigo-600 shrink-0 fill-indigo-100" />
                                            <h2 className="font-bold text-slate-900 text-sm truncate">
                                              {group.spotName}
                                            </h2>
                                          </div>
                                          <div
                                            className="flex items-center gap-1 shrink-0"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            <button
                                              type="button"
                                              onClick={() => openEditFolderModal(group)}
                                              title={`Edit ${group.spotName} folder`}
                                              aria-label={`Edit ${group.spotName} folder`}
                                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                            >
                                              <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => openAddToSpotModal(group.spotName)}
                                              title={`Add item to ${group.spotName}`}
                                              aria-label={`Add item to ${group.spotName}`}
                                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                            >
                                              <Plus className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                        <p className="mt-1 text-[11px] text-slate-500 truncate">
                                          {group.assets.length} {group.assets.length === 1 ? 'Asset' : 'Assets'}
                                          {group.assetValue > 0 ? ` (${formatINR(group.assetValue)})` : ''}
                                          {' · '}
                                          {group.consumables.length} {group.consumables.length === 1 ? 'Consumable' : 'Consumables'}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Loose items linked directly to this room (no spot folder) */}
                          {unfiledCount > 0 && (
                            <section className="space-y-3">
                              {groupedSpotSections.length > 0 && (
                                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
                                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                    Items in {currentRoomObj.name} ({unfiledCount})
                                  </span>
                                </div>
                              )}
                              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                                {roomUnfiledAssets.map((asset) => renderAssetCard(asset, false))}
                                {roomUnfiledConsumables.map((con) => renderConsumableCard(con, false))}
                              </div>
                            </section>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()
              ) : (
                /* =============================================================
                   MODE 2: FLAT LIST VIEW (WITH SPOT PILL BADGES ON EACH CARD)
                ============================================================= */
                roomFilteredAssets.length + roomFilteredConsumables.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No items match this room and filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {roomFilteredAssets.map((asset) => renderAssetCard(asset, true))}
                    {roomFilteredConsumables.map((item) => renderConsumableCard(item, true))}
                  </div>
                )
              )}
            </div>
            );
          })()}

          {/* =================================================================
              VIEW B: ACTION CENTER / GLOBAL OVERVIEW
          ================================================================= */}
          {activeView === 'overview' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm text-slate-500">Insured Fixed Assets</p>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{formatINR(kpis.totalAssetValue)}</p>
                </div>
                <button type="button" onClick={() => setActiveView('reorder')}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-left hover:border-amber-300 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm text-slate-500">Low-Stock Consumables</p>
                    <Package className="h-4 w-4 shrink-0 text-amber-500" />
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{kpis.lowOrOutCount}</p>
                </button>
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm text-slate-500">Repair / Damage Alerts</p>
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{kpis.maintenanceIssuesCount}</p>
                </div>
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm text-slate-500">Total Tracked Items</p>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{propertyAssets.length + propertyConsumables.length}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <header className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">Consumables Below Par Level</h2>
                    <button type="button" onClick={() => setActiveView('reorder')}
                      className="shrink-0 text-xs sm:text-sm font-semibold text-indigo-600 hover:underline">
                      Open Reorder List <ArrowRight className="inline h-3.5 w-3.5" />
                    </button>
                  </header>
                  {kpis.lowOrOutConsumables.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">All consumables are above their reorder thresholds.</p>
                  ) : (
                    <div className="space-y-2">
                      {kpis.lowOrOutConsumables.slice(0, 6).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                          <button type="button" onClick={() => handleSelectRoomSubsection(item.roomId, 'consumables', item.subLocation || 'ALL')}
                            className="min-w-0 text-left">
                            <span className="block truncate text-xs sm:text-sm font-semibold text-slate-900">{item.name}</span>
                            <span className="mt-0.5 block truncate text-[11px] sm:text-xs text-slate-500">{getRoomName(item.roomId)}{item.subLocation ? ` · ${item.subLocation}` : ''} ({item.currentQty}/{item.parLevel} {item.unit})</span>
                          </button>
                          <button type="button" onClick={() => handleRestockToPar(item.id)}
                            className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                            Restock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <header className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">Recent Inventory Activity</h2>
                    <button type="button" onClick={() => setActiveView('audit')}
                      className="shrink-0 text-xs sm:text-sm font-semibold text-indigo-600 hover:underline">
                      View Full History <ArrowRight className="inline h-3.5 w-3.5" />
                    </button>
                  </header>
                  {recentActivity.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">Inventory updates will appear here.</p>
                  ) : (
                    <div className="space-y-2">
                      {recentActivity.map((event) => {
                        const ageMinutes = Math.max(0, Math.floor((Date.now() - new Date(event.createdAt).getTime()) / 60000));
                        const timestamp = ageMinutes < 1 ? 'Just now' : ageMinutes < 60 ? ageMinutes + 'm ago' : ageMinutes < 1440 ? Math.floor(ageMinutes / 60) + 'h ago' : new Date(event.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
                        const eventLabels: Record<AuditEvent['type'], string> = {
                          turnover: 'Checkout Turnover', restock: 'Restocked', stock: 'Stock Change',
                          condition: 'Condition / Damage', spot: 'Spot Moved', added: 'Added', removed: 'Removed'
                        };
                        const eventColors: Record<AuditEvent['type'], string> = {
                          turnover: 'border-violet-200 bg-violet-50 text-violet-700',
                          restock: 'border-emerald-200 bg-emerald-50 text-emerald-700',
                          stock: 'border-amber-200 bg-amber-50 text-amber-800',
                          condition: 'border-amber-200 bg-amber-50 text-amber-800',
                          spot: 'border-indigo-200 bg-indigo-50 text-indigo-700',
                          added: 'border-sky-200 bg-sky-50 text-sky-700',
                          removed: 'border-rose-200 bg-rose-50 text-rose-700'
                        };
                        return (
                          <article key={event.id} className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <span className={"rounded-full border px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold " + eventColors[event.type]}>{eventLabels[event.type]}</span>
                                <span className="truncate text-xs sm:text-sm font-semibold text-slate-900">{event.itemName}</span>
                              </div>
                              <time className="shrink-0 whitespace-nowrap text-[10px] sm:text-xs text-slate-400">{timestamp}</time>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] sm:text-xs text-slate-600">{event.summary}</p>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
                <ActionCenterTodoList propertyId={selectedPropertyId} />
              </div>

            </div>
          )}

          {/* =================================================================
              VIEW C: SMART REORDER LIST (DEDICATED GLOBAL VIEW)
          ================================================================= */}
          {activeView === 'reorder' && (
            <div className="w-full space-y-3 sm:space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900">Auto-Generated Restock Order</h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Items currently below par level across rooms and wardrobes.
                  </p>
                </div>

                {reorderItems.length > 0 && (
                  <button
                    onClick={handleCopyReorderList}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                  >
                    {copiedReorderList ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied for Quick Commerce</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy List for Quick Commerce</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {reorderItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <h2 className="text-base font-bold text-slate-900">All Rooms at 100% Par Level!</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    No consumables need restocking right now.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="divide-y divide-slate-100">
                    {reorderItems.map((item) => (
                      <div
                        key={`${item.id}-${item.activePlacementRoomId || item.roomId}`}
                        className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900 text-sm sm:text-base">{item.name}</h3>
                          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                            <button onClick={() => handleSelectRoomSubsection(item.roomId, 'consumables', item.subLocation || 'ALL')}
                              className="hover:text-indigo-700 hover:underline cursor-pointer">{getRoomName(item.roomId)}</button>
                            {item.subLocation && (
                              <>
                                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                                <button onClick={() => handleSelectRoomSubsection(item.roomId, 'consumables', item.subLocation)}
                                  className="font-medium text-indigo-600 hover:underline cursor-pointer">{item.subLocation}</button>
                              </>
                            )}
                            {selectedPropertyId === 'all' && <span>· {getPropertyBadgeName(item.propertyId)}</span>}
                            <span>· Have {item.currentQty}, Par {item.parLevel} {item.unit}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                          <span className="inline-flex items-center justify-center rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap">
                            Order +{item.qtyNeeded} {item.unit} (~{formatINR(item.estimatedTotal)})
                          </span>
                          <button
                            onClick={() => handleRestockToPar(item.id, item.activePlacementRoomId || item.roomId)}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                          >
                            Mark Restocked
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              )}
            </div>
          )}

          {/* =================================================================
              VIEW D: SPOT-GROUPED TURNOVER INSPECTION WALKTHROUGH
          ================================================================= */}
          {activeView === 'turnover' && (
            <TurnoverInspectionView
              properties={properties}
              rooms={rooms.filter((r) => r.properties.includes(turnoverPropertyId))}
              propertyId={turnoverPropertyId}
              setPropertyId={(id: string) => {
                setTurnoverPropertyId(id);
                setTurnoverStep(0);
                setTurnoverCompleted(false);
              }}
              assets={assets.filter((a) => a.propertyId === turnoverPropertyId)}
              consumables={consumables.filter((c) => c.propertyId === turnoverPropertyId)}
              step={turnoverStep}
              setStep={setTurnoverStep}
              assetChecks={inspectionAssetChecks}
              setAssetChecks={setInspectionAssetChecks}
              consumableUsage={inspectionConsumableUsage}
              setConsumableUsage={setInspectionConsumableUsage}
              completed={turnoverCompleted}
              onSubmit={handleCompleteTurnover}
              onExit={() => setActiveView('overview')}
            />
          )}
        </main>
      </div>

      {/* =====================================================================
          MODALS: ASSET INSPECT/MOVE, ADD ITEM, AND ADD CUSTOM ROOM
      ===================================================================== */}
      {auditDrawerItem && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-slate-900/50 backdrop-blur-[1px]" onClick={() => setAuditDrawerItem(null)}>
          <aside role="dialog" aria-modal="true" aria-label={`Audit history for ${auditDrawerItem.name}`}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Item Audit Trail</span>
                <h2 className="mt-1 truncate text-lg font-bold text-slate-900">{auditDrawerItem.name}</h2>
                <p className="mt-0.5 text-sm text-slate-500">Current Spot: {auditDrawerItem.subLocation || 'Linked directly to room'}</p>
              </div>
              <button type="button" aria-label="Close audit history" onClick={() => setAuditDrawerItem(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {itemAuditLoading ? (
                <p className="py-10 text-center text-sm text-slate-500">Loading item history…</p>
              ) : itemAuditError ? (
                <p role="alert" className="py-10 text-center text-sm text-rose-600">{itemAuditError}</p>
              ) : itemAuditEvents.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">No recorded events for this item yet.</p>
              ) : (
                <div className="relative ml-2 space-y-4 border-l-2 border-slate-200">
                  {itemAuditEvents.map((event) => (
                    <article key={event.id} className="relative pl-5">
                      <span className="absolute -left-[6px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
                      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${({
                            turnover: 'bg-violet-50 text-violet-700 border-violet-200',
                            restock: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                            stock: 'bg-amber-50 text-amber-800 border-amber-200',
                            condition: 'bg-amber-50 text-amber-800 border-amber-200',
                            spot: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                            added: 'bg-sky-50 text-sky-700 border-sky-200',
                            removed: 'bg-rose-50 text-rose-700 border-rose-200'
                          } as Record<AuditEvent['type'], string>)[event.type]}`}>
                            {event.type === 'condition' ? 'Condition / Damage' : event.type === 'spot' ? 'Spot Moved' : event.type[0].toUpperCase() + event.type.slice(1)}
                          </span>
                          <time className="shrink-0 text-[11px] text-slate-400">{new Date(event.createdAt).toLocaleString()}</time>
                        </div>
                        <p className="text-sm font-medium text-slate-800">{event.summary}</p>
                        {(event.before !== undefined || event.after !== undefined) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {event.before !== undefined && <span className="rounded bg-slate-200/70 px-2 py-1 text-slate-600 line-through">{event.before}</span>}
                            {event.before !== undefined && event.after !== undefined && <ArrowRight className="h-3 w-3 text-slate-400" />}
                            {event.after !== undefined && <span className="rounded border border-indigo-100 bg-indigo-50 px-2 py-1 font-medium text-indigo-700">{event.after}</span>}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-400">By {event.actor}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {selectedAsset && (
        <AssetDetailModal
          asset={selectedAsset}
          rooms={rooms.filter((room) => room.properties.includes(selectedAsset.propertyId))}
          getRoomSpots={(roomId) => getAvailableSpotsForRoom(roomId, selectedAsset.propertyId)}
          onClose={() => setSelectedAsset(null)}
          onSave={handleUpdateAsset}
        />
      )}
      {selectedConsumable && (
        <ConsumableDetailModal
          item={selectedConsumable}
          rooms={rooms.filter((room) => room.properties.includes(selectedConsumable.propertyId))}
          getRoomSpots={(roomId) => getAvailableSpotsForRoom(roomId, selectedConsumable.propertyId)}
          onClose={() => setSelectedConsumable(null)}
          onSave={handleUpdateConsumable}
        />
      )}

      {addModalConfig && (
        <AddItemModal
          rooms={rooms}
          defaultPropertyId={selectedPropertyId === 'all' ? (properties[0]?.id || 'prop-1') : selectedPropertyId}
          defaultType={addModalConfig.type}
          defaultRoomId={addModalConfig.roomId}
          defaultSubLocation={addModalConfig.subLocation}
          getRoomSpots={(roomId) =>
            getAvailableSpotsForRoom(
              roomId,
              selectedPropertyId === 'all' ? (properties[0]?.id || 'prop-1') : selectedPropertyId
            )
          }
          onClose={() => setAddModalConfig(null)}
          onAdd={handleAddNewItem}
        />
      )}

      {editingSpotFolder && (
        <EditSpotFolderModal
          spotName={editingSpotFolder.spotName}
          roomId={editingSpotFolder.roomId}
          roomName={getRoomName(editingSpotFolder.roomId)}
          currentPhoto={editingSpotFolder.currentPhoto}
          itemPhotos={editingSpotFolder.itemPhotos}
          onClose={() => setEditingSpotFolder(null)}
          onSave={(photoDataUrl, removePhoto, newSpotName) =>
            handleSaveSpotPhoto(
              {
                propertyId: editingSpotFolder.propertyId,
                roomId: editingSpotFolder.roomId,
                spotName: editingSpotFolder.spotName
              },
              photoDataUrl,
              removePhoto,
              newSpotName
            )
          }
        />
      )}

      {showAddRoomModal && (
        <AddRoomModal
          properties={properties}
          defaultPropertyId={selectedPropertyId}
          onClose={() => setShowAddRoomModal(false)}
          onAdd={handleAddNewRoom}
        />
      )}

      <VoiceOpsAgent
        activePropertyId={selectedPropertyId}
        onDataMutated={() => {
          fetch('/api/inventory')
            .then((res) => (res.ok ? res.json() : null))
            .then((data: InventoryData | null) => {
              if (!data) return;
              setProperties(data.properties);
              setRooms(data.rooms);
              setConsumables(data.consumables);
              setAssets(data.assets);
              setSpots(data.spots ?? []);
              setSettings(data.settings);
            })
            .catch(() => {});
        }}
      />
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: EDIT CONSUMABLE
// ============================================================================

function ConsumableDetailModal({
  item,
  rooms,
  getRoomSpots,
  onClose,
  onSave
}: {
  item: ConsumableItem;
  rooms: RoomDef[];
  getRoomSpots: (roomId: string) => string[];
  onClose: () => void;
  onSave: (updatedItem: ConsumableItem) => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !isSaving) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSaving]);
  const [name, setName] = useState(item.name);
  const [parLevel, setParLevel] = useState(item.parLevel);
  const [unit, setUnit] = useState(item.unit);
  const [unitCost, setUnitCost] = useState(item.unitCost);
  const [photoDataUrl, setPhotoDataUrl] = useState(item.photoDataUrl);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [placements, setPlacements] = useState(() => item.placements?.length ? item.placements : [{ roomId: item.roomId, subLocation: item.subLocation, currentQty: item.currentQty }]);
  const currentQty = placements.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || !name.trim()) return;
    setIsSaving(true);
    try {
      await onSave({
        ...item,
        name: name.trim(), roomId: placements[0]?.roomId || item.roomId,
        subLocation: (placements[0]?.subLocation ?? '').trim(),
        placements: placements.map((placement) => ({ ...placement, subLocation: (placement.subLocation ?? '').trim(), currentQty: Math.max(0, Number(placement.currentQty) || 0) })),
        currentQty, parLevel: Math.max(1, parLevel),
        unit: unit.trim() || 'pcs', unitCost: Math.max(0, unitCost),
        photoDataUrl, removePhoto
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-2 sm:p-4" onClick={() => { if (!isSaving) onClose(); }}>
      <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden shadow-2xl">
        <div className="shrink-0 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">Consumable</span>
            <h3 className="font-bold text-slate-900 text-base">Edit {item.name}</h3>
          </div>
          <button type="button" onClick={onClose} disabled={isSaving} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50" aria-label="Close edit form">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
            <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <ItemPhotoField value={photoDataUrl} onChange={(photo) => {
            setPhotoDataUrl(photo);
            setRemovePhoto(!photo && Boolean(item.photoDataUrl));
          }} />
          <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between"><div><h4 className="text-xs font-bold text-slate-800">Room quantities</h4><p className="text-[11px] text-slate-500">Pick a spot tag to put it in a folder, or leave unselected for the room.</p></div><button type="button" onClick={() => setPlacements((rows) => [...rows, { roomId: rooms.find((room) => !rows.some((row) => row.roomId === room.id))?.id || rooms[0]?.id || item.roomId, subLocation: '', currentQty: 0 }])} className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800">+ Add room</button></div>
            {placements.map((placement, index) => (
              <div key={`${placement.roomId}-${index}`} className="rounded-xl border border-teal-100 bg-white p-2.5 space-y-2">
                <div className="grid grid-cols-[1fr_5.5rem_auto] gap-2 items-end">
                  <label className="text-[11px] font-semibold text-slate-600">Room<select value={placement.roomId} onChange={(e) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, roomId: e.target.value, subLocation: '' } : row))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs">{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
                  <label className="text-[11px] font-semibold text-slate-600">Count<input type="number" min="0" value={placement.currentQty} onChange={(e) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, currentQty: Number(e.target.value) } : row))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs" /></label>
                  <button type="button" aria-label="Remove room" disabled={placements.length < 2} onClick={() => setPlacements((rows) => rows.filter((_, i) => i !== index))} className="mb-0.5 rounded-lg px-2 py-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"><X className="h-4 w-4" /></button>
                </div>
                <SpotTagPicker
                  accent="teal"
                  availableSpots={getRoomSpots(placement.roomId)}
                  selectedSpot={placement.subLocation || ''}
                  onSelect={(spot) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, subLocation: spot } : row))}
                />
              </div>
            ))}
          </section>
          <div className="grid grid-cols-2 sm:grid-cols-[0.85fr_1.35fr_0.85fr_0.95fr] gap-3">
            <label className="text-xs font-semibold text-slate-700">Current Qty
              <input type="number" min="0" value={currentQty} readOnly aria-readonly="true" title="Sum of quantities assigned to rooms" className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-600" />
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
                >−</button>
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
                >+</button>
              </div>
            </div>
            <label className="text-xs font-semibold text-slate-700">Unit
              <span className="relative mt-1 block"><select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm font-normal">
                {[...new Set([...COMMON_CONSUMABLE_UNITS, unit])].map((value) => <option key={value} value={value}>{value}</option>)}
              </select><ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /></span>
            </label>
            <label className="text-xs font-semibold text-slate-700">Unit Cost (₹)
              <input type="number" min="0" value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
          </div>
        </div>
        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={isSaving} className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70 text-white text-xs font-semibold cursor-pointer">
            {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {isSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ASSET DETAIL, CONDITION & SPOT/WARDROBE MOVE MODAL
// ============================================================================

function AssetDetailModal({
  asset,
  rooms,
  getRoomSpots,
  onClose,
  onSave
}: {
  asset: AssetItem;
  rooms: RoomDef[];
  getRoomSpots: (roomId: string) => string[];
  onClose: () => void;
  onSave: (updatedAsset: AssetItem) => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const [placements, setPlacements] = useState(() => asset.placements?.length ? asset.placements : [{ roomId: asset.roomId, subLocation: asset.subLocation ?? '', condition: asset.condition, quantity: 1 }]);
  const [condition, setCondition] = useState(asset.condition);
  const [roomId, setRoomId] = useState(asset.roomId);
  const [subLocation, setSubLocation] = useState(asset.subLocation ?? '');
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

  const suggestedSpots = ROOM_SPOT_SUGGESTIONS[roomId] || ROOM_SPOT_SUGGESTIONS.default;

  const handleRoomChange = (newRoomId: string) => {
    setRoomId(newRoomId);
    const nextSpots = ROOM_SPOT_SUGGESTIONS[newRoomId] || ROOM_SPOT_SUGGESTIONS.default;
    setSubLocation(nextSpots[0]);
  };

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
      placements: placements.map((placement) => ({ ...placement, subLocation: (placement.subLocation ?? '').trim(), quantity: Math.max(1, Number(placement.quantity) || 1) })),
      notes,
      repairEstimate: Number(repairEstimate),
      photoDataUrl, removePhoto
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
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-700">Item Name
              <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-slate-700">Brand / Model
              <input value={brandModel} onChange={(e) => setBrandModel(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-slate-700">Serial / Tag
              <input value={serialId} onChange={(e) => setSerialId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-slate-700">Purchase Cost (₹)
              <input type="number" min="0" value={purchaseCost} onChange={(e) => setPurchaseCost(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700">Purchase Date
              <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="mt-1 block min-w-0 max-w-full w-full box-border rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700">Warranty Expiry
              <input type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} className="mt-1 block min-w-0 max-w-full w-full box-border rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
          </div>
          <ItemPhotoField value={photoDataUrl} onChange={(photo) => {
            setPhotoDataUrl(photo);
            setRemovePhoto(!photo && Boolean(asset.photoDataUrl));
          }} />

          {/* Room & Spot / Furniture Placement */}
          <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between"><div><h4 className="text-xs font-bold text-slate-800">Room placements</h4><p className="text-[11px] text-slate-500">Pick a spot tag to put it in a folder, or leave unselected for the room.</p></div><button type="button" onClick={() => setPlacements((rows) => [...rows, { roomId: rooms.find((room) => !rows.some((row) => row.roomId === room.id))?.id || rooms[0]?.id || asset.roomId, subLocation: '', condition: 'Good', quantity: 1 }])} className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-800">+ Add room</button></div>
            {placements.map((placement, index) => (
              <div key={`${placement.roomId}-${index}`} className="rounded-xl border border-indigo-100 bg-white p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_5.5rem_1fr_auto] items-end">
                  <label className="text-[11px] font-semibold text-slate-600">Room<select value={placement.roomId} onChange={(e) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, roomId: e.target.value, subLocation: '' } : row))} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs">{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
                  <label className="text-[11px] font-semibold text-slate-600">Qty<input type="number" min="1" value={placement.quantity} onChange={(e) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, quantity: Number(e.target.value) } : row))} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs" /></label>
                  <label className="text-[11px] font-semibold text-slate-600">Condition<select value={placement.condition} onChange={(e) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, condition: e.target.value } : row))} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs">{['Excellent', 'Good', 'Needs Repair', 'Damaged'].map((value) => <option key={value}>{value}</option>)}</select></label>
                  <button type="button" disabled={placements.length < 2} onClick={() => setPlacements((rows) => rows.filter((_, i) => i !== index))} className="mb-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-30">Remove</button>
                </div>
                <SpotTagPicker
                  accent="indigo"
                  availableSpots={getRoomSpots(placement.roomId)}
                  selectedSpot={placement.subLocation || ''}
                  onSelect={(spot) => setPlacements((rows) => rows.map((row, i) => i === index ? { ...row, subLocation: spot } : row))}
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

// ============================================================================
// SUB-COMPONENT: ADD NEW ITEM MODAL (WITH SPOT / FURNITURE ZONE CHIPS)
// ============================================================================

function AddItemModal({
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

// ============================================================================
// SUB-COMPONENT: EDIT SPOT FOLDER MODAL (CUSTOM PHOTO)
// ============================================================================

function EditSpotFolderModal({
  spotName,
  roomId,
  roomName,
  currentPhoto,
  itemPhotos,
  onClose,
  onSave
}: {
  spotName: string;
  roomId: string;
  roomName: string;
  currentPhoto?: string;
  itemPhotos: string[];
  onClose: () => void;
  onSave: (photoDataUrl?: string, removePhoto?: boolean, newSpotName?: string) => Promise<void>;
}) {
  const suggestedSpots = ROOM_SPOT_SUGGESTIONS[roomId] || ROOM_SPOT_SUGGESTIONS.default;
  const [name, setName] = useState(spotName);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(currentPhoto);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSaving]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError('');
    if (!file) return;
    try {
      const compressed = await compressItemPhoto(file);
      setPhotoDataUrl(compressed);
      setRemovePhoto(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not process this photo.');
    } finally {
      event.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Folder name cannot be empty.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await onSave(photoDataUrl, removePhoto, trimmedName);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save folder.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-3 sm:p-4"
      onClick={() => { if (!isSaving) onClose(); }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
              Spot Folder
            </span>
            <h3 className="font-bold text-slate-900 text-base truncate">Edit {spotName}</h3>
            <p className="text-xs text-slate-500 truncate">{roomName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close edit folder dialog"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="spot-folder-name" className="block text-xs font-semibold text-slate-700">
              Folder Name
            </label>
            <input
              id="spot-folder-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Overhead Cabinets"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            {suggestedSpots.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestedSpots.map((spot) => {
                  const isActive = name.trim().toLowerCase() === spot.toLowerCase();
                  return (
                    <button
                      key={spot}
                      type="button"
                      onClick={() => {
                        setName(spot);
                        if (error) setError('');
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${isActive
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                        }`}
                    >
                      {spot}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div
              className="h-48 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              style={{ height: 192 }}
            >
              <SpotFolderThumbnail
                customPhoto={photoDataUrl}
                itemPhotos={itemPhotos}
                spotName={spotName}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {photoDataUrl
                ? 'Custom folder photo will be displayed on this spot folder.'
                : itemPhotos.length > 0
                  ? 'No custom photo set — automatically showing up to 4 photos from items inside.'
                  : 'No custom photo or item photos yet. Upload a photo to personalize this folder.'}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Folder Photo
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4" />
                <span>{photoDataUrl ? 'Change photo' : 'Upload photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(undefined);
                    setRemovePhoto(Boolean(currentPhoto));
                    setError('');
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Use item photos instead
                </button>
              )}
            </div>
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
          </div>
        </div>

        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70 text-white text-xs font-semibold cursor-pointer"
          >
            {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {isSaving ? 'Saving…' : 'Save Folder'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ADD CUSTOM ROOM MODAL
// ============================================================================

function AddRoomModal({
  properties,
  defaultPropertyId,
  onClose,
  onAdd
}: {
  properties: Property[];
  defaultPropertyId: string;
  onClose: () => void;
  onAdd: (roomName: string, iconKey: string, propScope: string) => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const [roomName, setRoomName] = useState('');
  const [iconKey, setIconKey] = useState('door');
  const [propScope, setPropScope] = useState(defaultPropertyId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    onAdd(roomName, iconKey, propScope);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Add New Room to Navigation</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Name</label>
            <input
              type="text"
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="e.g., Study / Home Office or Powder Room"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign to Property
            </label>
            <select
              value={propScope}
              onChange={(e) => setPropScope(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
            >
              <option value="all">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Room Icon</label>
            <div className="grid grid-cols-6 gap-2">
              {['door', 'sofa', 'bed-double', 'utensils', 'bath', 'sun'].map((ic) => (
                <button
                  type="button"
                  key={ic}
                  onClick={() => setIconKey(ic)}
                  className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer ${iconKey === ic
                    ? 'border-[#FF385C] bg-[#FF385C]/10 text-[#FF385C]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                >
                  <RoomIcon type={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold cursor-pointer"
          >
            Create Room
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: SPOT-GROUPED TURNOVER INSPECTION WALKTHROUGH
// ============================================================================

function TurnoverInspectionView({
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
