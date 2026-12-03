"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createApiKeyAction } from "../auth/key-actions";
import { ClientConfig } from "./client-config";

export function KeyForm({ mcpUrl }: { mcpUrl: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "");
    setPending(true);
    setError(null);
    const result = await createApiKeyAction(name);
    setPending(false);
    if ("error" in result && result.error) {
      setError(result.error);
      return;
    }
    if ("key" in result && result.key) {
      setSecret(result.key);
      form.reset();
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="key-name">Key name</Label>
          <Input id="key-name" name="name" placeholder="Laptop" required maxLength={64} />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create key"}
          </Button>
        </div>
      </form>
      {secret ? (
        <p className="text-sm text-muted-foreground">
          Copy this key now. It is stored hashed, so this screen will not show it again.
        </p>
      ) : null}
      <ClientConfig mcpUrl={mcpUrl} apiKey={secret} />
    </div>
  );
}
