import {
  WebStandardStreamableHTTPServerTransport,
  type AuthInfo,
  type McpServer,
} from "@modelcontextprotocol/server";

type Session = {
  userId: string;
  transport: WebStandardStreamableHTTPServerTransport;
};

const sessions = new Map<string, Session>();

// =========================================================================
// #region 1. ENTRY POINT
// Keep 2025-era clients on one session so tools can ask the user mid-call
// =========================================================================

export async function serveLegacySession(
  request: Request,
  authInfo: AuthInfo,
  userId: string,
  buildServer: () => McpServer,
) {
  const sessionId = request.headers.get("mcp-session-id");
  if (sessionId) {
    const session = sessions.get(sessionId);
    if (!session || session.userId !== userId) return sessionNotFound();
    return session.transport.handleRequest(request, { authInfo });
  }
  if (request.method !== "POST" || !(await isInitialize(request))) {
    return badRequest("Start a session with initialize, then send its mcp-session-id header.");
  }
  return openSession(request, authInfo, userId, buildServer);
}

// #endregion

// =========================================================================
// #region 2. SESSIONS
// One server and transport per session, dropped when the client closes it
// =========================================================================

async function openSession(
  request: Request,
  authInfo: AuthInfo,
  userId: string,
  buildServer: () => McpServer,
) {
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: () => crypto.randomUUID(),
    onsessioninitialized: (id) => {
      sessions.set(id, { userId, transport });
    },
    onsessionclosed: (id) => {
      sessions.delete(id);
    },
  });
  transport.onclose = () => {
    if (transport.sessionId) sessions.delete(transport.sessionId);
  };
  await buildServer().connect(transport);
  return transport.handleRequest(request, { authInfo });
}

async function isInitialize(request: Request) {
  try {
    const body: unknown = await request.clone().json();
    const messages = Array.isArray(body) ? body : [body];
    return messages.some(
      (message) =>
        typeof message === "object" && message !== null && "method" in message && message.method === "initialize",
    );
  } catch {
    return false;
  }
}

function sessionNotFound() {
  return jsonError(404, -32001, "Session not found. Initialize a new session.");
}

function badRequest(message: string) {
  return jsonError(400, -32000, message);
}

function jsonError(status: number, code: number, message: string) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// #endregion
