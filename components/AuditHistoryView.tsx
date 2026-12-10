'use client';

import { useEffect, useMemo, useState } from 'react';
import { History, Search, ArrowRight, Package, MapPin } from 'lucide-react';
import type { AuditEvent, AuditEventType, Property, RoomDef } from '@/lib/types';

type Filter = 'all' | AuditEventType;
const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'turnover', label: 'Checkout Turnovers' },
  { id: 'restock', label: 'Restocks' },
  { id: 'stock', label: 'Stock Changes' },
  { id: 'condition', label: 'Condition & Damage' },
  { id: 'spot', label: 'Spot Moves' },
  { id: 'added', label: 'Added' },
  { id: 'removed', label: 'Removed' }
];
const labels: Record<AuditEventType, string> = {
  turnover: 'Checkout Turnover', restock: 'Restocked', stock: 'Stock Change',
  condition: 'Condition / Damage', spot: 'Spot Moved', added: 'Added', removed: 'Removed'
};
const colors: Record<AuditEventType, string> = {
  turnover: 'bg-violet-50 text-violet-700 border-violet-200',
  restock: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  stock: 'bg-amber-50 text-amber-800 border-amber-200',
  condition: 'bg-amber-50 text-amber-800 border-amber-200',
  spot: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  added: 'bg-sky-50 text-sky-700 border-sky-200',
  removed: 'bg-rose-50 text-rose-700 border-rose-200'
};

function relativeTime(value: string) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return value;
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export default function AuditHistoryView({ properties, rooms, selectedPropertyId, initialQuery = '' }: {
  properties: Property[]; rooms: RoomDef[]; selectedPropertyId: string; initialQuery?: string;
}) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/audit?propertyId=${encodeURIComponent(selectedPropertyId)}`, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error('Could not load audit history'); return res.json(); })
      .then((data: AuditEvent[]) => setEvents(data))
      .catch((err: unknown) => { if (err instanceof Error && err.name !== 'AbortError') setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [selectedPropertyId]);

  const visibleEvents = useMemo(() => events.filter((event) => {
    if (filter !== 'all' && event.type !== filter) return false;
    const needle = query.trim().toLowerCase();
    return !needle || `${event.itemName} ${event.spot} ${event.summary} ${event.actor}`.toLowerCase().includes(needle);
  }), [events, filter, query]);

  const propertyName = selectedPropertyId === 'all'
    ? 'All properties'
    : properties.find((property) => property.id === selectedPropertyId)?.name ?? 'Property';

  return <section className="space-y-5">
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Inventory & Turnover Audit History</h1>
        <p className="mt-1 text-sm text-slate-500">{propertyName} · Changes are recorded as inventory is updated.</p>
      </div>
      <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700">
        <History className="h-4 w-4" /> {events.length} events
      </span>
    </header>

    <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 flex flex-col xl:flex-row xl:items-center gap-3">
      <div className="flex flex-wrap gap-1.5 flex-1">
        {filters.map((item) => <button key={item.id} type="button" onClick={() => setFilter(item.id)}
          className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${filter === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          {item.label}
        </button>)}
      </div>
      <label className="relative block w-full xl:w-72 shrink-0">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by item or spot..."
          className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400" />
      </label>
    </div>

    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading audit history…</p>
        : error ? <p role="alert" className="py-10 text-center text-sm text-rose-600">{error}</p>
        : visibleEvents.length === 0 ? <div className="py-12 text-center">
          <History className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{events.length ? 'No events match these filters' : 'No audit events yet'}</p>
          <p className="mt-1 text-xs text-slate-500">New stock changes, restocks, turnover checks, and item updates will appear here.</p>
        </div> : <ol className="relative space-y-4 sm:space-y-5">
          <span aria-hidden="true" className="absolute left-[7px] top-3 bottom-3 w-px bg-slate-200" />
          {visibleEvents.map((event) => {
            const roomName = rooms.find((room) => room.id === event.roomId)?.name ?? 'Room';
            return <li key={event.id} className="relative pl-7">
              <span className="absolute left-0 top-3 h-4 w-4 rounded-full border-[3px] border-white bg-indigo-600 ring-1 ring-indigo-100" />
              <article className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 pr-20">
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${colors[event.type]}`}>{labels[event.type]}</span>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">{event.itemName}</h2>
                </div>
                <time className="absolute right-4 top-5 text-xs font-medium text-slate-500 sm:right-5">{relativeTime(event.createdAt)}</time>
                <p className="mt-2 text-sm text-slate-700">{event.summary}</p>
                {event.before !== undefined && event.after !== undefined && <div className="mt-2 flex items-center gap-2 text-sm">
                  <span className="rounded-md bg-slate-200/70 px-2 py-1 text-slate-600 line-through">{event.before}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-1 font-semibold text-indigo-700">{event.after}</span>
                </div>}
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <Package className="h-3.5 w-3.5" /><span>{roomName}</span>
                  <ArrowRight className="h-3 w-3" /><MapPin className="h-3.5 w-3.5" /><span>{event.spot || 'General Room Area'}</span>
                  <span className="mx-1">·</span><span>By {event.actor}</span>
                </div>
              </article>
            </li>;
          })}
        </ol>}
    </div>
  </section>;
}
