#!/usr/bin/env node

import { runTypegen } from "./typegen.js";

const command = process.argv[2];

if (command === "typegen") {
  runTypegen().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
} else {
  console.log(`Usage: shipmcp <command>

Commands:
  typegen   Generate .shipmcp/shipmcp.d.ts from shipmcp.config.ts
`);
  process.exit(command ? 1 : 0);
}
