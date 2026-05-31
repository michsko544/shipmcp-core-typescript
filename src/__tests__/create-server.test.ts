import type { Express } from "express";
import type { FastifyInstance } from "fastify";
import type { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";

import { createServer } from "../create-server.js";
import { createModule } from "../module.js";

describe("createServer", () => {
  it("creates a Hono app for server: 'hono'", async () => {
    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
    });

    expect(app).toBeDefined();
    expect(typeof (app as Hono).fetch).toBe("function");
  });

  it("creates an Express app for server: 'express'", async () => {
    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "express",
    });

    expect(app).toBeDefined();
    expect(typeof (app as Express).listen).toBe("function");
    expect(typeof (app as Express).use).toBe("function");
  });

  it("creates a Fastify app for server: 'fastify'", async () => {
    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "fastify",
    });

    expect(app).toBeDefined();
    expect(typeof (app as FastifyInstance).listen).toBe("function");
    expect(typeof (app as FastifyInstance).register).toBe("function");
  });

  it("throws on unknown server kind", async () => {
    await expect(
      createServer({
        name: "test",
        version: "1.0.0",
        // @ts-expect-error intentional bad value
        server: "koa",
      }),
    ).rejects.toThrow("Unknown server kind");
  });

  it("starts server even with a failing module (module is disabled)", async () => {
    const badModule = createModule({
      name: "auth",
      validate: () => [
        { level: "error", message: "Missing apiKey in config.env.apiKey" },
      ],
    });

    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [badModule],
    });

    expect(app).toBeDefined();
  });

  it("does not call setupMcp for a failing module", async () => {
    const setup = vi.fn();
    const badModule = createModule({
      name: "billing",
      validate: () => [{ level: "error", message: "missing key" }],
      setupMcp: setup,
    });

    await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [badModule],
    });

    expect(setup).not.toHaveBeenCalled();
  });

  it("does not throw on warnings only", async () => {
    const warnModule = createModule({
      name: "logger",
      validate: () => [
        { level: "warn", message: "Debug mode is enabled" },
      ],
    });

    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [warnModule],
    });

    expect(app).toBeDefined();
  });

  it("calls setupMcp on each module", async () => {
    const setup = vi.fn();
    const mod = createModule({
      name: "billing",
      setupMcp: setup,
    });

    await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [mod],
    });

    expect(setup).toHaveBeenCalledTimes(1);
    expect(setup.mock.calls[0]![0]).toHaveProperty("mcpServer");
    expect(setup.mock.calls[0]![0]).toHaveProperty("config");
  });

  it("calls framework adapter on each module", async () => {
    const honoAdapter = vi.fn();
    const mod = createModule({
      name: "auth",
      adapters: { hono: honoAdapter },
    });

    await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [mod],
    });

    expect(honoAdapter).toHaveBeenCalledTimes(1);
  });

  it("does not call adapter for a different framework", async () => {
    const expressAdapter = vi.fn();
    const mod = createModule({
      name: "auth",
      adapters: { express: expressAdapter },
    });

    await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      modules: [mod],
    });

    expect(expressAdapter).not.toHaveBeenCalled();
  });

  it("respects custom mcp path", async () => {
    const app = await createServer({
      name: "test",
      version: "1.0.0",
      server: "hono",
      mcp: { path: "/api/mcp" },
    });

    expect(app).toBeDefined();
  });
});
