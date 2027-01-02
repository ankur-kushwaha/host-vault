'use client';

import React, { useMemo, useState } from 'react';
import { Folder, Plus, X } from 'lucide-react';

export function SpotTagPicker({
  availableSpots,
  selectedSpot,
  onSelect,
  accent = 'indigo',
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
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                isActive ? activeClasses : inactiveClasses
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
              onClick={() => {
                setCustomDraft('');
                setAddingCustom(false);
              }}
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
