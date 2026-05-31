import { createMcpFastifyApp } from "@modelcontextprotocol/fastify";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import type { McpServer } from "@modelcontextprotocol/server";
import { isInitializeRequest } from "@modelcontextprotocol/server";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import type { McpTransportConfig } from "../types.js";

export function createFastifyApp(
  mcpServer: McpServer,
  mcp: McpTransportConfig,
): FastifyInstance {
  const path = mcp.path ?? "/mcp";
  const app = createMcpFastifyApp({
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

function mountStateless(
  app: FastifyInstance,
  mcpServer: McpServer,
  path: string,
) {
  app.post(path, async (request: FastifyRequest, reply: FastifyReply) => {
    const transport = new NodeStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await mcpServer.connect(transport);

    reply.raw.on("close", () => {
      transport.close();
      mcpServer.close();
    });

    await transport.handleRequest(request.raw, reply.raw, request.body);
  });

  const methodNotAllowed = async (
    _request: FastifyRequest,
    reply: FastifyReply,
  ) => {
    await reply.code(405).send({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    });
  };
  app.get(path, methodNotAllowed);
  app.delete(path, methodNotAllowed);
}

function mountStateful(
  app: FastifyInstance,
  mcpServer: McpServer,
  path: string,
) {
  const transports = new Map<string, NodeStreamableHTTPServerTransport>();

  app.post(path, async (request: FastifyRequest, reply: FastifyReply) => {
    const sessionId = request.headers["mcp-session-id"] as string | undefined;

    if (sessionId && transports.has(sessionId)) {
      await transports
        .get(sessionId)!
        .handleRequest(request.raw, reply.raw, request.body);
      return;
    }

    if (!sessionId && isInitializeRequest(request.body)) {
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
      await transport.handleRequest(request.raw, reply.raw, request.body);
      return;
    }

    await reply.code(404).send({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Session not found" },
      id: null,
    });
  });

  app.get(path, async (request: FastifyRequest, reply: FastifyReply) => {
    const sessionId = request.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !transports.has(sessionId)) {
      await reply.code(404).send({
        jsonrpc: "2.0",
        error: { code: -32001, message: "Session not found" },
        id: null,
      });
      return;
    }
    await transports.get(sessionId)!.handleRequest(request.raw, reply.raw);
  });

  app.delete(path, async (request: FastifyRequest, reply: FastifyReply) => {
    const sessionId = request.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !transports.has(sessionId)) {
      await reply.code(404).send({
        jsonrpc: "2.0",
        error: { code: -32001, message: "Session not found" },
        id: null,
      });
      return;
    }
    await transports.get(sessionId)!.handleRequest(request.raw, reply.raw);
  });
}
