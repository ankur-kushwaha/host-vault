import App from "@/airbnb_property_inventory_operations_ux";
import { getDb } from "@/lib/mongodb";
import { getInventoryFromDb } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  const initialData = await getInventoryFromDb(db);

  return <App initialData={initialData} />;
}
