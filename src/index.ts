#!/usr/bin/env node

import { Command } from "commander";
import { initCommand } from "./commands/init.js";
import { syncCommand } from "./commands/sync.js";
import { configCommand } from "./commands/config.js";
import { pushCommand } from "./commands/push.js";

const program = new Command();

program
  .name("kbwizard")
  .description("Kan.bn board helper CLI")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize kbwizard in current project")
  .action(initCommand);

program
  .command("sync")
  .description("Sync Kan board config")
  .action(syncCommand);

program
  .command("config")
  .description("Show current kbwizard config")
  .action(configCommand);

program
  .command("push")
  .description("Push card JSON files from .kbwizard/outbox")
  .argument("[file]", "Specific card JSON file to push")
  .action(pushCommand);

try {
  await program.parseAsync(process.argv);
} catch (error) {
  if (
    error instanceof Error &&
    (error.name === "ExitPromptError" || error.name === "AbortPromptError")
  ) {
    console.log("\nAborted.");
    process.exit(0);
  }

  if (error instanceof Error) {
    console.error(`\nError: ${error.message}`);
    process.exit(1);
  }

  console.error("\nUnknown error.");
  process.exit(1);
}
