import { describe, expect, it } from "vitest";

import { createServer } from "../create-server.js";

describe("MCP /mcp endpoint smoke test (Hono)", () => {
  it("responds to a JSON-RPC initialize request", async () => {
    const app = await createServer({
      name: "smoke-test",
      version: "0.0.1",
      server: "hono",
    });

    const body = {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test-client", version: "1.0.0" },
      },
    };

    const res = await app.request("/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Host: "127.0.0.1",
      },
      body: JSON.stringify(body),
    });

    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(500);
  });

  it("rejects GET on stateless endpoint with 405", async () => {
    const app = await createServer({
      name: "smoke-test",
      version: "0.0.1",
      server: "hono",
    });

    const res = await app.request("/mcp", {
      method: "GET",
      headers: { Host: "127.0.0.1" },
    });

    expect(res.status).toBe(405);
  });

  it("rejects DELETE on stateless endpoint with 405", async () => {
    const app = await createServer({
      name: "smoke-test",
      version: "0.0.1",
      server: "hono",
    });

    const res = await app.request("/mcp", {
      method: "DELETE",
      headers: { Host: "127.0.0.1" },
    });

    expect(res.status).toBe(405);
  });
});
