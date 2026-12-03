import {
  type CallToolResult,
  type InputRequiredResult,
  type McpServer,
  type ServerContext,
  type StandardSchemaWithJSON,
  type ToolAnnotations,
} from "@modelcontextprotocol/server";
import * as z from "zod";

type ToolResult = CallToolResult | InputRequiredResult;

export type DomainTool = {
  name: string;
  title: string;
  description: string;
  run: (args: unknown, ctx: ServerContext) => Promise<ToolResult>;
};

type ListedTool = {
  name: string;
  title: string;
  description: string;
  annotations?: ToolAnnotations;
};

type ToolDetail = "name" | "summary" | "schema";

const DETAIL_LEVELS = ["name", "summary", "schema"] as const;
const STOP_WORDS = new Set(["the", "and", "for", "with", "from", "that", "this", "tool", "tools"]);

export const DISCOVERY_INSTRUCTIONS = [
  "Sportbnk lists search_tools, get_tool_details, and call_tool.",
  "Search the catalog, read one tool's schema, then call_tool with that name and arguments.",
  "Searching, lists, and previews are free. reveal_contact spends credits.",
].join(" ");

// =========================================================================
// #region 1. CATALOG
// Domain tools stay callable, and stay off the initial tool list
// =========================================================================

export function registerDomainTool<Schema extends z.ZodType & StandardSchemaWithJSON>(
  server: McpServer,
  catalog: DomainTool[],
  name: string,
  config: { title: string; description: string; inputSchema: Schema },
  handler: (
    input: StandardSchemaWithJSON.InferOutput<Schema>,
    ctx: ServerContext,
  ) => Promise<ToolResult> | ToolResult,
) {
  catalog.push({
    name,
    title: config.title,
    description: config.description,
    async run(args, ctx) {
      const parsed = config.inputSchema.safeParse(args ?? {});
      if (!parsed.success) {
        return textResult(
          {
            error: `Invalid arguments for ${name}.`,
            issues: parsed.error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
          true,
        );
      }
      return handler(parsed.data, ctx);
    },
  });
  // registerTool infers its schema type from a concrete Zod object, not this wrapper's type parameter.
  server.registerTool(name, config as never, handler as never);
}

// #endregion

// =========================================================================
// #region 2. DISCOVERY
// Search names, read one schema, then call the tool
// =========================================================================

export function installProgressiveDiscovery(server: McpServer, catalog: DomainTool[]) {
  const listed: ListedTool[] = [
    {
      name: "search_tools",
      title: "Search tools",
      description:
        "Find Sportbnk tools by keyword. Returns names and descriptions. Ask for detail schema only with a query. Free.",
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "get_tool_details",
      title: "Tool details",
      description: "Read one Sportbnk tool's input schema before calling it. Free.",
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "call_tool",
      title: "Call tool",
      description:
        "Run a Sportbnk tool by the name from search_tools. Pass the arguments object from its input schema. reveal_contact spends credits.",
    },
  ];
  const [searchTool, detailsTool, callTool] = listed;
  if (!searchTool || !detailsTool || !callTool) throw new Error("Sportbnk discovery tools are missing.");

  server.registerTool(
    "search_tools",
    {
      title: searchTool.title,
      description: searchTool.description,
      annotations: searchTool.annotations,
      inputSchema: z.object({
        query: z
          .string()
          .max(200)
          .optional()
          .describe("Words to match against tool names and descriptions. Omit to browse summaries."),
        detail: z.enum(DETAIL_LEVELS).optional().describe("name, summary, or schema. Schema needs a query."),
        limit: z.number().int().min(1).max(20).optional().describe("Maximum matches. Defaults to 8 when searching."),
      }),
    },
    async ({ query, detail, limit }) => {
      const level: ToolDetail = detail ?? "summary";
      const text = query?.trim() ?? "";
      if (level === "schema" && text.length === 0) {
        return textResult(
          { error: "Pass a query before asking for schemas, or call get_tool_details with one name." },
          true,
        );
      }
      const matches = searchCatalog(catalog, text, limit ?? (text.length === 0 ? catalog.length : 8));
      return textResult({
        detail: level,
        matches: matches.map((tool) => projectTool(server, tool, level)),
        next:
          level === "schema"
            ? "Call call_tool with one name and an arguments object that matches its inputSchema."
            : "Call get_tool_details with the name you will use, then call_tool.",
      });
    },
  );

  server.registerTool(
    "get_tool_details",
    {
      title: detailsTool.title,
      description: detailsTool.description,
      annotations: detailsTool.annotations,
      inputSchema: z.object({
        name: z.string().min(1).max(80).describe("Tool name from search_tools"),
      }),
    },
    async ({ name }) => {
      const domain = catalog.find((tool) => tool.name === name);
      const discovery = listed.find((tool) => tool.name === name);
      const tool = domain ?? discovery;
      if (!tool) {
        return textResult(
          {
            error: `No tool named ${name}.`,
            suggestions: searchCatalog(catalog, name, 3).map((match) => match.name),
          },
          true,
        );
      }
      const inputSchema = listedSchema(server, name);
      return textResult({
        name: tool.name,
        title: tool.title,
        description: tool.description,
        inputSchema,
        next: discovery
          ? "This tool is already listed. Call it directly."
          : "Call call_tool with this name and an arguments object that matches inputSchema.",
      });
    },
  );

  server.registerTool(
    "call_tool",
    {
      title: callTool.title,
      description: callTool.description,
      inputSchema: z.object({
        name: z.string().min(1).max(80).describe("Tool name from search_tools"),
        arguments: z
          .record(z.string(), z.unknown())
          .optional()
          .describe("Arguments for that tool. Omit when the schema has no required fields."),
      }),
    },
    async ({ name, arguments: args }, ctx) => {
      const tool = catalog.find((candidate) => candidate.name === name);
      if (!tool) {
        const alreadyListed = listed.some((candidate) => candidate.name === name);
        return textResult(
          {
            error: alreadyListed
              ? `${name} is already on the tool list. Call it directly.`
              : `No tool named ${name}.`,
            suggestions: searchCatalog(catalog, name, 3).map((match) => match.name),
          },
          true,
        );
      }
      return tool.run(args ?? {}, ctx);
    },
  );

  publishListedTools(server, listed);
}

function publishListedTools(server: McpServer, listed: ListedTool[]) {
  server.server.setRequestHandler("tools/list", () => ({
    tools: listed.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      inputSchema: listedSchema(server, tool.name),
      annotations: tool.annotations,
    })),
  }));
}

