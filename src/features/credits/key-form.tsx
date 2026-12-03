"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createApiKeyAction } from "../auth/key-actions";
import { AgentLogos, ClientConfig } from "./client-config";

export function KeyForm({ mcpUrl }: { mcpUrl: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [connecting, setConnecting] = useState(false);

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
      setCreating(false);
      setConnecting(true);
      form.reset();
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {creating ? (
        <form className="space-y-5" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="key-name">Key name</Label>
            <Input id="key-name" name="name" placeholder="Laptop" required maxLength={64} autoFocus />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setCreating(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create key"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex justify-end">
          <Button type="button" onClick={() => setCreating(true)}>
            Create key
          </Button>
        </div>
      )}
      {secret ? <NewKey key={secret} secret={secret} /> : null}
      <div className="flex flex-col gap-5">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            aria-expanded={connecting}
            onClick={() => setConnecting((open) => !open)}
          >
            {connecting ? "Hide connection" : <><AgentLogos />Connect an agent</>}
          </Button>
        </div>
        {connecting ? <ClientConfig mcpUrl={mcpUrl} apiKey={secret} /> : null}
      </div>
    </div>
  );
}

function NewKey({ secret }: { secret: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <Alert className="gap-3 px-4 py-4">
      <div className="space-y-0.5">
        <AlertTitle>Copy your new key</AlertTitle>
        <AlertDescription>
          It is stored hashed, so it will not be shown again after you leave or refresh this page.
        </AlertDescription>
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="New API key"
          readOnly
          value={secret}
          className="font-mono text-xs"
          onFocus={(event) => event.currentTarget.select()}
        />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(secret);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy key"}
        </Button>
      </div>
    </Alert>
  );
}
