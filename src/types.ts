import type { McpServer } from "@modelcontextprotocol/server";
import type { Express } from "express";
import type { FastifyInstance } from "fastify";
import type { Hono } from "hono";

// ---------------------------------------------------------------------------
// Server kinds
// ---------------------------------------------------------------------------

export type ServerKind = "hono" | "express" | "fastify";

/**
 * Narrowed at typegen time to the literal `server` value from `shipmcp.config.ts`.
 * Before running `shipmcp typegen`, this defaults to the full union.
 * After typegen, `.shipmcp/shipmcp.d.ts` augments this to a single literal.
 */
export type ConfiguredServerKind = ServerKind;

/**
 * Maps a ServerKind literal to the concrete framework app type.
 */
export type ServerAppFor<T extends ServerKind> = T extends "hono"
  ? Hono
  : T extends "express"
    ? Express
    : T extends "fastify"
      ? FastifyInstance
      : never;

/**
 * Maps a ServerKind literal to the idiomatic middleware type for that framework.
 * Useful for module authors building adapters.
 */
export type MiddlewareFor<T extends ServerKind> = T extends "hono"
  ? import("hono").MiddlewareHandler
  : T extends "express"
    ? import("express").RequestHandler
    : T extends "fastify"
      ? import("fastify").FastifyPluginAsync
      : never;

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface McpTransportConfig {
  /** URL path where the MCP endpoint is mounted. Default: `/mcp` */
  path?: string;
  /** `"stateless"` (default) or `"stateful"` (sessions, SSE, DELETE). */
  mode?: "stateless" | "stateful";
  /** Hostname to bind. Default: `"127.0.0.1"`. */
  host?: string;
  /** Port to listen on. Default: `3000`. */
  port?: number;
  /** Allowed hostnames for DNS rebinding protection. */
  allowedHosts?: string[];
}

export interface ShipMcpConfig<
  TServer extends ServerKind = ServerKind,
  TEnv extends Record<string, unknown> = Record<string, unknown>,
> {
  /** MCP server name (surfaced in the MCP `initialize` handshake). */
  name: string;
  /** MCP server version. */
  version: string;
  /** Which HTTP framework to use. */
  server: TServer;
  /** User-defined environment / secrets passed to modules. */
  env?: TEnv;
  /** ShipMCP modules to load (auth, billing, logger, ...). */
  modules?: ShipMcpModule[];
  /** Transport / endpoint configuration. */
  mcp?: McpTransportConfig;
}

// ---------------------------------------------------------------------------
// Module contract
// ---------------------------------------------------------------------------

export interface ShipMcpModuleContext<
  TEnv extends Record<string, unknown> = Record<string, unknown>,
> {
  config: ShipMcpConfig<ServerKind, TEnv>;
  mcpServer: McpServer;
}

export interface ShipMcpModuleDiagnostic {
  level: "error" | "warn";
  message: string;
}

export interface ShipMcpModule {
  /** Unique module name, e.g. `"auth"`. */
  name: string;

  /**
   * Validate config before the server starts.
   * Return diagnostics; an empty array means "valid".
   */
  validate?: (config: ShipMcpConfig) => ShipMcpModuleDiagnostic[];

  /**
   * Hook called after the McpServer is created but before routes are mounted.
   * Use this to register MCP tools, resources, or prompts.
   */
  setupMcp?: (ctx: ShipMcpModuleContext) => void | Promise<void>;

  /**
   * Per-framework adapters.
   * Each adapter receives the framework app and can mount middleware / plugins.
   */
  adapters?: {
    hono?: (app: Hono) => void | Promise<void>;
    express?: (app: Express) => void | Promise<void>;
    fastify?: (app: FastifyInstance) => void | Promise<void>;
  };
}
