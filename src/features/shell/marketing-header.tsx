import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { marketingRoutes } from "./routes";

export function MarketingHeader({ email }: { email?: string }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 sm:px-10">
      <div className="flex items-center gap-8">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-[-0.2px]">
          <span aria-hidden="true" className="size-4 rounded-[4px] bg-primary" />
          Sportbnk
        </Link>
        <nav className="flex items-center gap-1">
          {marketingRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className={cn(buttonVariants({ variant: "ghost" }), "px-2 font-normal text-muted-foreground")}
            >
              {route.label}
            </Link>
          ))}
        </nav>
      </div>
      {email ? (
        <Link href="/lists" className={cn(buttonVariants({ variant: "outline" }))}>
          Open lists
        </Link>
      ) : (
        <div className="flex items-center gap-2">
          <Link href="/sign-in" className={cn(buttonVariants({ variant: "ghost" }))}>
            Sign in
          </Link>
          <Link href="/sign-up" className={cn(buttonVariants())}>
            Create account
          </Link>
        </div>
      )}
    </header>
  );
}
