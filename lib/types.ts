export interface Property {
  id: string;
  name: string;
  shortName: string;
  location: string;
  status: string;
  nextCheckIn: string;
  lastGuest: string;
}

export interface RoomDef {
  id: string;
  name: string;
  icon: string;
  properties: string[];
}

export interface ConsumableItem {
  id: string;
  propertyId: string;
  roomId: string;
  subLocation: string;
  name: string;
  category: string;
  currentQty: number;
  parLevel: number;
  reorderThreshold: number;
  unit: string;
  unitCost: number;
  supplier: string;
  photoDataUrl?: string;
  removePhoto?: boolean;
  placements?: { roomId: string; subLocation: string; currentQty: number }[];
  activePlacementRoomId?: string;
}

export interface AssetItem {
  id: string;
  propertyId: string;
  roomId: string;
  subLocation: string;
  name: string;
  brandModel: string;
  purchaseDate: string;
  purchaseCost: number;
  warrantyExpiry: string;
  serialId: string;
  condition: string;
  notes: string;
  repairEstimate: number;
  photoDataUrl?: string;
  removePhoto?: boolean;
  placements?: { roomId: string; subLocation: string; condition: string; quantity: number }[];
  activePlacementRoomId?: string;
  placementQuantity?: number;
}

export interface AppSettings {
  id: string;
  workspaceName: string;
  workspaceSubtitle: string;
  managerName: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  defaultReorderPercent: number;
  defaultSupplier: string;
  autoFlagTurnoverDamage: boolean;
  includeSpotInReorderExport: boolean;
}

export type AuditEventType =
  | 'turnover'
  | 'restock'
  | 'stock'
  | 'condition'
  | 'spot'
  | 'added'
  | 'removed';

export interface AuditEvent {
  id: string;
  type: AuditEventType;
  propertyId: string;
  itemId: string;
  itemName: string;
  roomId: string;
  spot: string;
  summary: string;
  before?: string | number;
  after?: string | number;
  actor: string;
  createdAt: string;
}

export interface RoomStats {
  assetsCount: number;
  consumablesCount: number;
  totalItems: number;
  spotsCount: number;
  lowConsumablesCount?: number;
  damagedAssetsCount?: number;
  hasCriticalAlert?: boolean;
  hasWarningAlert?: boolean;
  totalAssetValue: number;
  healthScore: number;
}

export interface SpotFolderMeta {
  id: string;
  propertyId: string;
  roomId: string;
  spotName: string;
  photoDataUrl?: string;
  updatedAt?: string;
}

export interface SpotGroup {
  spotName: string;
  assets: AssetItem[];
  consumables: ConsumableItem[];
}

export interface TodoItem {
  id: string;
  propertyId: string;
  title: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface AddModalConfig {
  type: 'asset' | 'consumable';
  roomId: string;
  subLocation: string;
}

export interface AssetCheck {
  status: string;
  note: string;
}

export interface AddItemPayload {
  propertyId: string;
  roomId: string;
  subLocation?: string;
  placements?: { roomId: string; subLocation: string; currentQty?: number; condition?: string; quantity?: number }[];
  name: string;
  category?: string;
  currentQty?: number | string;
  parLevel?: number | string;
  unit?: string;
  unitCost?: number | string;
  supplier?: string;
  brandModel?: string;
  purchaseDate?: string;
  purchaseCost?: number | string;
  warrantyExpiry?: string;
  serialId?: string;
  condition?: string;
  notes?: string;
  photoDataUrl?: string;
}

export interface InventoryData {
  properties: Property[];
  rooms: RoomDef[];
  consumables: ConsumableItem[];
  assets: AssetItem[];
  spots?: SpotFolderMeta[];
  settings: AppSettings;
}
