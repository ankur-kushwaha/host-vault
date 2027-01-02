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

import {
  VALID_VIEWS,
  COMMON_CONSUMABLE_UNITS,
  formatINR,
  compressItemPhoto,
  getConsumableStatus,
  consumablePlacementRows,
  assetPlacementRows,
  consumablesForRoom,
  assetsForRoom,
  getProgressColors,
  viewFromPath,
  pathForView,
} from '@/lib/inventory-utils';
import { RoomIcon } from '@/components/inventory/RoomIcon';
import { SpotFolderThumbnail } from '@/components/inventory/SpotFolderThumbnail';
import { SpotTagPicker } from '@/components/inventory/SpotTagPicker';
import { ItemPhotoField } from '@/components/inventory/ItemPhotoField';
import { ConsumableRoomSliders } from '@/components/inventory/ConsumableRoomSliders';
import { ConsumableDetailModal } from '@/components/inventory/ConsumableDetailModal';
import { AssetDetailModal } from '@/components/inventory/AssetDetailModal';
import { AddItemModal } from '@/components/inventory/AddItemModal';
import { EditSpotFolderModal } from '@/components/inventory/EditSpotFolderModal';
import { AddRoomModal } from '@/components/inventory/AddRoomModal';
import { TurnoverInspectionView } from '@/components/inventory/TurnoverInspectionView';

type AppProps = {
  initialData?: InventoryData;
  initialView?: string;
  initialRoomId?: string;
};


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

