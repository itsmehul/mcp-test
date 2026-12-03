import { connection } from "next/server";
import { currentSession } from "@/features/auth/session";
import { MarketingHeader } from "@/features/shell/marketing-header";

export const instant = false;

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  await connection();
  const session = await currentSession();

  return (
    <div className="flex min-h-svh flex-col">
      <MarketingHeader email={session?.user.email} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12 sm:px-12 sm:py-16">{children}</main>
    </div>
  );
}
