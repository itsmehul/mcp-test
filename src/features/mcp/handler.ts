import {
  createMcpHandler,
  hostHeaderValidationResponse,
  isLegacyRequest,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
  type AuthInfo,
  type ServerContext,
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
  pageMatchedPeople,
  previewPeople,
  previewPersonSearch,
  recordReveal,
  searchOrganisations,
  searchPeople,
  updateList,
} from "../sportbnk/query";
import { ORG_KINDS } from "../sportbnk/schema";
import {
  DEPARTMENTS,
  SENIORITY_LEVELS,
  filterOptions,
  leagueById,
  resolveEntities,
  resolveLeague,
  resolveRoleTaxonomy,
  taxonomyDocument,
  type Seniority,
} from "../sportbnk/taxonomy";
import { DISCOVERY_INSTRUCTIONS, installProgressiveDiscovery, registerDomainTool, type DomainTool } from "./discovery";
import { authorizeSearch, gateAnswerShape, requestStateOptions, type GateAnswers } from "./search-gate";
import { serveLegacySession } from "./sessions";

type ToolText = {
  content: [{ type: "text"; text: string }];
  isError?: boolean;
};

const modern = createMcpHandler(({ authInfo }) => buildServer(userIdFrom(authInfo)), { legacy: "reject" });

function buildServer(userId: string) {
  const server = new McpServer(
    {
      name: "sportbnk",
      version: "1.0.0",
    },
    { instructions: DISCOVERY_INSTRUCTIONS, requestState: requestStateOptions },
  );
  registerTools(server, userId);
  return server;
}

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
  const userId = verified.key.referenceId;
  if (await isLegacyRequest(request)) {
    return serveLegacySession(request, authInfo, userId, () => buildServer(userId));
  }
  return modern.fetch(request, { authInfo });
}

// #endregion

// =========================================================================
// #region 2. TOOLS
// The host searches the catalog, then calls one tool. Reveals spend credits
// =========================================================================

