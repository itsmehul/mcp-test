import { desc, eq } from "drizzle-orm";
import { SIGNUP_CREDITS } from "./constants";
import { creditAccounts, creditLedger } from "./schema";
import { db } from "../records/client";

// =========================================================================
// #region 1. ENTRY POINT
// Open an account, spend a query, or put a credit back
// =========================================================================

export function ensureCreditAccount(userId: string) {
  const inserted = db
    .insert(creditAccounts)
    .values({
      userId,
      balance: SIGNUP_CREDITS,
      updatedAt: new Date(),
    })
    .onConflictDoNothing()
    .run();

  if (inserted.changes > 0) {
    db.insert(creditLedger)
      .values({
        id: crypto.randomUUID(),
        userId,
        delta: SIGNUP_CREDITS,
        balanceAfter: SIGNUP_CREDITS,
        reason: "signup",
        tool: null,
        createdAt: new Date(),
      })
      .run();
  }

  return readAccount(userId);
}

export function spendCredits(userId: string, cost: number, tool: string) {
  ensureCreditAccount(userId);
  return db.transaction((tx) => {
    const account = tx
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .get();
    const balance = account?.balance ?? 0;
    if (!account || balance < cost) {
      return { ok: false as const, balance };
    }
    const nextBalance = balance - cost;
    tx.update(creditAccounts)
      .set({ balance: nextBalance, updatedAt: new Date() })
      .where(eq(creditAccounts.userId, userId))
      .run();
    tx.insert(creditLedger)
      .values({
        id: crypto.randomUUID(),
        userId,
        delta: -cost,
        balanceAfter: nextBalance,
        reason: "query",
        tool,
        createdAt: new Date(),
      })
      .run();
    return { ok: true as const, balance: nextBalance };
  });
}

export function refundCredits(userId: string, cost: number, tool: string) {
  return db.transaction((tx) => {
    const account = tx
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .get();
    const balance = account?.balance ?? 0;
    const nextBalance = balance + cost;
    if (account) {
      tx.update(creditAccounts)
        .set({ balance: nextBalance, updatedAt: new Date() })
        .where(eq(creditAccounts.userId, userId))
        .run();
    }
    tx.insert(creditLedger)
      .values({
        id: crypto.randomUUID(),
        userId,
        delta: cost,
        balanceAfter: nextBalance,
        reason: "refund",
        tool,
        createdAt: new Date(),
      })
      .run();
    return { balance: nextBalance };
  });
}

export function topUpCredits(userId: string, credits: number) {
  ensureCreditAccount(userId);
  return db.transaction((tx) => {
    const account = tx
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .get();
    const balance = account?.balance ?? 0;
    const nextBalance = balance + credits;
    if (account) {
      tx.update(creditAccounts)
        .set({ balance: nextBalance, updatedAt: new Date() })
        .where(eq(creditAccounts.userId, userId))
        .run();
    }
    tx.insert(creditLedger)
      .values({
        id: crypto.randomUUID(),
        userId,
        delta: credits,
        balanceAfter: nextBalance,
        reason: "topup",
        tool: null,
        createdAt: new Date(),
      })
      .run();
    return { balance: nextBalance };
  });
}

export function listLedger(userId: string, limit = 12) {
  return db
    .select()
    .from(creditLedger)
    .where(eq(creditLedger.userId, userId))
    .orderBy(desc(creditLedger.createdAt))
    .limit(limit)
    .all();
}

// #endregion

// =========================================================================
// #region 2. ACCOUNT READ
// Balance after provision
// =========================================================================

function readAccount(userId: string) {
  const account = db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.userId, userId))
    .get();
  if (!account) {
    throw new Error("Credit account was not created.");
  }
  return account;
}

// #endregion
