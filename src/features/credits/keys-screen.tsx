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
import { revokeApiKeyFormAction } from "../auth/key-actions";
import { KeyForm } from "./key-form";

export type KeyRow = {
  id: string;
  name: string;
  start: string;
  createdAt: string;
};

export function KeysScreen({ keys, mcpUrl }: { keys: KeyRow[]; mcpUrl: string }) {
  return (
    <div className="flex flex-col gap-8 pb-8">
      <div>
        <p className="text-sm tracking-[0.16em] text-muted-foreground uppercase">Keys</p>
        <h1 className="font-heading text-5xl tracking-tight">API keys</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          MCP clients send the key as a bearer token.
        </p>
      </div>

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>Issued keys</CardTitle>
          <CardDescription>Revoke a key to stop that client.</CardDescription>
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

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}
