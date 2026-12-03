import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/features/auth/server";

const handler = toNextJsHandler(auth);

export const { GET, POST } = handler;