function registerTools(server: McpServer, userId: string) {
  const catalog: DomainTool[] = [];
  registerResolution(server, userId, catalog);
  registerDomainTool(
    server,
    catalog,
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
        await searchOrganisations(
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

  registerDomainTool(
    server,
    catalog,
    "search_people",
    {
      title: "Search people",
      description:
        "Search people by name, organisation, or role. Returns a masked preview first, then asks the user to run the full search, save a list, or decline. After the full search it asks whether to save that list. For league and role requests prefer preview_search. Email and phone stay hidden until reveal_contact. Free. At most 25 rows.",
      inputSchema: z.object({
        name: z.string().max(80).optional().describe("Partial person name"),
        sport: z.string().max(40).optional().describe("Partial sport"),
        league: z
          .string()
          .max(80)
          .optional()
          .describe("Canonical league name from resolve_league, such as EFL League One"),
        region: z.string().max(40).optional().describe("Partial region"),
        role: z.string().max(80).optional().describe("Partial job title. Prefer seniority and department."),
        seniority: z
          .enum(SENIORITY_LEVELS)
          .optional()
          .describe("One of C-Level, VP, Director, Head of, Manager. Decision-makers are C-Level, VP, Director, and Head of."),
        department: z
          .enum(DEPARTMENTS)
          .optional()
          .describe("Stored department. Commercial, partnerships, and sponsorship all map to Commercial & Sponsorship."),
        organisation: z.string().max(80).optional().describe("Partial organisation name"),
        page: z.number().int().min(1).max(40).optional().describe("Page number, starting at 1"),
        limit: z.number().int().min(1).max(25).optional().describe("Rows to return, max 25"),
        ...gateAnswerShape,
      }),
    },
    async (input, ctx) => {
      const limit = input.limit ?? 20;
      const page = input.page ?? 1;
      const filters = {
        name: input.name,
        sport: input.sport,
        league: input.league,
        region: input.region,
        role: input.role,
        seniority: input.seniority,
        department: input.department,
        organisation: input.organisation,
      };
      const preview = await previewPersonSearch(filters);
      if (preview.total === 0) return jsonResult({ status: "no_matches", filters });
      return authorizeSearch(
        userId,
        {
          tool: "search_people",
          filtersKey: JSON.stringify({ filters, limit, page }),
          question: `${preview.total} people match. Run the full search, save them as a list, or decline. A list needs a name.`,
          preview: { status: "preview", filters, total_matches: preview.total, sample: preview.sample },
          personIds: preview.personIds,
          runFull: () => searchPeople(filters, limit, (page - 1) * limit),
        },
        input,
        ctx,
        server,
      );
    },
  );

  registerDomainTool(
    server,
    catalog,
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
      const result = await createList(userId, input.name, input.organisationIds, input.personIds);
      return jsonResult(result, !result.ok);
    },
  );

  registerDomainTool(
    server,
    catalog,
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
      const result = await updateList(userId, input.id, input);
      return jsonResult(result, !result.ok);
    },
  );

  registerDomainTool(
    server,
    catalog,
    "get_list",
    {
      title: "Get list",
      description: "Read one of your lists and its members. Contact details stay hidden. Free.",
      inputSchema: z.object({
        id: z.string().min(1).max(80).describe("List id"),
      }),
    },
    async ({ id }) => {
      const result = await getList(userId, id);
      return jsonResult(result, !result.found);
    },
  );

  registerDomainTool(
    server,
    catalog,
    "reveal_contact",
    {
      title: "Reveal contact",
      description: `Return a person's email and phone. Costs ${REVEAL_CREDIT_COST} credits. A person you have already revealed is returned again for free.`,
      inputSchema: z.object({
        personId: z.string().min(1).max(80).describe("Person id from search_people"),
      }),
    },
    async ({ personId }) => {
      if ((await catalogStatus()).organisations === 0) {
        return jsonResult({ error: "The Sportbnk catalog is empty." }, true);
      }
      const preview = await lookupContact(userId, personId);
      if (!preview.found) {
        return jsonResult({ found: false, id: personId }, true);
      }
      if (preview.alreadyRevealed) {
        return jsonResult({ charged: false, contact: preview.contact });
      }
      const charge = await spendCredits(userId, REVEAL_CREDIT_COST, "reveal_contact");
      if (!charge.ok) {
        return jsonResult(
          { error: "Not enough credits.", balance: charge.balance, cost: REVEAL_CREDIT_COST },
          true,
        );
      }
      try {
        await recordReveal(userId, personId);
        return jsonResult({ charged: true, contact: preview.contact });
      } catch (error) {
        const refund = await refundCredits(userId, REVEAL_CREDIT_COST, "reveal_contact");
        const message = error instanceof Error ? error.message : "Reveal failed.";
        return jsonResult({ error: message, creditsRemaining: refund.balance }, true);
      }
    },
  );

  registerDomainTool(
    server,
    catalog,
    "credit_balance",
    {
      title: "Credit balance",
      description: "Read the signed-in account's remaining credits. This call is free.",
      inputSchema: z.object({}),
    },
    async () => {
      const account = await ensureCreditAccount(userId);
      return jsonResult({
        balance: account.balance,
        revealCost: REVEAL_CREDIT_COST,
      });
    },
  );
  installProgressiveDiscovery(server, catalog);
}

