'use client';

import React, { useMemo } from 'react';
import { Folder } from 'lucide-react';

export function SpotFolderThumbnail({
  customPhoto,
  itemPhotos,
  spotName,
  size = 'card',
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
