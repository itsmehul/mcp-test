import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
  type AuthInfo,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import { auth } from "../auth/server";
import { REVEAL_CREDIT_COST } from "../credits/constants";
import { ensureCreditAccount, refundCredits, spendCredits } from "../credits/charge";
import {
  catalogStatus,
  createList,
  getList,
  lookupContact,
  recordReveal,
  searchOrganisations,
  searchPeople,
  updateList,
} from "../sportbnk/query";
import { ORG_KINDS } from "../sportbnk/schema";

type ToolText = {
  content: [{ type: "text"; text: string }];
  isError?: boolean;
};

const handler = createMcpHandler(
  ({ authInfo }) => {
    const server = new McpServer({
      name: "sportbnk",
      version: "1.0.0",
    });
    const userId = userIdFrom(authInfo);
    registerTools(server, userId);
    return server;
  },
  { responseMode: "json" },
);

// =========================================================================
// #region 1. ENTRY POINT
// Check the host, require an API key, then serve MCP
// =========================================================================

export async function handleMcpRequest(request: Request) {
  const allowed = allowedHostnames();
  const rejected =
    hostHeaderValidationResponse(request, allowed) ??
    originValidationResponse(request, allowed);
  if (rejected) return rejected;

  const key = readApiKey(request);
  if (!key) return unauthorized("Send Authorization: Bearer <api key>.");

  const verified = await auth.api.verifyApiKey({ body: { key } });
  if (!verified.valid || !verified.key) {
    return unauthorized("Invalid API key.");
  }

  const authInfo: AuthInfo = {
    token: key,
    clientId: verified.key.referenceId,
    scopes: ["sportbnk:read"],
    extra: { userId: verified.key.referenceId },
  };
  return handler.fetch(request, { authInfo });
}

// #endregion

// =========================================================================
// #region 2. TOOLS
// Search and lists are free. Revealing a contact spends credits
// =========================================================================

