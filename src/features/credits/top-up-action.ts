"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "../auth/server";
import { TOP_UP_PACKS } from "./constants";
import { topUpCredits } from "./charge";

export async function mockTopUpAction(packId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in first." };

  const pack = TOP_UP_PACKS.find((item) => item.id === packId);
  if (!pack) return { error: "That pack is not available." };

  await topUpCredits(session.user.id, pack.credits);
  revalidatePath("/credits");
  return { ok: true as const, credits: pack.credits };
}
