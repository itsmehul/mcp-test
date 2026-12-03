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
      <main className="min-w-0 flex-1 px-6 py-8 sm:px-10 sm:py-10">{children}</main>
    </div>
  );
}
