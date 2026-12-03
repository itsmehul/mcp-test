import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { revokeApiKeyFormAction } from "../auth/key-actions";
import { QUERY_CREDIT_COST, SIGNUP_CREDITS } from "./constants";
import { KeyForm } from "./key-form";

export type LedgerRow = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  tool: string | null;
  createdAt: string;
};

export type KeyRow = {
  id: string;
  name: string;
  start: string;
  createdAt: string;
};

export function AccountScreen({
  name,
  balance,
  ledger,
  keys,
  catalogTotal,
  mcpUrl,
}: {
  name: string;
  balance: number;
  ledger: LedgerRow[];
  keys: KeyRow[];
  catalogTotal: number;
  mcpUrl: string;
}) {
  return (
    <div className="flex flex-col gap-8 pb-8">
      <div>
        <p className="text-sm tracking-[0.16em] text-muted-foreground uppercase">Account</p>
        <h1 className="font-heading text-5xl tracking-tight">{name}</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          New accounts start with {SIGNUP_CREDITS} credits. Each brewery query spends {QUERY_CREDIT_COST}.
          The catalog currently holds {catalogTotal.toLocaleString("en-US")} breweries.
        </p>
      </div>

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>Credits</CardTitle>
          <CardDescription>Opening grant, then one credit per MCP query.</CardDescription>
          <CardAction>
            <Badge>{balance} left</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="px-5 py-5">
          {ledger.length === 0 ? (
            <p className="text-sm text-muted-foreground">No credit activity yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>What</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{formatWhen(entry.createdAt)}</TableCell>
                    <TableCell>{ledgerLabel(entry)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                    </TableCell>
                    <TableCell className="text-right">{entry.balanceAfter}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>API keys</CardTitle>
          <CardDescription>MCP clients send the key as a bearer token.</CardDescription>
          <CardAction>
            <Badge variant="secondary">{keys.length}</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 px-5 py-5">
          {keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No keys yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {keys.map((key) => (
                <li key={key.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="space-y-0.5">
                    <p className="font-medium">{key.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {key.start} · {formatWhen(key.createdAt)}
                    </p>
                  </div>
                  <form action={revokeApiKeyFormAction}>
                    <input type="hidden" name="keyId" value={key.id} />
                    <Button type="submit" variant="outline" size="sm">
                      Revoke
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <KeyForm mcpUrl={mcpUrl} />
        </CardContent>
      </Card>
    </div>
  );
}

function ledgerLabel(entry: LedgerRow) {
  if (entry.reason === "signup") return "Opening grant";
  if (entry.reason === "refund") return `Refund ${entry.tool ?? "query"}`;
  return entry.tool ?? "Query";
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}
