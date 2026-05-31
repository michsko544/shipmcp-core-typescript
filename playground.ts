import { createModule, defineConfig, createServer } from "./src/index.js";

const auth = createModule({ name: "auth" });

const billing = createModule({
  name: "billing",
  validate(config) {
    const env = config.env as Record<string, unknown> | undefined;
    if (!env?.["apiKey"]) {
      return [
        { level: "error", message: "Missing apiKey in the config env.apiKey" },
      ];
    }
    return [];
  },
});

const config = defineConfig({
  name: "my-test-server",
  version: "1.0.0",
  server: "hono",
  env: {},
  modules: [auth, billing],
});

await createServer(config);
