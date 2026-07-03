#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getCurrentBranch, getRepoRoot, readEntries } from "./storage.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const [, , command, arg] = process.argv;

function init() {
  const root = getRepoRoot();
  const mcpPath = join(root, ".mcp.json");
  const config = existsSync(mcpPath) ? JSON.parse(readFileSync(mcpPath, "utf8")) : {};

  // Points at the local build directly. This package isn't published to npm
  // yet, so "npx branchcontext-server" doesn't resolve to anything - once
  // it's published, this can switch back to npx for portability.
  config.mcpServers ??= {};
  config.mcpServers.branchcontext = {
    command: "node",
    args: [join(__dirname, "server.js")],
  };

  writeFileSync(mcpPath, JSON.stringify(config, null, 2) + "\n", "utf8");
  console.log("Registered branchcontext in " + mcpPath);
  console.log("Restart Claude Code (or your MCP client) to pick it up.");
}

function show(branchArg?: string) {
  const branch = branchArg || getCurrentBranch();
  const entries = readEntries(branch);

  if (entries.length === 0) {
    console.log('No handoff history for branch "' + branch + '" yet.');
    return;
  }

  for (const [i, e] of entries.entries()) {
    const label = e.model ? e.agent + "/" + e.model : e.agent;
    console.log("\nSession " + (i + 1) + " - " + label + " - " + e.timestamp);
    console.log("  Summary: " + e.summary);
    if (e.decisions.length) console.log("  Decisions: " + e.decisions.join("; "));
    if (e.risksFlagged.length) console.log("  Risks flagged: " + e.risksFlagged.join("; "));
    if (e.todos.length) console.log("  TODOs: " + e.todos.join("; "));
    if (e.filesTouched.length) console.log("  Files touched: " + e.filesTouched.join(", "));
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
