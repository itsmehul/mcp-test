import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/server";
import { catalogStatus } from "@/features/breweries/query";
import { AccountScreen } from "@/features/credits/account-screen";
import { ensureCreditAccount, listLedger } from "@/features/credits/charge";
import { headers } from "next/headers";

export const instant = false;

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  await connection();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/sign-in");

  const account = ensureCreditAccount(session.user.id);
  const ledger = listLedger(session.user.id);
  const listed = await auth.api.listApiKeys({
    headers: requestHeaders,
    query: { sortBy: "createdAt", sortDirection: "desc" },
  });
  const catalog = catalogStatus();
  const mcpUrl = new URL("/api/mcp", process.env.BETTER_AUTH_URL ?? "http://localhost:3000").toString();

  return (
    <AccountScreen
      name={session.user.name}
      balance={account.balance}
      catalogTotal={catalog.total}
      mcpUrl={mcpUrl}
      ledger={ledger.map((entry) => ({
        id: entry.id,
        delta: entry.delta,
        balanceAfter: entry.balanceAfter,
        reason: entry.reason,
        tool: entry.tool,
        createdAt: toIso(entry.createdAt),
      }))}
      keys={listed.apiKeys.map((key) => ({
        id: key.id,
        name: key.name ?? "Untitled",
        start: key.start ?? "brew_",
        createdAt: toIso(key.createdAt),
      }))}
    />
  );
}

function toIso(value: Date | number | string) {
  return new Date(value).toISOString();
}
