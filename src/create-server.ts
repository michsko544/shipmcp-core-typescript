import { McpServer } from "@modelcontextprotocol/server";

import { createExpressApp } from "./adapters/express.js";
import { createFastifyApp } from "./adapters/fastify.js";
import { createHonoApp } from "./adapters/hono.js";
import { logger } from "./logger.js";
import type { ModuleStatus } from "./logger.js";
import type {
  McpTransportConfig,
  ServerAppFor,
  ServerKind,
  ShipMcpConfig,
  ShipMcpModule,
} from "./types.js";

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create a ShipMCP server from a config object.
 *
 * The return type narrows to the concrete framework app based on `config.server`:
 * - `"hono"`    -> `Hono`
 * - `"express"` -> `Express`
 * - `"fastify"` -> `FastifyInstance`
 */
export async function createServer<const T extends ServerKind>(
  config: ShipMcpConfig<T>,
): Promise<ServerAppFor<T>> {
  const modules = config.modules ?? [];

  // 1. Validate modules — collect statuses, don't throw
  const moduleStatuses = validateModules(modules, config);
  const healthyModules = modules.filter(
    (_mod, i) => moduleStatuses[i]!.ok,
  );

  // 2. Create McpServer
  const mcpServer = new McpServer({
    name: config.name,
    version: config.version,
  });

  // 3. Run setupMcp only for healthy modules
  for (const mod of healthyModules) {
    if (mod.setupMcp) {
      await mod.setupMcp({ config, mcpServer });
    }
  }

  // 4. Build framework app
  const mcp: McpTransportConfig = {
    path: "/mcp",
    mode: "stateless",
    host: "127.0.0.1",
    port: 3000,
    ...config.mcp,
  };

  const app = buildApp(config.server, mcpServer, mcp);

  // 5. Run framework adapters only for healthy modules
  for (const mod of healthyModules) {
    const adapterFn = mod.adapters?.[config.server];
    if (adapterFn) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (adapterFn as (app: any) => void | Promise<void>)(app);
    }
  }

  // 6. Startup banner with all modules (healthy + failed)
  logger.startup(
    config.name,
    config.version,
    config.server,
    mcp.host!,
    mcp.port!,
    mcp.path!,
    moduleStatuses,
  );

  return app as ServerAppFor<T>;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function validateModules(
  modules: ShipMcpModule[],
  config: ShipMcpConfig,
): ModuleStatus[] {
  return modules.map((mod) => {
    if (!mod.validate) {
      return { name: mod.name, ok: true, errors: [] };
    }

    const results = mod.validate(config);
    const errors = results
      .filter((d) => d.level === "error")
      .map((d) => d.message);

    return {
      name: mod.name,
      ok: errors.length === 0,
      errors,
    };
  });
}

function buildApp(
  server: ServerKind,
  mcpServer: McpServer,
  mcp: McpTransportConfig,
): unknown {
  switch (server) {
    case "hono":
      return createHonoApp(mcpServer, mcp);
    case "express":
      return createExpressApp(mcpServer, mcp);
    case "fastify":
      return createFastifyApp(mcpServer, mcp);
    default:
      throw new Error(`Unknown server kind: ${server as string}`);
  }
}
