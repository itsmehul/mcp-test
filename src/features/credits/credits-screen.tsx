import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import { REVEAL_CREDIT_COST, SIGNUP_CREDITS } from "./constants";
import { TopUpCard } from "./top-up-card";

export type LedgerRow = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  tool: string | null;
  createdAt: string;
};

export function CreditsScreen({
  name,
  balance,
  ledger,
}: {
  name: string;
  balance: number;
  ledger: LedgerRow[];
}) {
  return (
    <div className="flex flex-col gap-8 pb-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Credits</p>
        <h1 className="mt-2 font-heading text-display-md">{name}</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          New accounts start with {SIGNUP_CREDITS} credits. Credits are spent when a contact is
          revealed ({REVEAL_CREDIT_COST} each).
        </p>
      </div>

      <TopUpCard />

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>Ledger</CardTitle>
          <CardDescription>Opening grant, then {REVEAL_CREDIT_COST} credits per contact reveal.</CardDescription>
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
                    <TableCell
                      className={cn(
                        "text-right font-mono font-medium",
                        entry.delta > 0 ? "text-success" : "text-foreground",
                      )}
                    >
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">
                      {entry.balanceAfter}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ledgerLabel(entry: LedgerRow) {
  if (entry.reason === "signup") return "Opening grant";
  if (entry.reason === "topup") return "Top up";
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
