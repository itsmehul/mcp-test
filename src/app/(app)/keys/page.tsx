import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/server";
import { KeysScreen } from "@/features/credits/keys-screen";
import { mcpUrl } from "@/features/sportbnk/mcp-url";

export const instant = false;

export const metadata: Metadata = { title: "Keys" };

export default async function KeysPage() {
  await connection();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/sign-in");

  const listed = await auth.api.listApiKeys({
    headers: requestHeaders,
    query: { sortBy: "createdAt", sortDirection: "desc" },
  });

  return (
    <KeysScreen
      mcpUrl={mcpUrl()}
      keys={listed.apiKeys.map((key) => ({
        id: key.id,
        name: key.name ?? "Untitled",
        start: key.start ?? "sport_",
        createdAt: new Date(key.createdAt).toISOString(),
      }))}
    />
  );
}
