import chalk from "chalk";
import figlet from "figlet";
import gradient from "gradient-string";

const shipmcpGradient = gradient(["#6366f1", "#8b5cf6", "#a855f7"]);
const successGradient = gradient(["#22c55e", "#10b981"]);
const newBadge = chalk.bgMagenta.white.bold(" NEW ");
const dimBorder = chalk.dim("│");

interface KnownModule {
  name: string;
  pkg: string;
  description: string;
  isNew?: boolean;
}

const KNOWN_MODULES: KnownModule[] = [
  {
    name: "auth",
    pkg: "@shipmcp/auth",
    description: "OAuth, API keys, session management",
  },
  {
    name: "billing",
    pkg: "@shipmcp/billing",
    description: "Usage tracking, metering, Stripe integration",
  },
  {
    name: "logger",
    pkg: "@shipmcp/logger",
    description: "Structured logging, request tracing",
    isNew: true,
  },
];

function banner(): string {
  const raw = figlet.textSync("ShipMCP", { font: "Small" });
  return shipmcpGradient.multiline(raw);
}

function separator() {
  console.log(chalk.dim("  ─────────────────────────────────────────────"));
}

export interface ModuleStatus {
  name: string;
  ok: boolean;
  errors: string[];
}

export const logger = {
  startup(
    serverName: string,
    version: string,
    framework: string,
    host: string,
    port: number,
    mcpPath: string,
    modules: ModuleStatus[],
  ) {
    console.log("");
    console.log(banner());
    separator();

    const label = (l: string) => chalk.dim(l.padEnd(12));

    console.log(
      `  ${label("Server")}${chalk.white.bold(serverName)} ${chalk.dim(`v${version}`)}`,
    );
    console.log(`  ${label("Framework")}${chalk.cyan.bold(framework)}`);
    console.log(
      `  ${label("Endpoint")}${chalk.green(`http://${host}:${port}${mcpPath}`)}`,
    );
    console.log(`  ${label("Transport")}${chalk.dim("Streamable HTTP")}`);

    separator();
    console.log(`\n  ${chalk.white.bold("Modules")}\n`);

    const loadedNames = new Set(modules.map((m) => m.name));

    // Loaded modules: green = ok, yellow = invalid config
    for (const mod of modules) {
      if (mod.ok) {
        console.log(
          `  ${dimBorder}  ${successGradient("●")} ${chalk.white(mod.name)} ${chalk.dim("ready")}`,
        );
      } else {
        console.log(
          `  ${dimBorder}  ${chalk.yellow("●")} ${chalk.white(mod.name)} ${chalk.yellow("invalid config")}`,
        );
      }
    }

    // Not installed modules: red dot, dimmed
    const notInstalled = KNOWN_MODULES.filter((m) => !loadedNames.has(m.name));
    if (notInstalled.length > 0) {
      console.log(`  ${dimBorder}`);
      for (const mod of notInstalled) {
        const badge = mod.isNew ? ` ${newBadge}` : "";
        console.log(
          `  ${dimBorder}  ${chalk.red("●")} ${chalk.dim(mod.name)}${badge}`,
        );
      }
    }

    console.log("");

    // Descriptions of not-installed modules below the list
    if (notInstalled.length > 0) {
      for (const mod of notInstalled) {
        console.log(`  ${chalk.dim(mod.description)}`);
        console.log(`  ${chalk.dim("npm i")} ${chalk.magenta(mod.pkg)}`);
        console.log("");
      }
    }

    // Error details at the bottom
    const failed = modules.filter((m) => !m.ok);
    if (failed.length > 0) {
      separator();
      console.log("");
      for (const mod of failed) {
        for (const msg of mod.errors) {
          console.error(
            `  ${chalk.red("✖")} ${chalk.red.bold(`[${mod.name}]`)} ${chalk.white(`Invalid configuration: ${msg}`)}`,
          );
        }
      }
      console.log("");
    }

    separator();
    console.log("");
  },
};
