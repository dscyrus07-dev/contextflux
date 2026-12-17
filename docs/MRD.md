# Market Requirements Document — ContextFlux

*Assumption labels: claims about market size and user counts are not verified research;
they are directional observations. Verify before relying on them for investment decisions.*

## Target users

- **Developers using AI coding assistants** (Claude Code, Cursor, Copilot, Aider, custom
  agents) whose agents burn context on irrelevant files or hit context limits on
  mid/large repositories.
- **Agent framework builders** who need a retrieval layer but do not want to run a daemon,
  embedding model, or hosted index.
- **Teams with privacy constraints** (local-only, no telemetry) that rule out hosted
  code-search services.

## Market problem

Coding agents typically load whole files or broad grep output into the model context.
Consequences:

- higher token cost and latency per task;
- important evidence crowded out by irrelevant code;
- degraded output quality when context windows saturate;
- no provenance — the agent cannot show *why* a file was selected.

## User pain points

- "My agent read 40 files to fix a one-line bug."
- "The agent edited code without seeing the test that guards it."
- "Hosted code indexing is not allowed on this codebase."
- "Embedding-based retrieval misses exact symbol/error matches."

## Existing alternatives

| Alternative | Positioning | Gap ContextFlux targets |
| --- | --- | --- |
| Repomix | Pack the whole repo into an artifact | Selects task-specific ranges instead of packing |
| Serena | LSP-powered semantic navigation | No daemon, language-agnostic, hard token budget |
| Aider repo maps | Built into one agent | Agent-agnostic: library + CLI + MCP |
| Hosted code search / embedding indexes | Semantic retrieval | Local-only, zero keys, offline, provenance-first |

## Product positioning

A small, offline, standards-based (MCP) retrieval layer that returns *measured*,
*source-cited* evidence under a hard token budget — complementary to, not a replacement
for, language servers and coding agents.

## Differentiation

- Hard token budget enforced against rendered output, not estimated input.
- Task-adaptive ranking: five workflow modes plus auto-routing.
- Provenance: every section carries path, line range, and human-readable signals.
- Budgeted context yield metric + lexical baseline for honest evaluation.
- Zero runtime services: one JSON cache file, no API keys.

## Market assumptions (unverified)

- MCP adoption by coding agents continues to grow, making a standards-based context
  tool integratable without custom glue.
- Context-window cost/latency remains a real constraint despite growing window sizes.
- A subset of professional users will keep requiring local-only tooling.

## Opportunities and limitations

- **Opportunity:** ship per-language import resolvers and benchmark datasets to build a
  community evaluation loop.
- **Opportunity:** editor extensions surfacing packets outside of agent flows.
- **Limitation:** regex-based import extraction caps graph quality versus compiler-grade
  tooling.
- **Limitation:** lexical retrieval cannot capture purely semantic matches; positioning
  should stay honest about this.
