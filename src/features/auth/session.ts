import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "./server";

export const currentSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});
