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
import {
  catalogStatus,
  getBrewery,
  searchBreweries,
  summarizeBreweries,
  type BreweryFilters,
} from "../breweries/query";
import { BREWERY_TYPES } from "../breweries/source";
import { QUERY_CREDIT_COST } from "../credits/constants";
import { ensureCreditAccount, refundCredits, spendCredits } from "../credits/charge";

type ToolText = {
  content: [{ type: "text"; text: string }];
  isError?: boolean;
};

const filtersSchema = {
  name: z.string().max(80).optional().describe("Partial brewery name"),
  city: z.string().max(80).optional().describe("Partial city name"),
  state: z.string().max(80).optional().describe("Partial state or province"),
  country: z.string().max(80).optional().describe("Partial country name"),
  postalCode: z.string().max(20).optional().describe("Partial postal code"),
  breweryType: z.enum(BREWERY_TYPES).optional().describe("Exact brewery type"),
};

const handler = createMcpHandler(
  ({ authInfo }) => {
    const server = new McpServer({
      name: "cellar-index",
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
    scopes: ["breweries:read"],
    extra: { userId: verified.key.referenceId },
  };
  return handler.fetch(request, { authInfo });
}

// #endregion

// =========================================================================
// #region 2. TOOLS
// Queries spend one credit. The balance check is free
// =========================================================================

function registerTools(server: McpServer, userId: string) {
  server.registerTool(
    "search_breweries",
    {
      title: "Search breweries",
      description: `Search the local Open Brewery DB catalog. Costs ${QUERY_CREDIT_COST} credit. At most 25 rows per call.`,
      inputSchema: z.object({
        ...filtersSchema,
        page: z.number().int().min(1).max(400).optional().describe("Page number, starting at 1"),
        limit: z.number().int().min(1).max(25).optional().describe("Rows to return, max 25"),
      }),
    },
    async (input) =>
      paid(userId, "search_breweries", () => {
        const limit = input.limit ?? 20;
        const page = input.page ?? 1;
        return searchBreweries(filtersFrom(input), limit, (page - 1) * limit);
      }),
  );

  server.registerTool(
    "get_brewery",
    {
      title: "Get brewery",
      description: `Read one brewery by its Open Brewery DB id. Costs ${QUERY_CREDIT_COST} credit.`,
      inputSchema: z.object({
        id: z.string().min(1).max(80).describe("Brewery id"),
      }),
    },
    async ({ id }) =>
      paid(userId, "get_brewery", () => {
        const brewery = getBrewery(id);
        if (!brewery) return { found: false, id };
        return { found: true, brewery };
      }),
  );

  server.registerTool(
    "summarize_breweries",
    {
      title: "Summarize breweries",
      description: `Count breweries and group them by type, country, and state. Costs ${QUERY_CREDIT_COST} credit.`,
      inputSchema: z.object(filtersSchema),
    },
    async (input) =>
      paid(userId, "summarize_breweries", () => summarizeBreweries(filtersFrom(input))),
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
        queryCost: QUERY_CREDIT_COST,
      });
    },
  );
}

async function paid(
  userId: string,
  tool: string,
  run: () => unknown,
): Promise<ToolText> {
  if (catalogStatus().total === 0) {
    return jsonResult(
      { error: "The brewery catalog is empty. Sync it from the project with pnpm cli." },
      true,
    );
  }
  const charge = spendCredits(userId, QUERY_CREDIT_COST, tool);
  if (!charge.ok) {
    return jsonResult(
      { error: "Not enough credits.", balance: charge.balance, cost: QUERY_CREDIT_COST },
      true,
    );
  }
  try {
    const data = await run();
    return jsonResult({ creditsRemaining: charge.balance, result: data });
  } catch (error) {
    const refund = refundCredits(userId, QUERY_CREDIT_COST, tool);
    const message = error instanceof Error ? error.message : "Query failed.";
    return jsonResult({ error: message, creditsRemaining: refund.balance }, true);
  }
}

function filtersFrom(input: BreweryFilters): BreweryFilters {
  return {
    name: input.name,
    city: input.city,
    state: input.state,
    country: input.country,
    postalCode: input.postalCode,
    breweryType: input.breweryType,
  };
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
      "www-authenticate": 'Bearer realm="cellar-index"',
    },
  });
}

// #endregion
