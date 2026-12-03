import {
  acceptedContent,
  createRequestStateCodec,
  inputRequired,
  inputResponse,
  type CallToolResult,
  type InputRequiredResult,
  type McpServer,
  type ServerContext,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import { createList } from "../sportbnk/query";

export type SearchGate = {
  tool: string;
  filtersKey: string;
  question: string;
  preview: unknown;
  personIds: string[];
  runFull: () => Promise<{ total: number; people: unknown[] }>;
};

export type GateAnswers = {
  action?: "full_search" | "create_list" | "decline";
  listName?: string;
  saveList?: boolean;
};

export const gateAnswerShape = {
  action: z
    .enum(["full_search", "create_list", "decline"])
    .optional()
    .describe("Only when the client cannot show prompts: the user's answer to the preview. Omit on the first call."),
  listName: z.string().min(1).max(80).optional().describe("Only when the client cannot show prompts: the list name."),
  saveList: z
    .boolean()
    .optional()
    .describe("Only when the client cannot show prompts: whether to save the full search as a list."),
};

type Decision = { action: "full_search" | "create_list" | "decline"; listName?: string };
type Save = { createList: boolean; listName?: string };
type GateState = { tool: string; filtersKey: string; decision?: Decision; save?: Save };

const previewDecision = z.object({
  action: z
    .enum(["full_search", "create_list", "decline"])
    .describe("full_search shows names. create_list saves the matches. decline stops."),
  listName: z.string().max(80).optional().describe("Needed for create_list."),
});

const saveDecision = z.object({
  createList: z.boolean().describe("Save these people as a list."),
  listName: z.string().max(80).optional().describe("Needed when saving."),
});

const nameOnly = z.object({ listName: z.string().min(1).max(80).describe("List name") });

const stateCodec = createRequestStateCodec<GateState>({
  key: stateKey(),
  bind: (ctx) => String(ctx.http?.authInfo?.clientId ?? ""),
});

export const requestStateOptions = { verify: stateCodec.verify };

type GateResult = CallToolResult | InputRequiredResult;

// =========================================================================
// #region 1. ENTRY POINT
// Preview -> ask: full search | list | decline -> after full search, ask to save
// =========================================================================

export async function authorizeSearch(
  userId: string,
  gate: SearchGate,
  answers: GateAnswers,
  ctx: ServerContext,
  server: McpServer,
): Promise<GateResult> {
  const prompts = clientCanPrompt(ctx, server);
  const responses = ctx.mcpReq.inputResponses;
  const fallback = prompts ? {} : answers;
  const state = priorState(ctx, gate);

  if (declined(responses, "preview")) return json({ status: "declined", preview: gate.preview });
  const decision: Decision | undefined =
    acceptedContent(responses, "preview", previewDecision) ??
    state.decision ??
    (fallback.action ? { action: fallback.action, listName: fallback.listName } : undefined);
  if (!decision) {
    if (!prompts) return askAgent(gate, "authorize", gate.preview);
    return ask(ctx, "preview", gate.question, previewDecision, { ...state });
  }
  if (decision.action === "decline") return json({ status: "declined", preview: gate.preview });

  if (decision.action === "create_list") {
    const name =
      decision.listName?.trim() || acceptedContent(responses, "list_name", nameOnly)?.listName || fallback.listName;
    return saveList(ctx, userId, gate, name, undefined, prompts, { ...state, decision });
  }

  const search = await gate.runFull();
  if (declined(responses, "save_list")) return json({ status: "searched", preview: gate.preview, search });
  const save: Save | undefined =
    acceptedContent(responses, "save_list", saveDecision) ??
    state.save ??
    (fallback.saveList === undefined ? undefined : { createList: fallback.saveList, listName: fallback.listName });
  if (!save) {
    if (!prompts) return askAgent(gate, "save_list", { preview: gate.preview, search });
    return ask(
      ctx,
      "save_list",
      `Full search found ${search.total} people, showing ${search.people.length}. Save them as a list?`,
      saveDecision,
      { ...state, decision },
    );
  }
  if (!save.createList) return json({ status: "searched", preview: gate.preview, search });
  const name = save.listName?.trim() || acceptedContent(responses, "list_name", nameOnly)?.listName;
  return saveList(ctx, userId, gate, name, search, prompts, { ...state, decision, save });
}

// #endregion

// =========================================================================
// #region 2. ROUNDS
// Ask the user through the client, or hand the question to the agent
// =========================================================================

async function saveList(
  ctx: ServerContext,
  userId: string,
  gate: SearchGate,
  listName: string | undefined,
  search: Awaited<ReturnType<SearchGate["runFull"]>> | undefined,
  prompts: boolean,
  state: GateState,
): Promise<GateResult> {
  if (!listName) {
    if (!prompts) return askAgent(gate, "list_name", { preview: gate.preview, search });
    return ask(ctx, "list_name", `Name the list for these ${gate.personIds.length} people.`, nameOnly, state);
  }
  const created = await createList(userId, listName, [], gate.personIds);
  if (!created.ok) return json(created, true);
  return json({ status: search ? "searched" : "listed", preview: gate.preview, search, list: created.list });
}

async function ask(ctx: ServerContext, key: string, message: string, schema: z.ZodObject, state: GateState) {
  return inputRequired({
    inputRequests: { [key]: inputRequired.elicit({ message, requestedSchema: schema }) },
    requestState: await stateCodec.mint(state, ctx),
  });
}

function priorState(ctx: ServerContext, gate: SearchGate): GateState {
  const fresh = { tool: gate.tool, filtersKey: gate.filtersKey };
  const state = ctx.mcpReq.requestState<GateState>();
  if (!state || state.tool !== gate.tool || state.filtersKey !== gate.filtersKey) return fresh;
  return state;
}

function askAgent(gate: SearchGate, awaiting: "authorize" | "save_list" | "list_name", payload: unknown) {
  const instruction = {
    authorize: `Show the user this preview and ask: run the full search, save a list, or decline. Wait for their answer. Then call ${gate.tool} again with the same filters and action. Never choose for the user.`,
    save_list: `Show these results, then ask the user whether to save them as a list. Wait for their answer. Then call ${gate.tool} again with the same filters, action full_search, and saveList.`,
    list_name: `Ask the user for a list name. Then call ${gate.tool} again with the same filters, action, and listName.`,
  }[awaiting];
  return json({ status: "awaiting_user", awaiting, result: payload, instruction_to_agent: instruction });
}

function declined(responses: Record<string, unknown> | undefined, key: string) {
  const reply = inputResponse(responses, key);
  return reply.kind === "elicit" && reply.action !== "accept";
}

function clientCanPrompt(ctx: ServerContext, server: McpServer) {
  const envelope = ctx.mcpReq.envelope as
    | { "io.modelcontextprotocol/clientCapabilities"?: { elicitation?: unknown } }
    | undefined;
  if (envelope?.["io.modelcontextprotocol/clientCapabilities"]?.elicitation != null) return true;
  return server.server.getClientCapabilities()?.elicitation != null;
}

function stateKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret) return `${secret}:sportbnk-mcp-request-state`;
  return crypto.getRandomValues(new Uint8Array(32));
}

function json(payload: unknown, isError = false): CallToolResult {
  return { isError, content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
}

// #endregion
