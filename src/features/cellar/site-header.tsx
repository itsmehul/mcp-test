import Link from "next/link";
import { SignOutButton } from "../auth/sign-out-button";

export function SiteHeader({ email }: { email?: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-8">
      <Link href="/" className="font-heading text-3xl tracking-tight">
        Cellar Index
      </Link>
      <nav className="flex items-center gap-3 text-sm">
        {email ? (
          <>
            <Link href="/account" className="font-medium">
              {email}
            </Link>
            <SignOutButton />
          </>
        ) : (
          <>
            <Link href="/sign-in" className="font-medium">
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-primary px-2.5 py-1.5 font-medium text-primary-foreground"
            >
              Create account
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
