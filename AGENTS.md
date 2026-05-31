# ShipMCP Core — Agent & Contributor Guidelines

## Project overview

`@shipmcp/core` is a config-driven wrapper around the MCP TypeScript SDK v2. It lets users spin up a production-ready MCP server with a single config file (`shipmcp.config.ts`) and one call to `createServer()`. The framework (Hono, Express, or Fastify) is chosen declaratively in that config.

## Repository conventions

### Language & runtime

- **TypeScript-first.** All source lives in `src/` and is written in strict TypeScript (ESM only).
- **Node 24, pnpm 10.** Versions are pinned in `mise.toml`. Always use `pnpm` for dependency management.
- Build with `tsup`. Run tests with `vitest`.

### Code style

- Prefer explicit, narrow types over `any` or `unknown` escape hatches.
- Use `const` generics in public APIs (`defineConfig<const T>`) to preserve literal types.
- Keep public surface small: every export from `src/index.ts` is a contract. Think twice before adding one.
- Do not add comments that merely restate what the code does. Comments should explain *why*, not *what*.

### MCP SDK v2 alignment

- The upstream SDK is split into scoped packages: `@modelcontextprotocol/server`, `@modelcontextprotocol/node`, `@modelcontextprotocol/express`, `@modelcontextprotocol/hono`, `@modelcontextprotocol/fastify`.
- ShipMCP wraps these — never re-implement protocol logic that the SDK already handles.
- Prefer `WebStandardStreamableHTTPServerTransport` for Hono and `NodeStreamableHTTPServerTransport` for Express/Fastify.

### Config & modules

- `defineConfig()` is the single entry point for configuration. It must preserve the literal type of `server` so downstream types can narrow framework-specific APIs.
- Modules (`@shipmcp/auth`, `@shipmcp/billing`, etc.) follow the `ShipMcpModule` contract defined in this package. They declare `validate`, `setupMcp`, and per-framework `adapters`.
- When validating config, always produce actionable diagnostics: `[module-name] reason`.

### Making changes

1. Run `pnpm typecheck` and `pnpm test` after every meaningful change.
2. Do not introduce unrelated refactors in the same commit.
3. Treat the public DX (the API users import) with extreme care — breaking changes require justification.
4. When adding a new framework adapter, follow the existing pattern in `src/adapters/`.

### Testing

- Unit tests go in `src/__tests__/` or colocated as `*.test.ts` files.
- Integration tests that spin up a real HTTP server should clean up after themselves (close server, free port).
- Prefer inline `defineConfig(...)` in tests over loading from disk — keeps tests deterministic.