function registerTools(server: McpServer, userId: string) {
  server.registerTool(
    "search_organisations",
    {
      title: "Search organisations",
      description:
        "Search clubs, leagues, federations, agencies, and brands by name, sport, league, country, region, or kind. Free. At most 25 rows.",
      inputSchema: z.object({
        name: z.string().max(80).optional().describe("Partial organisation name"),
        sport: z.string().max(40).optional().describe("Partial sport, such as football or tennis"),
        league: z.string().max(80).optional().describe("Partial league name"),
        country: z.string().max(80).optional().describe("Partial country name"),
        region: z.string().max(40).optional().describe("Partial region, such as Europe"),
        kind: z.enum(ORG_KINDS).optional().describe("Organisation kind"),
        page: z.number().int().min(1).max(40).optional().describe("Page number, starting at 1"),
        limit: z.number().int().min(1).max(25).optional().describe("Rows to return, max 25"),
      }),
    },
    async (input) => {
      const limit = input.limit ?? 20;
      const page = input.page ?? 1;
      return jsonResult(
        searchOrganisations(
          {
            name: input.name,
            sport: input.sport,
            league: input.league,
            country: input.country,
            region: input.region,
            kind: input.kind,
          },
          limit,
          (page - 1) * limit,
        ),
      );
    },
  );

  server.registerTool(
    "search_people",
    {
      title: "Search people",
      description:
        "Search people by name, sport, league, region, role, or organisation. Returns role and organisation. Email and phone stay hidden until reveal_contact. Free. At most 25 rows.",
      inputSchema: z.object({
        name: z.string().max(80).optional().describe("Partial person name"),
        sport: z.string().max(40).optional().describe("Partial sport"),
        league: z.string().max(80).optional().describe("Partial league"),
        region: z.string().max(40).optional().describe("Partial region"),
        role: z.string().max(80).optional().describe("Partial role, such as partnerships"),
        organisation: z.string().max(80).optional().describe("Partial organisation name"),
        page: z.number().int().min(1).max(40).optional().describe("Page number, starting at 1"),
        limit: z.number().int().min(1).max(25).optional().describe("Rows to return, max 25"),
      }),
    },
    async (input) => {
      const limit = input.limit ?? 20;
      const page = input.page ?? 1;
      return jsonResult(
        searchPeople(
          {
            name: input.name,
            sport: input.sport,
            league: input.league,
            region: input.region,
            role: input.role,
            organisation: input.organisation,
          },
          limit,
          (page - 1) * limit,
        ),
      );
    },
  );

  server.registerTool(
    "create_list",
    {
      title: "Create list",
      description: "Create a named list and optionally add organisation or person ids. Free.",
      inputSchema: z.object({
        name: z.string().min(1).max(80).describe("List name"),
        organisationIds: z.array(z.string().min(1).max(80)).max(50).optional(),
        personIds: z.array(z.string().min(1).max(80)).max(50).optional(),
      }),
    },
    async (input) => {
      const result = createList(userId, input.name, input.organisationIds, input.personIds);
      return jsonResult(result, !result.ok);
    },
  );

  server.registerTool(
    "update_list",
    {
      title: "Update list",
      description: "Rename a list you own, or add and remove organisation and person ids. Free.",
      inputSchema: z.object({
        id: z.string().min(1).max(80).describe("List id"),
        name: z.string().min(1).max(80).optional().describe("Replacement name"),
        addOrganisationIds: z.array(z.string().min(1).max(80)).max(50).optional(),
        addPersonIds: z.array(z.string().min(1).max(80)).max(50).optional(),
        removeOrganisationIds: z.array(z.string().min(1).max(80)).max(50).optional(),
        removePersonIds: z.array(z.string().min(1).max(80)).max(50).optional(),
      }),
    },
    async (input) => {
      const result = updateList(userId, input.id, input);
      return jsonResult(result, !result.ok);
    },
  );

  server.registerTool(
    "get_list",
    {
      title: "Get list",
      description: "Read one of your lists and its members. Contact details stay hidden. Free.",
      inputSchema: z.object({
        id: z.string().min(1).max(80).describe("List id"),
      }),
    },
    async ({ id }) => {
      const result = getList(userId, id);
      return jsonResult(result, !result.found);
    },
  );

  server.registerTool(
    "reveal_contact",
    {
      title: "Reveal contact",
      description: `Return a person's email and phone. Costs ${REVEAL_CREDIT_COST} credits. A person you have already revealed is returned again for free.`,
      inputSchema: z.object({
        personId: z.string().min(1).max(80).describe("Person id from search_people"),
      }),
    },
    async ({ personId }) => {
      if (catalogStatus().organisations === 0) {
        return jsonResult({ error: "The Sportbnk catalog is empty." }, true);
      }
      const preview = lookupContact(userId, personId);
      if (!preview.found) {
        return jsonResult({ found: false, id: personId }, true);
      }
      if (preview.alreadyRevealed) {
        return jsonResult({ charged: false, contact: preview.contact });
      }
      const charge = spendCredits(userId, REVEAL_CREDIT_COST, "reveal_contact");
      if (!charge.ok) {
        return jsonResult(
          { error: "Not enough credits.", balance: charge.balance, cost: REVEAL_CREDIT_COST },
          true,
        );
      }
      try {
        recordReveal(userId, personId);
        return jsonResult({ charged: true, contact: preview.contact });
      } catch (error) {
        const refund = refundCredits(userId, REVEAL_CREDIT_COST, "reveal_contact");
        const message = error instanceof Error ? error.message : "Reveal failed.";
        return jsonResult({ error: message, creditsRemaining: refund.balance }, true);
      }
    },
  );

  server.registerTool(
    "credit_balance",
    {
      title: "Credit balance",
      description: "Read the signed-in account's remaining credits. This call is free.",
      inputSchema: z.object({}),
    },
    async () => {
      const account = ensureCreditAccount(userId);
      return jsonResult({
        balance: account.balance,
        revealCost: REVEAL_CREDIT_COST,
      });
    },
  );
}

function jsonResult(payload: unknown, isError = false): ToolText {
  return {
    isError,
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

// #endregion

// =========================================================================
// #region 3. REQUEST AUTH
// Bearer key, or x-api-key, against the account that owns it
// =========================================================================

function readApiKey(request: Request) {
  const authorization = request.headers.get("authorization");
  if (authorization?.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }
  const header = request.headers.get("x-api-key")?.trim();
  return header ? header : null;
}

function userIdFrom(authInfo: AuthInfo | undefined) {
  const userId = authInfo?.extra?.userId;
  if (typeof userId !== "string" || userId.length === 0) {
    throw new Error("MCP request is missing its user.");
  }
  return userId;
}

function allowedHostnames() {
  const names = new Set(localhostAllowedHostnames());
  const configured = process.env.BETTER_AUTH_URL;
  if (configured) {
    try {
      names.add(new URL(configured).hostname);
    } catch {
      // Ignore a malformed base URL and keep the localhost allowlist.
    }
  }
  return [...names];
}

function unauthorized(message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: {
      "content-type": "application/json",
      "www-authenticate": 'Bearer realm="sportbnk"',
    },
  });
}

// #endregion
