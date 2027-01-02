'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Property } from '@/lib/types';
import { RoomIcon } from './RoomIcon';

export function AddRoomModal({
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
