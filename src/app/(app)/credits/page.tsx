import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/server";
import { ensureCreditAccount, listLedger } from "@/features/credits/charge";
import { CreditsScreen } from "@/features/credits/credits-screen";

export const instant = false;

export const metadata: Metadata = { title: "Credits" };

export default async function CreditsPage() {
  await connection();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/sign-in");

  const account = await ensureCreditAccount(session.user.id);
  const ledger = await listLedger(session.user.id);

  return (
    <CreditsScreen
      name={session.user.name}
      balance={account.balance}
      ledger={ledger.map((entry) => ({
        id: entry.id,
        delta: entry.delta,
        balanceAfter: entry.balanceAfter,
        reason: entry.reason,
        tool: entry.tool,
        createdAt: new Date(entry.createdAt).toISOString(),
      }))}
    />
  );
}
