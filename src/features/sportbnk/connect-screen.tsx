import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CopyBlock } from "@/features/credits/copy-block";
import { cn } from "@/lib/utils";

export function ConnectScreen({ mcpUrl }: { mcpUrl: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-8 pb-10">
      <div>
        <p className="text-eyebrow text-muted-foreground">Connect</p>
        <h1 className="mt-2 font-heading text-display-md">Endpoint</h1>
        <p className="mt-3 text-muted-foreground">
          The catalog holds fictional contacts at real clubs, leagues, and brands.
        </p>
      </div>

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>MCP URL</CardTitle>
          <CardDescription>Send a key from the Keys page as a bearer token.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 px-5 py-5">
          <CopyBlock label="HTTP endpoint" value={mcpUrl} />
          <div className="flex justify-end">
            <Link href="/keys" className={cn(buttonVariants())}>
              Create a key
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
