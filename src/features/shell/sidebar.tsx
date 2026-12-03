"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { cn } from "cn";
import { accountRoutes, productRoutes, type AppRoute } from "./routes";

export function Sidebar({ email }: { email?: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-border bg-card/80 px-5 py-6 sm:h-svh sm:w-56 sm:border-r sm:border-b-0 sm:px-4">
      <Link href="/" className="font-heading text-3xl tracking-tight">
        Sportbnk
      </Link>
      <p className="mt-1 text-xs tracking-[0.16em] text-muted-foreground uppercase">Sales intelligence</p>

      <nav className="mt-8 flex flex-1 flex-col gap-6">
        <RouteGroup label="Product" routes={productRoutes} pathname={pathname} />
        {email ? <RouteGroup label="Account" routes={accountRoutes} pathname={pathname} /> : null}
      </nav>

      <div className="mt-8 flex flex-col gap-3 text-sm">
        {email ? (
          <>
            <p className="truncate font-medium">{email}</p>
            <SignOutButton />
          </>
        ) : (
          <>
            <Link href="/sign-in" className="font-medium">
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-primary px-2.5 py-1.5 text-center font-medium text-primary-foreground"
            >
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
      <p className="px-2 text-xs tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <ul className="mt-2 flex flex-col gap-0.5">
        {routes.map((route) => {
          const active = pathname === route.href;
          return (
            <li key={route.href}>
              <Link
                href={route.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-2 py-1.5",
                  active ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground",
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
