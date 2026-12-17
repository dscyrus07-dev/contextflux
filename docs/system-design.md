# System Design — ContextFlux

## Overview

ContextFlux is a single-process, offline retrieval engine with three surfaces over one core:

- **Library** (`ContextFlux` in `src/engine.ts`) — the programmatic API.
- **CLI** (`src/cli.ts`) — human-facing commands over the same engine.
- **MCP server** (`src/mcp.ts`) — four read-only stdio tools for coding agents.

All state lives in one JSON document: `.contextflux/index.json` inside the indexed root.

## Module map

| Module | Responsibility |
| --- | --- |
| `files.ts` | Repository file discovery (`git ls-files` → walk fallback), binary/size/symlink filtering, `git status` dirty-path detection |
| `chunker.ts` | Fixed-window chunking (100 lines / 12 overlap), regex symbol and import extraction, per-chunk term frequencies |
| `graph.ts` | Import-specifier resolution to repo paths, suffix matching, test↔source stem pairing, relation emission |
| `indexer.ts` | Incremental index build: stat fast path → SHA-256 verify → chunk/relation rebuild → atomic save |
| `intent.ts` | Workflow classifier, mentioned-path extraction, query terms, test/config path heuristics |
| `retrieval.ts` | Four ranking families + RRF fusion + per-file diversity cap |
| `store.ts` | `index.json` load/save with version/root validation and atomic writes |
| `text.ts` | GPT-4o token counting, term normalization (camel/snake splitting, stop words), language detection |
| `engine.ts` | `ContextFlux` facade: search/context/map/stats/benchmark, budget enforcement, citation re-reading |
| `cli.ts` / `mcp.ts` | Argument parsing / tool registration over the engine |
| `types.ts` | Shared schema (`RepoIndex`, `ContextPacket`, benchmark report) |

## Index lifecycle

1. `discoverFiles` enumerates candidates, preferring `git ls-files` so `.gitignore` rules
   and untracked files are honored without scanning `node_modules` or build output.
2. Each file is sampled for NUL bytes (binary guard) and skipped when empty or over
   `maxFileBytes` (1 MB default).
3. Unchanged files are reused from the previous index via `(bytes, mtime)`; a SHA-256 of
   content catches mtime-only touches.
4. Changed/new files are chunked; chunk term frequencies fold in path, symbols, and imports.
5. `buildRelations` resolves import specifiers (`./x.js` → `x.ts`, `crate::a::b`, Python
   dotted forms, Go/Java paths) and pairs tests to sources by unique file-stem.
6. The index is written via temp-file + rename, so a crash cannot leave a half-written cache.

## Retrieval pipeline

```text
query ──► resolveIntent (auto|explicit)
      ──► changedPaths (dirty-file freshness signal)
      ──► 4 rankings ──► RRF fusion ──► per-file cap 2 ──► SearchHit[]
         ├ lexical: BM25 over chunk term frequencies (+12% dirty boost)
         ├ path: mentioned paths (+12) / path terms (+2) / symbols (+5)
         ├ graph: anchor propagation through imports/tests edges (2-3 hops)
         └ intent: workflow prior (test files, source files, configs)
```

`context()` then converts hits into cited sections:

- Greedy insertion: first pass allows 1 section per file, second pass 2.
- Budget enforcement is measured against the *rendered* packet, header included.
- When a chunk does not fit whole, a binary search finds the largest window that fits, and
  the window is positioned on the lines densest in query terms (Cyrus change — previously
  the window was pinned to the top of the chunk).
- Sections re-read content from disk with root-containment and symlink re-checks, so the
  packet cannot cite content outside the configured root.

## Data boundaries

- No network access anywhere in the code path; no telemetry; indexed code is never executed.
- Cache files contain source-derived previews — documented as source-confidential.
- MCP tools are read-only and annotated as such; `CONTEXTFLUX_ROOT` is the trust boundary.

## Failure and staleness handling

- Missing/corrupt/mismatched cache → silent rebuild.
- `loadIndex` rejects wrong `version` or `root`.
- Files changed between indexing and citation re-read still produce valid ranges or are
  skipped (`readIndexedSlice` returns undefined → section dropped).
- `index()` deduplicates concurrent builds through a shared in-flight promise.

## Non-goals (verified design intent)

- Not a language server, embedding index, or full coding agent.
- No multi-tenant or remote index serving.
- Scores are ranking artifacts, explicitly not calibrated probabilities.