function registerResolution(server: McpServer, userId: string, catalog: DomainTool[]) {
  registerDomainTool(
    server,
    catalog,
    "resolve_league",
    {
      title: "Resolve league",
      description:
        "Map a loose league phrase to canonical league ids. Free. League One matches both EFL League One and Scottish League One.",
      inputSchema: z.object({
        query: z.string().min(1).max(80).describe("Loose league name, such as League One or Premier League"),
      }),
    },
    async ({ query }) => jsonResult(resolveLeague(query)),
  );

  registerDomainTool(
    server,
    catalog,
    "resolve_role_taxonomy",
    {
      title: "Resolve role taxonomy",
      description:
        "Map a loose role phrase to seniority and department tags. Free. Decision-makers become C-Level, VP, Director, and Head of. Partnerships becomes Commercial & Sponsorship.",
      inputSchema: z.object({
        query: z.string().min(1).max(80).describe("Loose role phrase, such as decision-makers or partnerships"),
      }),
    },
    async ({ query }) => jsonResult(resolveRoleTaxonomy(query)),
  );

  registerDomainTool(
    server,
    catalog,
    "get_filter_options",
    {
      title: "Filter options",
      description: "List seniority, department tags, and leagues the search tools accept. Free.",
      inputSchema: z.object({}),
    },
    async () => jsonResult(filterOptions()),
  );

  registerDomainTool(
    server,
    catalog,
    "resolve_entities",
    {
      title: "Resolve entities",
      description:
        "Resolve a league phrase and a role phrase together. Free. When the league matches more than one id, the payload is clarification_needed and search must wait.",
      inputSchema: z.object({
        league: z.string().max(80).optional().describe("Loose league phrase"),
        role: z.string().max(80).optional().describe("Loose role phrase, such as commercial decision-makers"),
      }),
    },
    async (input) => jsonResult(resolveEntities(input)),
  );

  registerDomainTool(
    server,
    catalog,
    "preview_search",
    {
      title: "Preview search",
      description:
        "Preview a people search, then ask the user to run the full search or save a list. After the full search finishes, ask once more before saving that list. Free. Does not reveal contacts. Pass leagueId from resolve_league. Unknown department tags return a suggestion instead of a hard error.",
      inputSchema: z.object({
        leagueId: z.string().max(80).optional().describe("Canonical league id, such as efl_l1"),
        league: z.string().max(80).optional().describe("Loose league phrase, used only when leagueId is omitted"),
        seniority: z
          .array(z.enum(SENIORITY_LEVELS))
          .max(5)
          .optional()
          .describe("Seniority levels. Map decision-makers to C-Level, VP, Director, and Head of."),
        departments: z
          .array(z.string().max(80))
          .max(8)
          .optional()
          .describe("Department tags. Use Commercial & Sponsorship for commercial, partnerships, and sponsorship."),
        ...gateAnswerShape,
      }),
    },
    async (input, ctx) => authorizePreview(userId, input, ctx, server),
  );

  server.registerResource(
    "taxonomy",
    "sportbnk://schema/taxonomy",
    {
      title: "Sportbnk taxonomy",
      description: "League hierarchy, seniority, department tags, and the list-building rules.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(taxonomyDocument(), null, 2) }],
    }),
  );

  server.registerPrompt(
    "list_building_workflow",
    {
      title: "List building workflow",
      description: "How to turn a loose sports prompt into a preview before spending credits.",
      argsSchema: z.object({
        request: z.string().describe("The user's list request"),
      }),
    },
    ({ request }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: [
              `Request: ${request}`,
              "Discover a tool with search_tools, read it with get_tool_details, then run it with call_tool.",
              "Read sportbnk://schema/taxonomy, then follow this order.",
              "1. call_tool resolve_entities with the league phrase and the role phrase. It costs nothing.",
              "2. Entity collision: if status is clarification_needed, ask the user which option they mean. Do not search.",
              "3. A globally unique league, such as Premier League for football, is assumed. Do not ask.",
              "4. Broad roles such as decision-makers or commercial are assumed. Map them with resolve_role_taxonomy and say the mapping in the preview.",
              "5. call_tool preview_search. It costs nothing and returns masked samples.",
              "6. If the preview includes a suggestion, call_tool preview_search again with those department tags before telling the user the search failed.",
              "7. Budget: if credit cost is above the balance, ask whether to narrow to C-Level and Director. Do not reveal contacts.",
              "8. preview_search asks the user to run the full search, save a list, or decline. Never answer for the user, and do not call_tool create_list yourself.",
              "9. After the full search, it asks whether to save that list. If the result says awaiting_user, ask the user and wait.",
            ].join("\n"),
          },
        },
      ],
    }),
  );
}

async function authorizePreview(
  userId: string,
  input: {
    leagueId?: string;
    league?: string;
    seniority?: Seniority[];
    departments?: string[];
  } & GateAnswers,
  ctx: ServerContext,
  server: McpServer,
) {
  const preview = await runPreview(userId, input);
  if (!isPreviewReady(preview) || preview.suggestion) return jsonResult(preview);
  return authorizeSearch(
    userId,
    {
      tool: "preview_search",
      filtersKey: JSON.stringify([preview.league, preview.seniority, preview.departments]),
      question: previewQuestion(preview),
      preview,
      personIds: preview.personIds,
      runFull: () => pageMatchedPeople(preview.league, preview.seniority, preview.departments),
    },
    input,
    ctx,
    server,
  );
}

