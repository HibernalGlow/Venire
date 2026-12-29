# V29-R89-HEL-FIX-NSH56-RETRY Handoff

- **Task**: `V29-R89-HEL-FIX-NSH56-RETRY` (replaces timed-out R86)
- **Date**: 2026-12-29
- **From**: Helium worker (`--neon-limited`)
- **To**: `coordinator`
- **Status**: READY_FOR_HOST_TEST (zero `node:*` / `bun:test` imports; awaiting host `nsh test` re-run)

## Scope & Guardrails

- Modified **only**: `nsh/workbench/Nsh56SearchDialectContract.test.ts`
- Source code untouched; `vendor/` untouched; shared hotspots (`nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`) untouched; `App.tsx` untouched.
- No `git commit`.
- No `done_queue.jsonl` update (explicitly excluded by prompt).

## Root Cause & Fix

Host `nsh test Nsh56SearchDialectContract.test.ts` failed with:

```
nsh has no module 'node:fs'
```

Changes applied to `nsh/workbench/Nsh56SearchDialectContract.test.ts`:

1. Removed `import { describe, expect, test } from "bun:test"`, `import { readFileSync } from "node:fs"`, `import { resolve } from "node:path"`, `REPO_ROOT` (`import.meta.dir`), `readRepoFile`, and `extractBlock`.
2. Switched to `import { expect, test } from "nsh/test"` with top-level `test(...)` blocks (matching `Nsh55LocalRankingContract.test.ts` and `search/searchFilterAndError.test.ts`).
3. Replaced `node:fs` source-reading assertions with direct pure TypeScript imports and runtime assertions:
   - `PtiloSearchSmartRouter.ts`: `parsePtiloSmartRoute`, `resolvePtiloSmartSuggestions`, `chipsFromSearchQuery`, `commitDraftIntoChips`, `searchTypeSupportsTagChips`, `searchTypePlaceholderForMode`
   - `search_filter_helpers.ts`: `resetSearchFilterDefaults`, `DEFAULT_SEARCH_FILTER_CRITERIA`, `countActiveSearchFilters`, `buildEmptySearchGuidance`
   - `searchErrorHelpers.ts`: `formatSearchErrorMessage`, `resolveBackendUnavailableMessage`, `classifySearchError`
   - `SearchGroupingAdapters.tsx`: `ptiloTagCategoryInfo` (all 11 required semantic categories + unmapped fallback) & `ptiloFormatSearchTimelineTime` (0 / today / yesterday / same year / previous year)
   - `searchBackend.ts` / `searchBackendHelpers.ts`: `SOURCE_OPTIONS`, `sourceToProviderId` (5 sites), `applyUsersTier`, `parseMinBookmarks`, `normalizeCursor`, `extractRawList`, `normalizeTagList`, `createSearchRequestGuard`, plus type-checked `HistoryItem` / `PresetItem` R81 baseline shape checks
   - `search_tokens.ts`: `PTILO_SEARCH_SOURCES` enum drift check against `SOURCE_OPTIONS` (`all_prisma` vs `Konachan`)
   - Kept inline constant snapshots for `HISTORY_RPC_METHODS` (5) and `PRESET_AND_LOCAL_RPC_METHODS` (8) without `node:fs`.

## Verification

- **Directories connected**: `/Users/glow/Base/Code/Freya/Venire`, `/Users/glow/.local/zeron-cli`, `/Users/glow/.zeron`
- **Skill read**: `.agents/skills/flutter-to-nsh-migration/SKILL.md`
- **Zeron CLI status** (`/Users/glow/.local/zeron-cli/zeron status`):
  - `Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` (did not retry).
- **Import scan** (`grep -nE 'node:|bun:test|import\.meta\.dir' nsh/workbench/Nsh56SearchDialectContract.test.ts`):
  - Zero code imports of `node:*`, `bun:test`, or `import.meta.dir` (only comment lines 5, 6, 15, 63 mention them).
- **Git status**:
  - `?? nsh/workbench/Nsh56SearchDialectContract.test.ts` (no other modified files in scope).
- **Host `nsh test` run**:
  - Command: `/Users/glow/.nsh/bin/nsh test Nsh56SearchDialectContract.test.ts`
  - Result: **Blocked by sandbox** (`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`, exit `126`).
  - **Action for host/coordinator**: Please re-run `nsh test Nsh56SearchDialectContract.test.ts` in `nsh/workbench` (or repo root matching host harness).
