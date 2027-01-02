'use client';

import React, { useState } from 'react';
import { compressItemPhoto } from '@/lib/inventory-utils';

export function ItemPhotoField({ value, onChange }: { value?: string; onChange: (photo?: string) => void }) {
  const [error, setError] = useState('');
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">Item Photo</label>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          setError('');
          if (!file) return;
          try {
            onChange(await compressItemPhoto(file));
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Could not process this photo.');
          }
        }}
        className="block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold"
      />
      <p className="mt-1 text-[11px] text-slate-500">Stored with the item.</p>
      {error && (
        <p role="alert" className="mt-1 text-xs text-rose-600">
          {error}
        </p>
      )}
      {value && (
        <div className="mt-2 flex items-start gap-2">
          <img src={value} alt="Item" className="h-24 w-24 rounded-lg border border-slate-200 object-cover" />
          <button
            type="button"
            onClick={() => {
              onChange(undefined);
              setError('');
            }}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            Remove photo
          </button>
        </div>
      )}
    </div>
  );
}
