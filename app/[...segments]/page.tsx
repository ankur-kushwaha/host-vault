import { redirect } from "next/navigation";
import App from "@/airbnb_property_inventory_operations_ux";
import { getDb } from "@/lib/mongodb";
import { getInventoryFromDb } from "@/lib/seed-data";

const ROUTABLE_VIEWS = new Set(["overview", "reorder", "turnover", "audit", "settings"]);

export const dynamic = "force-dynamic";

export default async function RoutedPage({
  params,
}: {
  params: Promise<{ segments: string[] }>;
}) {
  const { segments } = await params;
  let initialView: string;
  let initialRoomId: string | undefined;

  if (segments[0] === "room" && segments[1]) {
    initialView = "room";
    initialRoomId = segments[1];
  } else if (segments.length === 1 && ROUTABLE_VIEWS.has(segments[0])) {
    initialView = segments[0];
  } else {
    redirect("/overview");
  }

  const db = await getDb();
  const initialData = await getInventoryFromDb(db);
  return <App initialData={initialData} initialView={initialView} initialRoomId={initialRoomId} />;
}