function listedSchema(server: McpServer, name: string) {
  const schema = server.toolInputSchemaJson(name);
  if (schema?.type === "object") return schema as { type: "object"; [key: string]: unknown };
  throw new Error(`Sportbnk could not publish the schema for ${name}.`);
}

function projectTool(server: McpServer, tool: DomainTool, detail: ToolDetail) {
  if (detail === "name") return { name: tool.name };
  if (detail === "summary") return { name: tool.name, title: tool.title, description: tool.description };
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: listedSchema(server, tool.name),
  };
}

function searchCatalog<T extends { name: string; title: string; description: string }>(
  tools: T[],
  query: string,
  limit: number,
) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
  if (tokens.length === 0) return tools.slice(0, limit);
  return tools
    .map((tool) => ({ tool, score: scoreTool(tool, tokens) }))
    .filter((row) => row.score > 0)
    .sort((left, right) => right.score - left.score || left.tool.name.localeCompare(right.tool.name))
    .slice(0, limit)
    .map((row) => row.tool);
}

function scoreTool(tool: { name: string; title: string; description: string }, tokens: string[]) {
  const name = tool.name.toLowerCase();
  const title = tool.title.toLowerCase();
  const description = tool.description.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (name.includes(token)) score += 5;
    if (title.includes(token)) score += 3;
    if (description.includes(token)) score += 1;
  }
  return score;
}

function textResult(payload: unknown, isError = false): CallToolResult {
  return {
    isError,
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

// #endregion
