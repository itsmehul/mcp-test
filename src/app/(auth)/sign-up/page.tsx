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
import { SignUpForm } from "@/features/auth/sign-up-form";
import { SIGNUP_CREDITS } from "@/features/credits/constants";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  const session = await currentSession();
  if (session) redirect("/credits");

  return (
    <Card className="mt-6 w-full max-w-md gap-0 py-0 hover:border-border hover:bg-card">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle>Create account</CardTitle>
        <CardDescription>
          Email and password. You start with {SIGNUP_CREDITS} credits.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-5 py-5">
        <SignUpForm />
        <p className="mt-5 text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/sign-in" className="font-medium text-foreground">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
