import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SIGNUP_CREDITS, REVEAL_CREDIT_COST } from "@/features/credits/constants";
import { cn } from "cn";

export function CatalogScreen({
  signedIn,
  organisations,
  people,
}: {
  signedIn: boolean;
  organisations: number;
  people: number;
}) {
  return (
    <div className="flex flex-col gap-12 pb-10">
      <section className="max-w-2xl">
        <p className="text-sm tracking-[0.18em] text-muted-foreground uppercase">Catalog</p>
        <h1 className="mt-3 font-heading text-6xl leading-[0.95] tracking-tight sm:text-7xl">
          Sportbnk
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
          Search sports organisations and people over MCP. Sign up with email and password, take{" "}
          {SIGNUP_CREDITS} credits, and spend {REVEAL_CREDIT_COST} when a contact is revealed.
        </p>
        <div className="mt-8">
          <Link href={signedIn ? "/credits" : "/sign-up"} className={cn(buttonVariants())}>
            {signedIn ? "Open credits" : "Create account"}
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Fact label="Organisations" value={organisations.toLocaleString("en-US")} />
        <Fact label="People" value={people.toLocaleString("en-US")} />
        <Fact label="Credits per reveal" value={String(REVEAL_CREDIT_COST)} />
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-foreground/30 pt-3">
      <p className="font-heading text-4xl">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
