import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import type { McpServer } from "@modelcontextprotocol/server";
import { isInitializeRequest } from "@modelcontextprotocol/server";
import type { Express, Request, Response } from "express";

import type { McpTransportConfig } from "../types.js";

export function createExpressApp(
  mcpServer: McpServer,
  mcp: McpTransportConfig,
): Express {
  const path = mcp.path ?? "/mcp";
  const app = createMcpExpressApp({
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

function mountStateless(app: Express, mcpServer: McpServer, path: string) {
  app.post(path, async (req: Request, res: Response) => {
    const transport = new NodeStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await mcpServer.connect(transport);
    await transport.handleRequest(req, res, req.body);

    res.on("close", () => {
      transport.close();
      mcpServer.close();
    });
  });

  const methodNotAllowed = (_req: Request, res: Response) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    });
  };
  app.get(path, methodNotAllowed);
  app.delete(path, methodNotAllowed);
}

function mountStateful(app: Express, mcpServer: McpServer, path: string) {
  const transports = new Map<string, NodeStreamableHTTPServerTransport>();

  app.post(path, async (req: Request, res: Response) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    if (sessionId && transports.has(sessionId)) {
      await transports.get(sessionId)!.handleRequest(req, res, req.body);
      return;
    }

    if (!sessionId && isInitializeRequest(req.body)) {
      const transport = new NodeStreamableHTTPServerTransport({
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
      await transport.handleRequest(req, res, req.body);
      return;
    }

    res.status(404).json({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Session not found" },
      id: null,
    });
  });

  app.get(path, async (req: Request, res: Response) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !transports.has(sessionId)) {
      res.status(404).json({
        jsonrpc: "2.0",
        error: { code: -32001, message: "Session not found" },
        id: null,
      });
      return;
    }
    await transports.get(sessionId)!.handleRequest(req, res);
  });

  app.delete(path, async (req: Request, res: Response) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !transports.has(sessionId)) {
      res.status(404).json({
        jsonrpc: "2.0",
        error: { code: -32001, message: "Session not found" },
        id: null,
      });
      return;
    }
    await transports.get(sessionId)!.handleRequest(req, res);
  });
}
