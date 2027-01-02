import type { AssetItem, ConsumableItem } from './types';

export const VALID_VIEWS = new Set(['overview', 'reorder', 'turnover', 'room', 'audit', 'settings']);
export const COMMON_CONSUMABLE_UNITS = ['pcs', 'kg', 'g', 'l', 'ml', 'bottle', 'pack', 'roll'];

export function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function compressItemPhoto(file: File): Promise<string> {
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
    if (compressed.length > 900_000) {
      throw new Error('Photo is too large after compression. Choose a smaller image.');
    }
    return compressed;
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function getConsumableStatus(item: ConsumableItem): 'Out of Stock' | 'Low Stock' | 'Healthy' {
  if (item.currentQty === 0) return 'Out of Stock';
  if (item.currentQty <= item.reorderThreshold) return 'Low Stock';
  return 'Healthy';
}

export function consumablePlacementRows(item: ConsumableItem) {
  return item.placements?.length
    ? item.placements
    : [{ roomId: item.roomId, subLocation: item.subLocation, currentQty: item.currentQty }];
}

export function assetPlacementRows(item: AssetItem) {
  return item.placements?.length
    ? item.placements
    : [{ roomId: item.roomId, subLocation: item.subLocation, condition: item.condition, quantity: 1 }];
}

export function consumablesForRoom(items: ConsumableItem[], roomId: string) {
  return items.flatMap((item) =>
    consumablePlacementRows(item)
      .filter((placement) => roomId === 'all' || placement.roomId === roomId)
      .map((placement) => ({
        ...item,
        roomId: placement.roomId,
        subLocation: placement.subLocation,
        currentQty: placement.currentQty,
        activePlacementRoomId: placement.roomId,
      }))
  );
}

export function assetsForRoom(items: AssetItem[], roomId: string) {
  return items.flatMap((item) =>
    assetPlacementRows(item)
      .filter((placement) => roomId === 'all' || placement.roomId === roomId)
      .map((placement) => ({
        ...item,
        roomId: placement.roomId,
        subLocation: placement.subLocation,
        condition: placement.condition,
        placementQuantity: Math.max(1, Number(placement.quantity) || 1),
        activePlacementRoomId: placement.roomId,
      }))
  );
}

export function getProgressColors(pct: number) {
  if (pct <= 33) return { bar: '#f43f5e', text: 'text-rose-600' };
  if (pct < 75) return { bar: '#f59e0b', text: 'text-amber-700' };
  return { bar: '#10b981', text: 'text-emerald-700' };
}

export function viewFromPath(pathname: string) {
  const segments = pathname.split('/').filter(Boolean);
  const view = segments[0] === 'room' ? 'room' : segments[0] || 'overview';
  return {
    view: VALID_VIEWS.has(view) ? view : 'overview',
    roomId: segments[0] === 'room' ? segments[1] : undefined,
  };
}

export function pathForView(view: string, roomId: string) {
  return view === 'room' ? `/room/${encodeURIComponent(roomId)}` : `/${view}`;
}
