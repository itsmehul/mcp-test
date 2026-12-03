"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "../auth/server";
import { createList } from "./query";

export async function saveFilteredListAction(input: {
  name: string;
  personIds: string[];
  organisationIds: string[];
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false as const, error: "Sign in first." };

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Name the list." };
  if (input.personIds.length + input.organisationIds.length === 0) {
    return { ok: false as const, error: "Nothing matches these filters." };
  }

  const result = await createList(session.user.id, name, input.organisationIds, input.personIds);
  if (!result.ok || !result.list) {
    return { ok: false as const, error: result.ok ? "Could not save the list." : result.error };
  }

  revalidatePath("/lists");
  return { ok: true as const, id: result.list.id };
}
