import type { ServerKind, ShipMcpConfig } from "./types.js";

/**
 * Type-safe helper that preserves the literal type of `server` and `env`.
 *
 * ```ts
 * export default defineConfig({
 *   name: "my-server",
 *   version: "1.0.0",
 *   server: "hono",           // literal "hono", not string
 *   env: { apiKey: "..." },
 * });
 * ```
 */
export function defineConfig<
  const TServer extends ServerKind,
  const TEnv extends Record<string, unknown>,
>(config: ShipMcpConfig<TServer, TEnv>): ShipMcpConfig<TServer, TEnv> {
  return config;
}
