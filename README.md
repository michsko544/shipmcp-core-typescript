<p align="center">
  <img src="https://img.shields.io/npm/v/@shipmcp/core?style=flat-square&color=8b5cf6&label=npm" alt="npm version" />
  <img src="https://img.shields.io/github/actions/workflow/status/shipmcp/core/ci.yml?style=flat-square&label=CI" alt="CI" />
  <img src="https://img.shields.io/npm/l/@shipmcp/core?style=flat-square&color=22c55e" alt="license" />
  <img src="https://img.shields.io/badge/MCP_SDK-v2-6366f1?style=flat-square" alt="MCP SDK v2" />
</p>

<h1 align="center">ShipMCP</h1>

<p align="center">
  <strong>Build your MCP server. Monetize it. Ship in minutes.</strong><br/>
  The fastest path from your expertise to a product that AI agents pay for.
</p>

---

## What people solve in weeks, AI solves in minutes

The world is moving to AI agents. They don't browse websites -- they call tools. Complex research, data analysis, code generation, content creation -- tasks that used to take humans hours of clicking, copying, and context-switching are now single conversations between an AI agent and an MCP server.

**Your knowledge is the product. MCP is the protocol. ShipMCP is how you ship it.**

```bash
npm install @shipmcp/core
```

```ts
import { defineConfig } from "@shipmcp/core";
import auth from "@shipmcp/auth";
import billing from "@shipmcp/billing";

export default defineConfig({
  name: "my-server",
  version: "1.0.0",
  server: "hono",
  env: {
    apiKey: process.env.SHIPMCP_API_KEY,
  },
  modules: [auth(), billing()],
});
```

One config. One `createServer()` call. Your MCP server is live, protected, and monetized.

---

## Modular by design

ShipMCP isn't a monolith. It's a system of modules that snap together like building blocks. Each module is independent -- add it, remove it, swap it -- your server adapts instantly. No refactoring. No side effects.

<!-- TODO: Replace with actual architecture diagram -->
<!-- ![ShipMCP modular architecture](./docs/architecture.png) -->

```mermaid
flowchart LR
  Config["defineConfig()"] --> Core["@shipmcp/core"]
  Core --> Auth["@shipmcp/auth"]
  Core --> Billing["@shipmcp/billing"]
  Core --> Logger["@shipmcp/logger"]
  Core --> YourModule["your module"]
  Core --> Server["MCP Server"]
  Server --> Agents["AI Agents"]
  Agents --> Revenue["$$$ Revenue"]
```

The architecture is fully extensible. Build your own modules and tailor your MCP server to your exact needs:

```ts
import { createModule } from "@shipmcp/core";

export default createModule({
  name: "rate-limiter",
  adapters: {
    hono(app) {
      app.use(rateLimiter({ max: 100, window: "1m" }));
    },
  },
});
```

Three hooks -- `validate`, `setupMcp`, `adapters` -- and you can extend anything.

---

## The ShipMCP ecosystem

### @shipmcp/core

The foundation. Config-driven server setup, framework adapters for **Hono**, **Express**, and **Fastify**, module lifecycle, Streamable HTTP transport, and the most beautiful startup logs you've ever seen in a terminal. This is what you're looking at right now.

### @shipmcp/auth

Protect your MCP server from unauthorized access. OAuth flows, API key validation, session management -- plug it in and your tools are only accessible to paying customers. Zero auth code on your side.

### @shipmcp/billing

Turn your MCP server into a business. Usage metering, Stripe integration, subscription management. Every tool call is tracked. Every customer is billed. You build tools, billing handles the rest.

### @shipmcp/logger

See everything that happens on your server. Structured logs, request tracing, performance metrics. Debug issues in seconds, not hours. Know exactly how agents use your tools.

### Your module

The module system is open. Build modules for your domain, your infrastructure, your workflow. The contract is simple: validate, setup, adapt. Three hooks, infinite possibilities.

---

## Choose your framework

Write `server: "hono"` or `"express"` or `"fastify"` in your config. Done.

| | Hono | Express | Fastify |
|---|---|---|---|
| **Best for** | Edge, serverless, Bun, Deno | Existing Node.js apps | High-perf Node.js APIs |
| **Transport** | Web Standard | Node.js | Node.js |
| **Type safety** | Native | Via `@types` | Native |

ShipMCP handles the transport, the routing, the DNS protection. The return type of `createServer()` narrows to your exact framework -- full autocomplete, zero type assertions.

---

## Get started

```bash
npm install @shipmcp/core
```

Create your config, start your server, point any MCP client at `/mcp`.

```
   ___ _    _      __  __  ___ ___
  / __| |_ (_)_ __|  \/  |/ __| _ \
  \__ \ ' \| | '_ \ |\/| | (__|  _/
  |___/_||_|_| .__/_|  |_|\___|_|
             |_|
  ─────────────────────────────────────────────
  Server      my-server v1.0.0
  Framework   hono
  Endpoint    http://127.0.0.1:3000/mcp
  Transport   Streamable HTTP
  ─────────────────────────────────────────────

  Modules

  │  ● auth     ready
  │  ● billing  ready
  │  ● logger   ready
```

That's your MCP server. Running. Protected. Monetized. In minutes.

---

## Config reference

```ts
defineConfig({
  name: "my-server",              // MCP server name
  version: "1.0.0",               // Server version
  server: "hono",                 // "hono" | "express" | "fastify"
  env: { /* secrets, tokens */ },  // Passed to modules
  modules: [ /* snap in */ ],      // Modular architecture

  mcp: {
    path: "/mcp",                 // Endpoint path
    mode: "stateless",            // "stateless" | "stateful"
    host: "127.0.0.1",            // Bind host
    port: 3000,                   // Bind port
  },
});
```

---

## Contributing

```bash
git clone https://github.com/shipmcp/core.git && cd core
pnpm install && pnpm test
```

Uses [mise](https://mise.jdx.dev/) (Node 24, pnpm 10). Read [`AGENTS.md`](AGENTS.md) before contributing.

## License

MIT
