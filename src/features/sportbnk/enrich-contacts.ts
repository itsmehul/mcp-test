"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "../auth/server";
import { refundCredits, spendCredits } from "../credits/charge";
import { REVEAL_CREDIT_COST } from "../credits/constants";
import { lookupContact, recordReveal } from "./query";

export async function enrichContactsAction(personIds: string[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false as const, error: "Sign in first.", contacts: [] };

  const unique = [...new Set(personIds)].slice(0, 100);
  const contacts: { id: string; email: string; phone: string }[] = [];

  for (const personId of unique) {
    const preview = await lookupContact(session.user.id, personId);
    if (!preview.found) continue;
    if (preview.alreadyRevealed) {
      contacts.push(contactFields(preview.contact));
      continue;
    }
    const charge = await spendCredits(session.user.id, REVEAL_CREDIT_COST, "reveal_contact");
    if (!charge.ok) {
      return {
        ok: false as const,
        error: "Not enough credits to enrich the rest.",
        contacts,
      };
    }
    try {
      await recordReveal(session.user.id, personId);
      contacts.push(contactFields(preview.contact));
    } catch (error) {
      await refundCredits(session.user.id, REVEAL_CREDIT_COST, "reveal_contact");
      const message = error instanceof Error ? error.message : "Enrichment failed.";
      return { ok: false as const, error: message, contacts };
    }
  }

  revalidatePath("/lists", "layout");
  return { ok: true as const, contacts };
}

function contactFields(contact: { id: string; email: string; phone: string }) {
  return { id: contact.id, email: contact.email, phone: contact.phone };
}
