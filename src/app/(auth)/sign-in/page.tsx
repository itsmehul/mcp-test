import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { currentSession } from "@/features/auth/session";
import { SignInForm } from "@/features/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  const session = await currentSession();
  if (session) redirect("/credits");

  return (
    <Card className="mt-6 w-full max-w-md gap-0 py-0 hover:border-border hover:bg-card">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Use the email and password for this Sportbnk account.</CardDescription>
      </CardHeader>
      <CardContent className="px-5 py-5">
        <SignInForm />
        <p className="mt-5 text-sm text-muted-foreground">
          No account yet?{" "}
          <Link href="/sign-up" className="font-medium text-foreground">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