function previewQuestion(preview: PreviewReady) {
  const filters = [
    preview.seniority.length > 0 ? preview.seniority.join(", ") : "any seniority",
    preview.departments.length > 0 ? preview.departments.join(", ") : "any department",
  ].join("; ");
  return `${preview.league}: ${preview.total_matches} people (${filters}). Revealing them would cost ${preview.credit_cost} credits. Run the full search, save a list, or decline. A list needs a name.`;
}

function isPreviewReady(value: { status: string }): value is PreviewReady {
  if (value.status !== "preview") return false;
  const ids = "personIds" in value ? value.personIds : undefined;
  return Array.isArray(ids);
}

type PreviewReady = {
  status: "preview";
  league: string;
  seniority: Seniority[];
  departments: string[];
  total_matches: number;
  credit_cost: number;
  personIds: string[];
  suggestion?: string;
};

async function runPreview(
  userId: string,
  input: {
    leagueId?: string;
    league?: string;
    seniority?: Seniority[];
    departments?: string[];
  },
) {
  const league = input.leagueId ? leagueById(input.leagueId) : undefined;
  if (input.leagueId && !league) {
    return {
      status: "clarification_needed",
      reason: "unknown_league",
      instruction_to_agent: "That league id is not in the taxonomy. Call resolve_league and ask the user if nothing matches.",
    };
  }
  if (!league) {
    const resolved = resolveLeague(input.league ?? "");
    if (resolved.matches.length !== 1) {
      return {
        status: "clarification_needed",
        reason: resolved.matches.length === 0 ? "unknown_league" : "ambiguous_league",
        options: resolved.matches.map((match) => ({
          id: match.id,
          label: `${match.name} (${match.country} - ${match.clubs} clubs)`,
        })),
        instruction_to_agent:
          "Do not call search_people yet. Present these options to the user and ask which league they mean.",
      };
    }
    return previewPayload(userId, resolved.matches[0]!.name, input.seniority ?? [], input.departments ?? []);
  }
  return previewPayload(userId, league.name, input.seniority ?? [], input.departments ?? []);
}

async function previewPayload(userId: string, leagueName: string, seniority: Seniority[], departments: string[]) {
  const preview = await previewPeople(leagueName, seniority, departments);
  const account = await ensureCreditAccount(userId);
  const creditCost = preview.total * REVEAL_CREDIT_COST;
  const suggestion =
    preview.unknownDepartments.length > 0
      ? `No matches for '${preview.unknownDepartments.join(", ")}'. Closest active department tags in ${leagueName}: [${preview.facets
          .map((facet) => `'${facet.department}' (${facet.contacts} contacts)`)
          .join(", ")}].`
      : undefined;
  const narrowerCost = preview.narrowerTotal * REVEAL_CREDIT_COST;
  const overBudget = preview.total > 0 && creditCost > account.balance;
  return {
    status: "preview",
    league: leagueName,
    seniority,
    departments,
    total_matches: preview.total,
    credit_cost: creditCost,
    reveal_cost: REVEAL_CREDIT_COST,
    balance: account.balance,
    facets: preview.facets,
    sample: preview.sample,
    personIds: preview.personIds,
    suggestion,
    budget: overBudget
      ? {
          balance: account.balance,
          narrower:
            preview.narrowerTotal < preview.total
              ? { seniority: ["C-Level", "Director"], total_matches: preview.narrowerTotal, credit_cost: narrowerCost }
              : undefined,
        }
      : undefined,
    instruction_to_agent: suggestion
      ? "Retry preview_search with a suggested department tag before answering the user."
      : "Tell the user the count, the filters you assumed, and the credit cost. Wait before create_list or reveal_contact.",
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
      "www-authenticate": 'Bearer realm="sportbnk"',
    },
  });
}

// #endregion
