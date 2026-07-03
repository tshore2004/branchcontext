// Reads and appends per-branch handoff entries to a JSONL ledger under .branchcontext/ in the repo root.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HandoffEntry, HandoffEntrySchema } from "./schema.js";

function git(args: string[], cwd: string): string {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

export function getRepoRoot(cwd: string = process.cwd()): string {
  return git(["rev-parse", "--show-toplevel"], cwd);
}

export function getCurrentBranch(cwd: string = process.cwd()): string {
  return git(["rev-parse", "--abbrev-ref", "HEAD"], cwd);
}

export function getHeadSha(cwd: string = process.cwd()): string {
  return git(["rev-parse", "HEAD"], cwd);
}

function slugify(branch: string): string {
  return branch.replace(/[^a-zA-Z0-9._-]/g, "__");
}

function ledgerDir(cwd: string = process.cwd()): string {
  const root = getRepoRoot(cwd);
  const dir = join(root, ".branchcontext");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

function ledgerPath(branch: string, cwd: string = process.cwd()): string {
  return join(ledgerDir(cwd), `${slugify(branch)}.jsonl`);
}

export function readEntries(branch: string, cwd: string = process.cwd()): HandoffEntry[] {
  const path = ledgerPath(branch, cwd);
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => HandoffEntrySchema.parse(JSON.parse(line)));
}

export function appendEntry(entry: HandoffEntry, cwd: string = process.cwd()): void {
  const path = ledgerPath(entry.branch, cwd);
  appendFileSync(path, JSON.stringify(entry) + "\n", "utf8");
}
