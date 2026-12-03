"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TOP_UP_PACKS } from "./constants";
import { mockTopUpAction } from "./top-up-action";

export function TopUpCard() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function buy(packId: string) {
    setMessage(null);
    setError(null);
    start(async () => {
      const result = await mockTopUpAction(packId);
      if ("error" in result && result.error) {
        setError(result.error);
        return;
      }
      if ("credits" in result) {
        setMessage(`Added ${result.credits} credits. No card was charged.`);
      }
    });
  }

  return (
    <Card className="gap-0 py-0 hover:border-border hover:bg-card">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle>Top up</CardTitle>
        <CardDescription>Mock checkout. Credits land on the ledger immediately.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-5 py-5">
        <div className="grid gap-3 sm:grid-cols-3">
          {TOP_UP_PACKS.map((pack) => (
            <div key={pack.id} className="flex flex-col gap-3 rounded-lg border border-border px-4 py-4">
              <div>
                <p className="font-heading text-lg">{pack.credits} credits</p>
                <p className="text-sm text-muted-foreground">{pack.price}</p>
              </div>
              <Button type="button" disabled={pending} onClick={() => buy(pack.id)}>
                Add credits
              </Button>
            </div>
          ))}
        </div>
        {message ? <p className="text-sm text-success">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
