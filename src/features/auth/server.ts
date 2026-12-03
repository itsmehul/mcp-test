import { apiKey } from "@better-auth/api-key";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { ensureCreditAccount } from "../credits/charge";
import { db } from "../records/client";
import { account, apikey, session, user, verification } from "./schema";

const authSchema = { user, session, account, verification, apikey };

export const auth = betterAuth({
  appName: "Sportbnk",
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            void ensureCreditAccount(user.id);
          } catch (error) {
            console.error("Could not provision credits during signup", error);
          }
        },
      },
    },
  },
  plugins: [
    apiKey({
      defaultPrefix: "sport_",
      requireName: true,
      rateLimit: { enabled: false },
      keyExpiration: { defaultExpiresIn: null },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
