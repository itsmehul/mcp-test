import { connection } from "next/server";
import { currentSession } from "@/features/auth/session";
import { CatalogScreen } from "@/features/sportbnk/catalog-screen";
import { catalogStatus } from "@/features/sportbnk/query";

export const instant = false;

export default async function CatalogPage() {
  await connection();
  const session = await currentSession();
  const catalog = await catalogStatus();

  return (
    <CatalogScreen
      signedIn={Boolean(session)}
      organisations={catalog.organisations}
      people={catalog.people}
    />
  );
}
