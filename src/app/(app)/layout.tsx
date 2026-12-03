import { connection } from "next/server";
import { currentSession } from "@/features/auth/session";
import { Sidebar } from "@/features/shell/sidebar";

export const instant = false;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection();
  const session = await currentSession();

  return (
    <div className="flex min-h-svh flex-col sm:flex-row">
      <Sidebar email={session?.user.email} />
      <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-6 py-8 sm:px-12 sm:py-12">{children}</main>
    </div>
  );
}
