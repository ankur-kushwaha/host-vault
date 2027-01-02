'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Folder, ImagePlus, LoaderCircle, Trash2, X } from 'lucide-react';
import { ROOM_SPOT_SUGGESTIONS } from '@/lib/constants';
import { compressItemPhoto } from '@/lib/inventory-utils';
import type { SpotFolderMeta } from '@/lib/types';
import { SpotFolderThumbnail } from './SpotFolderThumbnail';

export function EditSpotFolderModal({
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
