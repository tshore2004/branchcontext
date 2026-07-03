# PRD: branchcontext — Git-Native Context Memory for AI Coding Agents

**Status:** Draft v1 — 2026-07-03
**Owner:** Thomas

## 1. One-liner

Persistent, git-native memory that lets AI coding agents (Claude Code, Cursor, Windsurf) pick up exactly where the last session left off — and gives PR reviewers a low-noise summary of why a branch looks the way it does.

## 2. Problem

Vibe-coding sessions are stateless between sessions and between agents. Every new session starts blind: it doesn't know why a prior session made a decision, what was tried and reverted, what's intentionally WIP, or what risks were already flagged. Reviewers inherit a diff with no narrative — they either skim and miss things, or drown in noisy generic AI review comments (a documented complaint about existing PR-review bots).

Existing tools solve only one half of this:

- **PR review bots** (CodeRabbit — 2M+ repos, 13M+ PRs reviewed; Greptile — full repo-graph indexing, used at NVIDIA/Meta/Netflix/Brex; Qodo Merge; Cursor BugBot; Anthropic's own "Claude Code Review," shipped March 2026) analyze a diff in isolation. No session memory, no idea what happened three commits ago and why.
- **Emerging agent-memory tools** (engram-mcp, agent-handoff, Mori) solve session continuity, but store state outside git (SQLite, vector DBs, external stores) and don't feed a review layer.

Nobody is doing the narrow thing: memory that lives *inside git itself* and doubles as the source of truth for a low-noise PR summary.

## 3. Target user (v1)

Solo devs and small teams running AI coding agents across multiple sessions or parallel worktrees on the same repo — the audience already active in the Claude Code / Cursor / Windsurf communities.

## 4. Why this, why now (competitive positioning)

| | Storage | Cross-agent | PR-aware | Notes |
|---|---|---|---|---|
| CodeRabbit / Greptile / Qodo | N/A (stateless diff review) | N/A | Yes | Multi-year moat on static analysis — don't compete here |
| engram-mcp | SQLite + embeddings | Yes | No | Not git-native, no PR integration |
| agent-handoff | External store | Yes | No | Not git-native |
| Mori | External store | Yes | No | Not git-native |
| handoff-mcp (npm, shipped) | SQLite `context.db` | Yes (Claude/Gemini/Copilot/Codex) | No | Closest existing competitor — nearly identical pitch ("pick up where the previous LLM left off"), but project-level not branch-scoped, requires Bun, db can drift out of sync with code, no PR integration |
| **branchcontext (this)** | **git notes / in-repo file** | **Yes (any MCP client)** | **Yes (thin, summary-only)** | Portable, self-hostable, no extra infra, branch-scoped, versioned with the code itself |
| hanenao/git-handoff (GitHub, shipped) | N/A (mechanical worktree mover) | N/A | No | Not a competitor — solves a different problem (moving a branch between local and an AI worktree so it isn't checked out twice), no content/decision logging, no PR integration. Noted only because of naming proximity. |

Positioning: infrastructure other tools can read from, not a CodeRabbit/Greptile competitor. The git-native storage is the actual differentiator — it survives without the tool installed (`git notes show`, `cat .handoff/*.jsonl`), needs no external database, and is trivially self-hostable.

## 5. Scope

### v1 — ship first (days, not weeks)

- `branchcontext` MCP server (Node/TS)
  - `get_handoff(branch)` → ordered list of past handoff entries for that branch (walk back through merge-base if the branch is new)
  - `log_handoff(entry)` → appends a structured entry (see data model below)
  - Storage: git notes (`refs/notes/handoff`) if the week-1 spike shows acceptable friction, otherwise a flat file at `.handoff/<branch-slug>.jsonl` (append-only, human-diffable)
- CLI wrapper: `npx branchcontext init`, `branchcontext log`, `branchcontext show <branch>` — for agents that can't speak MCP directly, and for humans to inspect the ledger
- Docs + a config snippet to auto-register the MCP server with Claude Code (`.mcp.json`)

### v1.1 — next, once the core loop is validated

- GitHub Action: on `pull_request: opened/synchronize`, read the ledger for that branch, post/update a single sticky PR comment (session summary, flagged risks, remaining TODOs)
- `.branchcontext.yml` config for optional guardrails (e.g., require a `risksFlagged` entry before allowing a commit)

### Explicitly out of scope for v1

- Full diff/static analysis or SAST scanning — that's Greptile/CodeRabbit's moat, not worth rebuilding
- Auto-approve, auto-merge, or any write access to code
- Cross-repo/org dashboard — that's the paid v2, not v1
- Every agent on day one — target Claude Code + Cursor first, expand after traction

## 6. Data model

```json
{
  "id": "uuid",
  "branch": "feat/auth-refactor",
  "baseCommit": "<sha>",
  "timestamp": "ISO8601",
  "agent": "claude-code | cursor | windsurf | human",
  "model": "claude-sonnet-5 | ...",
  "summary": "1-3 sentence summary of the session",
  "decisions": ["string"],
  "risksFlagged": ["string"],
  "todos": ["string"],
  "filesTouched": ["path"]
}
```

## 7. User flows

1. **Session start** — agent calls `get_handoff(branch)`, receives prior entries, incorporates them into context.
2. **Session end / checkpoint** — agent (or human) calls `log_handoff({...})`; entry is appended to the git notes ref or ledger file.
3. **PR opened** — GitHub Action reads the ledger for the branch, posts one comment: sessions logged, key decisions, flagged risks, remaining TODOs.
4. **Manual inspection** — `branchcontext show <branch>` any time, no agent required.

## 8. Success metrics (v1)

- npm installs / GitHub stars, first 30 days
- % of repos with a non-empty ledger after first use (activation)
- Unsolicited screenshots/posts of it catching or preserving something useful

## 9. Business model

- OSS core (MIT) — free forever, this is distribution, not revenue
- Paid hosted tier (post-traction, not v1): cross-repo/org dashboard, full-history retention and search, team-wide agent activity feed
- Do not attempt to monetize v1 — adoption and trust first

## 10. Go-to-market

- Launch narrative: "agents keep forgetting what happened two sessions ago — here's the fix," backed by one real before/after example
- Channels: Claude Code / Cursor / Windsurf Discords, r/ClaudeAI, r/cursor, Hacker News (Show HN), Product Hunt, build-in-public posts on X/dev.to
- Move fast — this space is being built by multiple people in parallel right now; visibility now beats polish later

## 11. Risks

- **Competitive:** `handoff-mcp` is already live on npm with nearly identical positioning ("pick up where the previous LLM left off," multi-agent support) — it's SQLite-based and project-level rather than git-native/branch-scoped, so the gap is real, but it has a head start on installs and mindshare. engram-mcp / agent-handoff / Mori could also add git-native storage or PR integration first. Mitigate by shipping narrow, fast, and leading with "git-native" as the core pitch, not "shared memory" generically.
- **Naming:** "handoff" as a word is saturated in this space (`handoff-mcp`, `agent-handoff`, `hanenao/git-handoff`, and OpenAI Codex's own built-in "handoff" feature all use it) — this is why the product is named `branchcontext` instead, despite "handoff" being the more intuitive description of what it does internally.
- **Platform:** Anthropic/Cursor could absorb this natively, as happened with checkpoints. Git-native + agent-agnostic is the defense, not a guarantee.
- **Technical:** git notes don't sync by default (`git push`/`fetch` won't move them without explicit refspecs) — this is the single biggest technical risk to validate in the week-1 spike. Flat-file fallback exists for a reason.
- **Adoption:** only matters to people already running multi-session/multi-agent workflows — a narrow but vocal, highly online audience.

## 12. Timeline

Thomas graduates and starts full-time at OSU Wexner Medical Center in ~August 2026 — roughly 4-6 weeks of runway before nights/weekends becomes the only available time.

- **Week 1:** storage spike, bare MCP server (get/log), dogfood on this repo
- **Week 2:** CLI, docs, register with Claude Code, post in 1-2 Discords for early feedback
- **Week 3:** GitHub Action for PR summary
- **Week 4:** Show HN / Product Hunt launch
- **After job starts:** freeze scope at v1 until real usage signal appears; only then consider v1.1/hosted tier

## 13. Open questions

- ~~Final product name~~ — resolved: **`branchcontext`**, confirmed clear on npm and GitHub as of 2026-07-03. (`relay`, `relay-mcp`, `handoff-mcp`, `gitrelay`, `contextlog`, `agent-handoff`, and `git-handoff` were all taken or already in use by adjacent/competing projects.)
- git notes vs. flat-file storage — decide via week-1 spike, don't debate it longer than a day
- Claude Code only at launch, or Cursor too — bias toward the smaller surface for a faster first ship
