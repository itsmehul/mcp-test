import { desc, eq } from "drizzle-orm";
import { SIGNUP_CREDITS } from "./constants";
import { creditAccounts, creditLedger } from "./schema";
import { db } from "../records/client";

// =========================================================================
// #region 1. ENTRY POINT
// Open an account, spend a query, or put a credit back
// =========================================================================

export async function ensureCreditAccount(userId: string) {
  const inserted = await db
    .insert(creditAccounts)
    .values({
      userId,
      balance: SIGNUP_CREDITS,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();

  if (inserted.rowsAffected > 0) {
    await db.insert(creditLedger).values({
      id: crypto.randomUUID(),
      userId,
      delta: SIGNUP_CREDITS,
      balanceAfter: SIGNUP_CREDITS,
      reason: "signup",
      tool: null,
      createdAt: new Date(),
    });
  }

  return readAccount(userId);
}

export async function spendCredits(userId: string, cost: number, tool: string) {
  await ensureCreditAccount(userId);
  return db.transaction(async (tx) => {
    const account = await one(tx.select().from(creditAccounts).where(eq(creditAccounts.userId, userId)));
    const balance = account?.balance ?? 0;
    if (!account || balance < cost) {
      return { ok: false as const, balance };
    }
    const nextBalance = balance - cost;
    await tx
      .update(creditAccounts)
      .set({ balance: nextBalance, updatedAt: new Date() })
      .where(eq(creditAccounts.userId, userId));
    await tx.insert(creditLedger).values({
      id: crypto.randomUUID(),
      userId,
      delta: -cost,
      balanceAfter: nextBalance,
      reason: "query",
      tool,
      createdAt: new Date(),
    });
    return { ok: true as const, balance: nextBalance };
  });
}

export async function refundCredits(userId: string, cost: number, tool: string) {
  return db.transaction(async (tx) => {
    const account = await one(tx.select().from(creditAccounts).where(eq(creditAccounts.userId, userId)));
    const balance = account?.balance ?? 0;
    const nextBalance = balance + cost;
    if (account) {
      await tx
        .update(creditAccounts)
        .set({ balance: nextBalance, updatedAt: new Date() })
        .where(eq(creditAccounts.userId, userId));
    }
    await tx.insert(creditLedger).values({
      id: crypto.randomUUID(),
      userId,
      delta: cost,
      balanceAfter: nextBalance,
      reason: "refund",
      tool,
      createdAt: new Date(),
    });
    return { balance: nextBalance };
  });
}

export async function topUpCredits(userId: string, credits: number) {
  await ensureCreditAccount(userId);
  return db.transaction(async (tx) => {
    const account = await one(tx.select().from(creditAccounts).where(eq(creditAccounts.userId, userId)));
    const balance = account?.balance ?? 0;
    const nextBalance = balance + credits;
    if (account) {
      await tx
        .update(creditAccounts)
        .set({ balance: nextBalance, updatedAt: new Date() })
        .where(eq(creditAccounts.userId, userId));
    }
    await tx.insert(creditLedger).values({
      id: crypto.randomUUID(),
      userId,
      delta: credits,
      balanceAfter: nextBalance,
      reason: "topup",
      tool: null,
      createdAt: new Date(),
    });
    return { balance: nextBalance };
  });
}

export async function listLedger(userId: string, limit = 12) {
  return db
    .select()
    .from(creditLedger)
    .where(eq(creditLedger.userId, userId))
    .orderBy(desc(creditLedger.createdAt))
    .limit(limit);
}

// #endregion

// =========================================================================
// #region 2. ACCOUNT READ
// Balance after provision
// =========================================================================

async function readAccount(userId: string) {
  const account = await one(db.select().from(creditAccounts).where(eq(creditAccounts.userId, userId)));
  if (!account) {
    throw new Error("Credit account was not created.");
  }
  return account;
}

async function one<T>(query: Promise<T[]>) {
  const rows = await query;
  return rows[0];
}

// #endregion
