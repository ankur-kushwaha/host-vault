import Link from 'next/link';
import { ArrowLeft, MonitorSmartphone } from 'lucide-react';
import { getDb } from '@/lib/mongodb';
import { getInventoryFromDb } from '@/lib/seed-data';

export const dynamic = 'force-dynamic';

export default async function ScreenLauncherPage() {
  const db = await getDb();
  const data = await getInventoryFromDb(db);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 px-4 sm:px-8 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/overview"
            className="h-12 w-12 rounded-2xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
              <MonitorSmartphone className="w-7 h-7 text-indigo-600" />
              Room Touch Screens
            </h1>
            <p className="text-sm text-slate-500">
              Select a room to open its dedicated touch-screen display.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {data.rooms.map((room) => (
            <Link
              key={room.id}
              href={`/screen/${room.id}`}
              className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm hover:border-slate-400 hover:shadow transition flex flex-col justify-between min-h-[120px]"
            >
              <div>
                <h2 className="text-xl font-bold text-slate-900">{room.name}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  /screen/{room.id}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center text-sm font-semibold text-indigo-600">
                Open Room Screen →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
