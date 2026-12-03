import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/features/auth/server";
import { ListDetailScreen } from "@/features/sportbnk/list-detail-screen";
import { revealedContacts } from "@/features/sportbnk/query";
import { getSavedList } from "@/features/sportbnk/saved-lists";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/lists/[id]">): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return { title: "List" };

  const result = await getSavedList(session.user.id, id);
  return { title: result.found ? result.list.name : "List" };
}

export default async function ListDetailPage({ params }: PageProps<"/lists/[id]">) {
  await connection();
  const { id } = await params;
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/sign-in");

  const result = await getSavedList(session.user.id, id);
  if (!result.found) notFound();

  const enrichment = Object.fromEntries(
    (
      await revealedContacts(
        session.user.id,
        result.list.people.map((person) => person.id),
      )
    ).map((contact) => [contact.id, { email: contact.email, phone: contact.phone }]),
  );

  return <ListDetailScreen list={result.list} enrichment={enrichment} />;
}
