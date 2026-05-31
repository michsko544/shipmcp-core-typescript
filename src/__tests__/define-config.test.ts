import { describe, expect, it } from "vitest";

import { defineConfig } from "../config.js";

describe("defineConfig", () => {
  it("returns the config object unchanged", () => {
    const config = defineConfig({
      name: "test-server",
      version: "1.0.0",
      server: "hono",
    });

    expect(config).toEqual({
      name: "test-server",
      version: "1.0.0",
      server: "hono",
    });
  });

  it("preserves env as-is", () => {
    const config = defineConfig({
      name: "s",
      version: "0.1.0",
      server: "express",
      env: { apiKey: "secret-123", nested: { a: 1 } },
    });

    expect(config.env).toEqual({ apiKey: "secret-123", nested: { a: 1 } });
  });

  it("accepts all three server kinds", () => {
    for (const server of ["hono", "express", "fastify"] as const) {
      const config = defineConfig({ name: "s", version: "1.0.0", server });
      expect(config.server).toBe(server);
    }
  });

  it("accepts mcp transport config", () => {
    const config = defineConfig({
      name: "s",
      version: "1.0.0",
      server: "fastify",
      mcp: { path: "/api/mcp", mode: "stateful", port: 8080 },
    });

    expect(config.mcp).toEqual({
      path: "/api/mcp",
      mode: "stateful",
      port: 8080,
    });
  });
});
