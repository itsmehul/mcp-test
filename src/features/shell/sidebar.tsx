"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { cn } from "@/lib/utils";
import { accountRoutes, productRoutes, type AppRoute } from "./routes";

export function Sidebar({ email }: { email?: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-border bg-background px-5 py-5 sm:sticky sm:top-0 sm:h-svh sm:w-60 sm:border-r sm:border-b-0 sm:px-3">
      <Link href="/" className="flex items-center gap-2 px-2 text-sm font-semibold tracking-[-0.2px]">
        <span aria-hidden="true" className="size-4 rounded-[4px] bg-primary" />
        Sportbnk
      </Link>

      <nav className="mt-8 flex flex-1 flex-col gap-6">
        <RouteGroup label="Product" routes={productRoutes} pathname={pathname} />
        {email ? <RouteGroup label="Account" routes={accountRoutes} pathname={pathname} /> : null}
      </nav>

      <div className="mt-8 flex flex-col gap-2 px-2 text-sm">
        {email ? (
          <>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
            <SignOutButton />
          </>
        ) : (
          <>
            <Link href="/sign-in" className={cn(buttonVariants({ variant: "outline" }))}>
              Sign in
            </Link>
            <Link href="/sign-up" className={cn(buttonVariants())}>
              Create account
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}

function RouteGroup({
  label,
  routes,
  pathname,
}: {
  label: string;
  routes: AppRoute[];
  pathname: string;
}) {
  return (
    <div>
      <p className="px-2 text-xs font-medium text-ink-tertiary">{label}</p>
      <ul className="mt-1.5 flex flex-col gap-px">
        {routes.map((route) => {
          const active =
            route.href === "/"
              ? pathname === "/"
              : pathname === route.href || pathname.startsWith(`${route.href}/`);
          return (
            <li key={route.href}>
              <Link
                href={route.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "w-full justify-start px-2 font-normal",
                  active ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                {route.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
