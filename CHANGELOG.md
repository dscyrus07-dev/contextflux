# Changelog

All notable changes to ContextFlux are documented here.

## [Unreleased]

### Changed

- Over-budget evidence chunks are now cropped around a relevance-weighted window
  instead of always keeping the top of the chunk, so cited ranges keep the lines
  that matched the task
- `contextflux --version` and the MCP server version are read from
  `package.json` instead of a hardcoded string
- Repository metadata now identifies this maintained derivative; original
  authorship is unchanged

### Fixed

- `git status --porcelain -z` rename entries produced a bogus dirty path (the
  rename source record was truncated into a path fragment); renames now report
  the destination correctly and parsing is verified by tests
- refreshed dependencies resolve all `npm audit` findings, including
  high-severity advisories in `@modelcontextprotocol/sdk` (now 1.32.x),
  `cross-spawn`, `fast-uri`, `body-parser`, and the vitest toolchain

### Added

- deterministic tests for `parseStatusPaths`, `discoverFiles` filtering
  (binary, generated, oversized, ignored directories), index-store version and
  root validation, and relevance-window cropping in `ContextFlux.context`

## [0.1.0] - 2026-07-30

### Added

- Incremental local repository index with source provenance.
- Task routing for exploration, test discovery, review context, traces, and edit ripple.
- Reciprocal-rank fusion across lexical, path/symbol, graph, and workflow rankings.
- Exact measured context-packet budgets and token reduction reporting.
- Read-only MCP server, CLI, TypeScript library API, and coding-agent skill.
- Reproducible benchmark runner with a plain lexical baseline.
