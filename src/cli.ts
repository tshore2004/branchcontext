#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getCurrentBranch, getRepoRoot, readEntries } from "./storage.js";

const [, , command, arg] = process.argv;

function init() {
  const root = getRepoRoot();
  const mcpPath = join(root, ".mcp.json");
  const config = existsSync(mcpPath) ? JSON.parse(readFileSync(mcpPath, "utf8")) : {};

  config.mcpServers ??= {};
  config.mcpServers.branchcontext = {
    command: "npx",
    args: ["branchcontext-server"],
  };

  writeFileSync(mcpPath, JSON.stringify(config, null, 2) + "\n", "utf8");
  console.log(`Registered branchcontext in ${mcpPath}`);
  console.log("Restart Claude Code (or your MCP client) to pick it up.");
}

function show(branchArg?: string) {
  const branch = branchArg ?? getCurrentBranch();
  const entries = readEntries(branch);

  if (entries.length === 0) {
    console.log(`No handoff history for branch "${branch}" yet.`);
    return;
  }

  for (const [i, e] of entries.entries()) {
    console.log(`\nSession ${i + 1} — ${e.agent}${e.model ? `/${e.model}` : ""} — ${e.timestamp}`);
    console.log(`  Summary: ${e.summary}`);
    if (e.decisions.length) console.log(`  Decisions: ${e.decisions.join("; ")}`);
    if (e.risksFlagged.length) console.log(`  Risks flagged: ${e.risksFlagged.join("; ")}`);
    if (e.todos.length) console.log(`  TODOs: ${e.todos.join("; ")}`);
    if (e.filesTouched.length) console.log(`  Files touched: ${e.filesTouched.join(", ")}`);
  }
}

switch (command) {
  case "init":
    init();
    break;
  case "show":
    show(arg);
    break;
  default:
    console.log("Usage: branchcontext <init|show [branch]>");
    process.exit(command ? 1 : 0);
}
