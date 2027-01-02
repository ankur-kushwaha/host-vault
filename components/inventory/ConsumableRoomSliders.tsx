'use client';

import React, { useRef, useState } from 'react';
import { getProgressColors } from '@/lib/inventory-utils';

export function ConsumableRoomSliders({
  itemId,
  itemName,
  placements,
  parLevel,
  unit,
  activeRoomId,
  highlightRoomId,
  getRoomName,
  onCommit,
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
      onDragStart={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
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
            className={`rounded-xl border px-2.5 py-2 transition-colors ${
              isHighlighted
                ? 'border-indigo-200 bg-indigo-50/40'
                : 'border-slate-100 bg-slate-50/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="min-w-0 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: barColor }} />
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
                background: `linear-gradient(to right, ${barColor} 0%, ${barColor} ${pct}%, #e2e8f0 ${pct}%, #e2e8f0 100%)`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
