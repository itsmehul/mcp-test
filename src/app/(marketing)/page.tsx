import { connection } from "next/server";
import { CatalogScreen } from "@/features/sportbnk/catalog-screen";
import { catalogStatus } from "@/features/sportbnk/query";

export const instant = false;

export default async function CatalogPage() {
  await connection();
  const catalog = await catalogStatus();

  return <CatalogScreen organisations={catalog.organisations} people={catalog.people} />;
}
