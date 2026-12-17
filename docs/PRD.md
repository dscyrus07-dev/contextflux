# Product Requirements Document — ContextFlux

## Product objectives

1. Give a coding agent the minimal sufficient evidence for a task, under a hard token budget.
2. Make every selected range auditable (path, lines, signals).
3. Stay fully local: no network calls, no telemetry, no code execution on indexed content.
4. Expose the same engine through library, CLI, and MCP so any agent can adopt it.

## User personas

- **Priya, platform engineer:** runs a custom agent over a 2,000-file monorepo; needs
  bounded context packets and proof of what was selected.
- **Mateo, solo developer:** uses Claude Code; installs the MCP server once and wants
  better answers on unfamiliar code without configuration.
- **Dana, security-sensitive maintainer:** cannot send source off-box; requires documented
  data boundaries and no telemetry.

## User stories

- As an agent operator, I call `get_task_context` with a task and budget so the agent sees
  only cited evidence that fits the window.
- As a debugger, I paste a stack trace and get the source frames plus their import
  neighbors, not the test files that matched the same words.
- As a reviewer, I ask for the blast radius of an edit and receive importers and tests.
- As an evaluator, I run `benchmark` on gold cases and get MRR, recall, and yield against a
  lexical baseline.

## Functional requirements

| ID | Requirement | Status |
| --- | --- | --- |
| FR-1 | Incrementally index a repository into `.contextflux/index.json` | Implemented |
| FR-2 | Classify tasks into 5 retrieval modes + auto | Implemented |
| FR-3 | Fuse ≥3 independent ranking families | Implemented (4) |
| FR-4 | Enforce a measured token budget on rendered packets | Implemented |
| FR-5 | Cite path + line range + signals per section | Implemented |
| FR-6 | Crop oversized chunks without losing the most relevant lines | Implemented (Cyrus) |
| FR-7 | Detect dirty files for freshness-aware ranking, rename-safe | Implemented (fixed by Cyrus) |
| FR-8 | Serve 4 read-only MCP tools over stdio | Implemented |
| FR-9 | Report retrieval metrics vs. a lexical baseline | Implemented |

## Non-functional requirements

- Local-only execution; no network calls or telemetry (verified in source).
- Never execute repository content; treat it as untrusted data.
- Deterministic output: same index + same query → same packet.
- Index writes are atomic; corrupt caches rebuild silently.
- Node.js ≥ 20; no native dependencies.

## Core workflows

```text
index  → discover (git-aware) → filter (binary/size/symlink) → chunk → relations → save
context → intent → 4 rankings → RRF → per-file cap → re-read cited slices →
          greedy insert + relevance-window crop → rendered packet ≤ budget
```

## Acceptance criteria

- `context()` never returns `usedTokens > budgetTokens` (tested at 256 and 512).
- A marker at the *bottom* of a large chunk survives cropping (regression test added).
- Renamed files appear once in the dirty set, under their new path (unit-tested).
- MCP tools list with `readOnlyHint`; `get_task_context` returns structured + text content.
- `npm audit` reports zero vulnerabilities.

## Constraints

- Import resolution is heuristic; it is not a compiler and must not pretend to be one.
- The cache contains source-derived previews and must be treated like source code.
- The public API and index schema may still change before v1 (documented preview status).

## Future scope

- Per-language resolver plugins (tsconfig paths, Python packages, Go modules).
- Optional embedding family as an opt-in ranking signal (must remain local).
- Published external benchmark results on Agent Retrieval Bench.
- A `watch` mode that refreshes the index on file-system events.
