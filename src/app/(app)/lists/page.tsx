import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/server";
import { ListsScreen } from "@/features/sportbnk/lists-screen";
import { listSavedLists } from "@/features/sportbnk/saved-lists";

export const instant = false;

export const metadata: Metadata = { title: "Lists" };

export default async function ListsPage() {
  await connection();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/sign-in");

  const saved = await listSavedLists(session.user.id);

  return <ListsScreen saved={saved} />;
}
