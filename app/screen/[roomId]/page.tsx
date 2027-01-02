import { notFound } from 'next/navigation';
import RoomTouchScreen from '@/components/RoomTouchScreen';
import { getDb } from '@/lib/mongodb';
import { getInventoryFromDb } from '@/lib/seed-data';

export const dynamic = 'force-dynamic';

export default async function RoomScreenPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const { roomId } = await params;
  const { propertyId } = await searchParams;

  const db = await getDb();
  const data = await getInventoryFromDb(db);
  const room = data.rooms.find((r) => r.id === roomId);

  if (!room) {
    notFound();
  }

  return (
    <RoomTouchScreen
      room={room}
      properties={data.properties}
      initialPropertyId={propertyId}
      initialConsumables={data.consumables}
      initialAssets={data.assets}
    />
  );
}
