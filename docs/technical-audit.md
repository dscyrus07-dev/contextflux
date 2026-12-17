# Technical Audit — ContextFlux

| Field | Value |
| --- | --- |
| Source repository | https://github.com/divyanshu-iitian/ContextFlux |
| Audited commit | `58ae183` (`chore(deps-dev): bump tsx from 4.23.1 to 4.23.13`, v0.1.0) |
| License | MIT, copyright Divyanshu (2026) |
| Audit result | README claims verified against implementation; one parsing bug and one retrieval-quality defect found and fixed |
| Derivative maintainer | Maintained and extended by Cyrus |

## 1. What the project does

ContextFlux is a local, offline context engine for coding agents. It indexes a repository,
classifies the caller's workflow (explore, code2test, comment2context, trace2code,
edit2ripple), fuses four independent rankings with reciprocal-rank fusion, and renders a
source-cited evidence packet under a measured GPT-4o token budget. It ships as a library
(`ContextFlux`), a CLI (`contextflux`), and a read-only MCP server (`contextflux-mcp`).

## 2. Why it exists

Coding agents waste context on irrelevant files. Different tasks need different evidence:
tests for implementation, dependencies for traces, importers for edits. ContextFlux encodes
that as retrieval modes and returns only cited ranges, with measured token counts and
provenance signals, instead of packing the whole repository.

## 3. Main features verified in code

- Incremental index in `.contextflux/index.json` with byte/mtime fast path and SHA-256
  content-hash fallback; atomic rename-based writes.
- File discovery prefers `git ls-files` (tracked + untracked, honoring `.gitignore`) with a
  recursive fallback; rejects symlinks, binaries (NUL-sample check), ignored directories,
  lock/generated files, and oversized files.
- Fixed-window chunking (100 lines, 12-line overlap) with regex symbol/import extraction
  and per-chunk term frequencies.
- Import graph for JS/TS, Python, Rust, Go, Java, Kotlin, Ruby, PHP specifiers plus
  unique-stem test↔source pairing (`tests`/`tested-by`, `imports`/`imported-by`).
- BM25-style lexical ranking, path/symbol ranking, multi-hop graph propagation from
  mentioned/lexical/dirty anchors with per-intent relation weights, and an intent prior;
  fused with RRF (k=60), per-intent family weights, per-file cap of 2.
- `context()` enforces the budget against the fully rendered packet (header included) by
  greedy insertion plus binary-search cropping; emits a verification warning when top
  candidates are closely ranked.
- `map()` emits a centrality-sorted, token-bounded repository map without file bodies.
- `benchmark()` reports MRR, Recall@5/10, budgeted context yield, and lift over a plain
  lexical baseline.
- MCP server exposes four read-only tools with explicit data-boundary descriptions;
  annotations declare read-only/idempotent/no-open-world.

## 4. Execution flow

`CLI/MCP → ContextFlux → current(refresh?) → buildIndex → discoverFiles → chunkFile →
buildRelations → saveIndex → searchIndex → [lexical, path, graph, intent] → fuse →
readIndexedSlice → render (budget-enforced) → ContextPacket`

`context()` re-reads cited slices from disk at packet time and re-validates that each path
still resolves inside the real root.

## 5. Dependencies

Runtime: `@modelcontextprotocol/sdk`, `gpt-tokenizer` (gpt-4o model), `zod`.
Dev: `typescript`, `tsx`, `vitest`, `@vitest/coverage-v8`, `@types/node`.
Integrations: git (discovery and dirty detection), MCP stdio clients.
No network calls, embeddings, or hosted services — verified in source.

## 6. Tests and CI

Baseline (upstream, before changes): `tsc --noEmit` clean; vitest 8 passed; `npm audit`
reported 17 vulnerabilities (3 critical, 6 high) concentrated in `@modelcontextprotocol/sdk`,
`cross-spawn`, `fast-uri`, `body-parser`, and the vitest toolchain.

After the implemented changes: vitest 17 passed across 5 files; `npm audit` clean;
`npm run check`/`build` clean; CLI index/context smoke-tested on this repository.

CI (`.github/workflows/ci.yml`) runs check/test/build on Node 20/22/24 plus `npm pack
--dry-run`. Not yet observed on the destination repository.

## 7. Findings addressed by Cyrus

1. **Rename parsing defect in `changedPaths`.** With `--porcelain -z`, a rename emits two
   records (`R  <new>` then bare `<old>`); the old record was blindly truncated by
   `slice(3)`, injecting a bogus path fragment into the dirty set. `parseStatusPaths` now
   accepts only status-prefixed records, `changedPaths` passes `--no-renames`, and the
   behavior is unit-tested.
2. **Tail-dropping crop in `context()`.** Over-budget chunks were always truncated to
   `lines.slice(0, middle)`, discarding evidence near the bottom of a 100-line chunk.
   Cropping now picks the relevance-weighted window (query-term density) at each size step
   of the budget binary search, and adjusts the cited `startLine`/`endLine` accordingly.
   Covered by a regression test with a marker at the bottom of a 93-line file.
3. **Vulnerable dependencies.** `npm audit fix` plus an explicit vitest/`coverage-v8`
   4.1.12 bump cleared all 17 findings (now 0). `@modelcontextprotocol/sdk` moved to 1.32.x.
4. **Version drift.** `--version` and the MCP server version now read `package.json`.
5. **Coverage gaps.** Added deterministic tests for `files.ts` and `store.ts`, matching the
   repository's contributor requirement for file-filtering and cache-validation tests.

## 8. Remaining limitations (unchanged upstream design)

- Import extraction is regex-based, not a compiler; dynamic imports, aliases, and runtime
  wiring do not form edges.
- Retrieval is lexical/structural; semantic paraphrases without shared terms are missed.
- Test↔source pairing requires a unique stem match; ambiguous names are skipped.
- `changedPaths` freshness boosting assumes a git worktree; it is a no-op elsewhere.
- Single-process, local-only index; not a shared service.
- The MCP server trusts `CONTEXTFLUX_ROOT` as its confinement boundary.

## 9. Attribution and license assessment

MIT license permits modification and republication with the notice preserved. `LICENSE` is
unchanged. Divyanshu remains the package author; Cyrus is listed as a contributor in
`package.json`, `glama.json`, and README attribution.
