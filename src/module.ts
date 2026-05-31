import type { ShipMcpModule } from "./types.js";

/**
 * Factory for defining a ShipMCP module with full type safety.
 *
 * ```ts
 * export default createModule({
 *   name: "auth",
 *   validate(config) { ... },
 *   setupMcp(ctx)   { ... },
 *   adapters: { hono(app) { ... } },
 * });
 * ```
 */
export function createModule(mod: ShipMcpModule): ShipMcpModule {
  return mod;
}
