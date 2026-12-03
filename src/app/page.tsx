import Link from "next/link";
import { connection } from "next/server";
import { buttonVariants } from "@/components/ui/button";
import { currentSession } from "@/features/auth/session";
import { catalogStatus } from "@/features/breweries/query";
import { BREWERY_DATASET_NAME } from "@/features/breweries/source";
import { QUERY_CREDIT_COST, SIGNUP_CREDITS } from "@/features/credits/constants";
import { cn } from "cn";

export const instant = false;

const tools = [
  ["search_breweries", "Name, city, state, country, postal code, or type."],
  ["get_brewery", "One record by its catalog id."],
  ["summarize_breweries", "Counts by type, country, and state."],
  ["credit_balance", "Remaining credits. This call is free."],
];

export default async function HomePage() {
  await connection();
  const session = await currentSession();
  const catalog = catalogStatus();
  const mcpUrl = new URL("/api/mcp", process.env.BETTER_AUTH_URL ?? "http://localhost:3000").toString();

  return (
    <div className="flex flex-col gap-12 pb-10">
      <section className="max-w-2xl">
        <p className="text-sm tracking-[0.18em] text-muted-foreground uppercase">
          {BREWERY_DATASET_NAME}
        </p>
        <h1 className="mt-3 font-heading text-6xl leading-[0.95] tracking-tight sm:text-7xl">
          Ask the cellar.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
          A local catalog of breweries, queried over MCP. Sign up with email and password, take{" "}
          {SIGNUP_CREDITS} credits, and spend {QUERY_CREDIT_COST} on each lookup.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {session ? (
            <Link href="/account" className={cn(buttonVariants())}>
              Open account
            </Link>
          ) : (
            <Link href="/sign-up" className={cn(buttonVariants())}>
              Create account
            </Link>
          )}
          <a
            href="https://www.openbrewerydb.org/"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Dataset source
          </a>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Fact label="In SQLite" value={catalog.total.toLocaleString("en-US")} />
        <Fact label="Credits on signup" value={String(SIGNUP_CREDITS)} />
        <Fact label="Per query" value={String(QUERY_CREDIT_COST)} />
      </section>

      <section className="grid gap-8 sm:grid-cols-[1.2fr_0.8fr]">
        <div>
          <h2 className="font-heading text-3xl">Tools</h2>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {tools.map(([name, detail]) => (
              <li key={name} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <span className="font-mono text-sm">{name}</span>
                <span className="text-sm text-muted-foreground">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="font-heading text-3xl">Endpoint</h2>
          <p className="font-mono text-sm break-all">{mcpUrl}</p>
          <p className="text-sm leading-6 text-muted-foreground">
            {catalog.syncedAt
              ? `Last sync ${formatWhen(catalog.syncedAt)} UTC.`
              : "The catalog is empty until you sync it with pnpm cli."}{" "}
            Create a key on the account page and send it as a bearer token.
          </p>
        </div>
      </section>
    </div>
  );
}

function formatWhen(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(value);
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-foreground/30 pt-3">
      <p className="font-heading text-4xl">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
