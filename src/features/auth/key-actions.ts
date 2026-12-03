"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "./server";

export async function createApiKeyAction(name: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in first." };
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 64) {
    return { error: "Name the key with 1 to 64 characters." };
  }
  try {
    const created = await auth.api.createApiKey({
      body: { name: trimmed, userId: session.user.id },
      headers: await headers(),
    });
    revalidatePath("/account");
    return {
      key: created.key,
      start: created.start ?? created.key.slice(0, 8),
      name: created.name ?? trimmed,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create the key." };
  }
}

export async function revokeApiKeyFormAction(formData: FormData) {
  const keyId = String(formData.get("keyId") ?? "");
  await deleteApiKeyAction(keyId);
}

export async function deleteApiKeyAction(keyId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in first." };
  try {
    await auth.api.deleteApiKey({
      body: { keyId },
      headers: await headers(),
    });
    revalidatePath("/account");
    return { ok: true as const };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not revoke the key." };
  }
}
