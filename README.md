# branchcontext

Git-native, branch-scoped context memory for AI coding agents. Every session logs what it did, why, what's risky, and what's left — any MCP-compatible agent (Claude Code, Cursor, etc.) can read that history back at the start of its next session. No database, no extra infra — the ledger lives in the repo itself, in `.branchcontext/`.

See `PRD.md` for the full spec and `BUILD_PLAN.md` for the build roadmap. This is a v0.1 scaffold — `get_handoff`/`log_handoff` work end-to-end over stdio, nothing else yet.

## Setup

```console
npm install
npm run build
```

Register with Claude Code:

```console
node dist/cli.js init
```

This writes an entry into `.mcp.json` in the repo root pointing at `branchcontext-server`. Restart Claude Code to pick it up.

## CLI

```console
node dist/cli.js show [branch]   # dump the handoff ledger for a branch (defaults to current)
```

## Data model

Each logged entry:

```json
{
  "id": "uuid",
  "branch": "feat/example",
  "baseCommit": "<sha>",
  "timestamp": "ISO8601",
  "agent": "claude-code | cursor | human | ...",
  "model": "claude-sonnet-5",
  "summary": "1-3 sentences",
  "decisions": ["..."],
  "risksFlagged": ["..."],
  "todos": ["..."],
  "filesTouched": ["..."]
}
```

Stored as one JSON line per entry in `.branchcontext/<branch-slug>.jsonl` — commit it like any other file.
