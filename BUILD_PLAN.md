# Build Plan — branchcontext

Companion to PRD.md. This is the actionable, start-today version. Scope is frozen to v1 as defined in the PRD — resist adding anything not listed here until there's real usage.

## Day 0 — Setup (done 2026-07-03)

- [x] Name locked: `branchcontext`. Confirmed clear on npm and GitHub. Went through two rounds of collisions first — `relay`/`relay-mcp` (npm), `handoff-mcp` (npm, live functional competitor), `hanenao/git-handoff` (GitHub, different problem but same vocabulary) — "handoff" as a word is saturated in this space, hence the pivot to `branchcontext`, which also states the actual differentiator (branch-scoped) in the name.
- [x] Repo scaffolded: `package.json`, `tsconfig.json`, `.gitignore`, `LICENSE` (MIT), `README.md` stub
- [x] Dependencies added: `@modelcontextprotocol/sdk`, `zod` + TS/tsx dev tooling
- [x] Bare MCP server built and confirmed running on stdio (`npm run build`, smoke-tested with `node dist/server.js`)
- [ ] **You still need to run `git init` yourself.** My sandbox's OneDrive-mounted view of this folder hit a stuck `.git/config.lock` it couldn't remove (cloud-sync mount quirk, not expected on your actual machine). Just run `git init`, `git add -A`, `git commit -m "Initial scaffold"` locally — if you see a leftover `.git` folder with issues, delete it first.

## Day 1-2 — Storage spike — RESOLVED, flat file chosen

- [x] Decision made without needing the full two-prototype spike: went straight to flat-file storage (`.branchcontext/<branch-slug>.jsonl`, append-only). Git notes were the documented risk in the PRD (no push/fetch by default without explicit refspecs) and that risk didn't need re-proving — flat file has zero setup cost and is trivially diffable/mergeable, which matters more for a v1 someone else has to install in 30 seconds.
- [x] Implemented in `src/storage.ts`: `getRepoRoot`, `getCurrentBranch`, `getHeadSha` (shell out to git), `readEntries`/`appendEntry` (JSONL read/append)
- [ ] Revisit git notes later only if someone explicitly asks for it (e.g., to avoid the ledger showing up as a trackable file at all) — not a v1 concern

## Day 3-5 — Core MCP server — DONE

- [x] `get_handoff(branch)` — implemented in `src/server.ts`, reads entries for the branch (current branch if unspecified), renders a human-readable summary
- [x] `log_handoff(entry)` — validates against the Zod schema in `src/schema.ts`, appends via `storage.ts`
- [x] Schema matches PRD section 6 exactly
- [x] End-to-end tested: simulated a session logging an entry, confirmed `get_handoff`/CLI `show` reads it back correctly, confirmed the server boots on stdio without crashing

## Day 6-7 — CLI + Claude Code integration — MOSTLY DONE

- [x] `branchcontext show <branch>` — implemented and tested, human-readable ledger dump
- [x] `branchcontext init` — implemented (writes `.mcp.json`), not yet tested against a real Claude Code session — do this first once you have a real git repo here
- [x] Dogfooded successfully: Session A did a real task + called `log_handoff`, Session B (after `/clear`) called `get_handoff` and correctly reported back what the prior session did. Core loop confirmed working end to end.

## Week 2 — Docs + soft launch

- [ ] README: problem/solution framing (reuse PRD section 1-2), install steps, 30-second demo GIF
- [ ] Post in Claude Code Discord, Cursor Discord, r/ClaudeAI — ask directly "does this match a pain you have," not just "check out my tool"
- [ ] Collect feedback, adjust schema/API if something's clearly wrong — but don't expand scope yet

## Week 3 — PR summary GitHub Action

- [ ] Action triggers on `pull_request: opened, synchronize`
- [ ] Reads the ledger for the PR's branch, posts/updates one sticky comment
- [ ] Test on 2-3 of your own repos before anyone else sees it

## Week 4 — Public launch

- [ ] Show HN post — lead with the problem, not the tech stack
- [ ] Product Hunt listing
- [ ] Have one real before/after example ready: a session that picked up context correctly and would have failed without it

## Ongoing discipline

- [ ] No static analysis / SAST — that's not this product
- [ ] No auto-merge or write access to code, ever, in v1
- [ ] Track activation weekly: % of repos with a non-empty ledger
- [ ] Freeze scope at v1 once the job starts in August — only build v1.1/hosted tier after organic usage signal, not before
