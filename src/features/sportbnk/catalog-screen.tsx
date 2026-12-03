import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SIGNUP_CREDITS, REVEAL_CREDIT_COST } from "@/features/credits/constants";
import { cn } from "@/lib/utils";

export function CatalogScreen({
  organisations,
  people,
}: {
  organisations: number;
  people: number;
}) {
  return (
    <div className="flex flex-col gap-16 pb-10">
      <section className="max-w-2xl">
        <p className="text-eyebrow text-muted-foreground">Catalog</p>
        <h1 className="mt-3 font-heading text-display-lg sm:text-display-xl">Sportbnk</h1>
        <p className="mt-6 max-w-xl text-body-lg text-muted-foreground">
          Search sports organisations and people over MCP. New accounts start with {SIGNUP_CREDITS}{" "}
          credits. Revealing a contact spends {REVEAL_CREDIT_COST}.
        </p>
        <div className="mt-8">
          <Link href="/tools" className={cn(buttonVariants({ variant: "secondary" }))}>
            View tools
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Fact label="Organisations" value={organisations.toLocaleString("en-US")} />
        <Fact label="People" value={people.toLocaleString("en-US")} />
        <Fact label="Credits per reveal" value={String(REVEAL_CREDIT_COST)} />
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-1 px-6 py-6">
        <p className="font-heading text-headline">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
