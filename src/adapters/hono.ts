import { createMcpHonoApp } from "@modelcontextprotocol/hono";
import type { McpServer } from "@modelcontextprotocol/server";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import type { Hono } from "hono";

import type { McpTransportConfig } from "../types.js";

export function createHonoApp(
  mcpServer: McpServer,
  mcp: McpTransportConfig,
): Hono {
  const path = mcp.path ?? "/mcp";
  const app = createMcpHonoApp({
    host: mcp.host ?? "127.0.0.1",
    allowedHosts: mcp.allowedHosts,
  });

  if (mcp.mode === "stateful") {
    mountStateful(app, mcpServer, path);
  } else {
    mountStateless(app, mcpServer, path);
  }

  return app;
}

function mountStateless(app: Hono, mcpServer: McpServer, path: string) {
  app.post(path, async (c) => {
    const server = mcpServer;
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);

    const response = await transport.handleRequest(c.req.raw, {
      parsedBody: c.get("parsedBody" as never),
    });

    c.req.raw.signal.addEventListener("abort", () => {
      transport.close();
      server.close();
    });

    return response;
  });

  app.get(path, (c) =>
    c.json(
      { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null },
      405,
    ),
  );

  app.on("DELETE", path, (c) =>
    c.json(
      { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null },
      405,
    ),
  );
}

function mountStateful(app: Hono, mcpServer: McpServer, path: string) {
  const transports = new Map<string, WebStandardStreamableHTTPServerTransport>();

  app.post(path, async (c) => {
    const sessionId = c.req.header("mcp-session-id");
    const body = c.get("parsedBody" as never);

    if (sessionId && transports.has(sessionId)) {
      const transport = transports.get(sessionId)!;
      return transport.handleRequest(c.req.raw, { parsedBody: body });
    }

    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: () => crypto.randomUUID(),
      onsessioninitialized: (sid) => {
        transports.set(sid, transport);
      },
    });

    transport.onclose = () => {
      const sid = transport.sessionId;
      if (sid) transports.delete(sid);
    };

    await mcpServer.connect(transport);
    return transport.handleRequest(c.req.raw, { parsedBody: body });
  });

  app.get(path, async (c) => {
    const sessionId = c.req.header("mcp-session-id");
    if (!sessionId || !transports.has(sessionId)) {
      return c.json(
        { jsonrpc: "2.0", error: { code: -32001, message: "Session not found" }, id: null },
        404,
      );
    }
    return transports.get(sessionId)!.handleRequest(c.req.raw);
  });

  app.on("DELETE", path, async (c) => {
    const sessionId = c.req.header("mcp-session-id");
    if (!sessionId || !transports.has(sessionId)) {
      return c.json(
        { jsonrpc: "2.0", error: { code: -32001, message: "Session not found" }, id: null },
        404,
      );
    }
    return transports.get(sessionId)!.handleRequest(c.req.raw);
  });
}
