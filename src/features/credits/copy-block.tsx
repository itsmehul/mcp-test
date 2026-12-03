"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyBlock({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <pre className="overflow-x-auto rounded-lg bg-background px-3 py-3 font-mono text-xs leading-5 text-ink-muted ring-1 ring-border">
        {value}
      </pre>
    </div>
  );
}
