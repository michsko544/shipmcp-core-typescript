import { describe, expect, it, vi } from "vitest";

import { createModule } from "../module.js";
import type { ShipMcpConfig, ShipMcpModuleDiagnostic } from "../types.js";

describe("createModule", () => {
  it("returns the module definition unchanged", () => {
    const mod = createModule({
      name: "test-mod",
    });

    expect(mod.name).toBe("test-mod");
  });

  it("validate returns diagnostics", () => {
    const mod = createModule({
      name: "auth",
      validate(config) {
        const diags: ShipMcpModuleDiagnostic[] = [];
        const env = config.env as Record<string, unknown> | undefined;
        if (!env?.["apiKey"]) {
          diags.push({
            level: "error",
            message: "Missing apiKey in config.env.apiKey",
          });
        }
        return diags;
      },
    });

    const configMissing: ShipMcpConfig = {
      name: "s",
      version: "1.0.0",
      server: "hono",
      env: {},
    };

    const results = mod.validate!(configMissing);
    expect(results).toHaveLength(1);
    expect(results[0]!.level).toBe("error");
    expect(results[0]!.message).toContain("apiKey");
  });

  it("validate returns empty array when valid", () => {
    const mod = createModule({
      name: "auth",
      validate(config) {
        const env = config.env as Record<string, unknown> | undefined;
        if (!env?.["apiKey"]) {
          return [{ level: "error", message: "missing" }];
        }
        return [];
      },
    });

    const configValid: ShipMcpConfig = {
      name: "s",
      version: "1.0.0",
      server: "hono",
      env: { apiKey: "abc" },
    };

    expect(mod.validate!(configValid)).toEqual([]);
  });

  it("setupMcp is called with context", async () => {
    const setup = vi.fn();
    const mod = createModule({
      name: "billing",
      setupMcp: setup,
    });

    const fakeCtx = { config: {} as ShipMcpConfig, mcpServer: {} as never };
    await mod.setupMcp!(fakeCtx);
    expect(setup).toHaveBeenCalledWith(fakeCtx);
  });
});
