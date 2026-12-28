# 20261228-r62_nsh44-silent-catch

- **Task**: `V28-R62-NSH44-FIX-SILENT-CATCH`
- **Status**: `IN_REVIEW` (code & syntax verified; `nsh test` blocked by missing `cargo` in sandbox)
- **Git commit**: NOT performed (per task instruction)

## 1. Summary of Changes (11 silent `.catch(() => {})` removed)

| File | Original Line | Operation | Replacement |
|------|---------------|-----------|-------------|
| `nsh/workbench/src/appBackendController.ts` | 190 | `fetchAuxiliaryRecommendations("artist", ...)` | `console.warn` + `auxiliaryError.set(msg)` (cleared before call, exported on controller) |
| `nsh/workbench/src/appBackendController.ts` | 252 | `fetchTrendingTags(FALLBACK_COVERS)` | `console.warn` + `trendingTagsError.set(msg)` (keeps fallback tags, exported) |
| `nsh/workbench/src/appBackendController.ts` | 267 | `fetchArtworkDetail(art)` | seq/id-guarded `console.warn` + `detailError.set(msg)` (keeps base detail, cleared in `openDetail`/`closeDetail`, exported) |
| `nsh/workbench/src/appBubblesController.ts` | 146 | `rpc("bubbles.save", ...)` | `console.warn` + `lastError.set("bubbles.save: ...")` (exported) |
| `nsh/workbench/src/appBubblesController.ts` | 261 | `rpc("bubbles.clear", ...)` | `console.warn` + `lastError.set("bubbles.clear: ...")` (exported) |
| `nsh/workbench/src/ptiloBackend.ts` | 289 | `dispatchRpc("media.prefetch_images", ...)` | `console.warn` with URL count and error message |
| `nsh/workbench/src/ptiloBackend.ts` | 608 | `dispatchRpc("search.history.record", ...)` | `console.warn` with source label and error message |
| `nsh/workbench/App.tsx` | 119 | `sharedStore.setDarkMode(...)` | `reportShellError("setDarkMode", err)` (`console.warn` + `shellError.set(...)`) |
| `nsh/workbench/App.tsx` | 123 | `sharedStore.setSidebarExpanded(...)` | `reportShellError("setSidebarExpanded", err)` |
| `nsh/workbench/App.tsx` | 137 | `sharedStore.saveSession(...)` | `reportShellError("saveSession", err)` |
| `nsh/workbench/App.tsx` | 158 | `sharedStore.switchActiveWorkspace(...)` | `reportShellError("switchActiveWorkspace", err)` |

### Unit Test Added
- `nsh/workbench/src/appBubblesController.test.ts`: added `"appBubblesController surfaces bubbles.save and bubbles.clear errors instead of swallowing them"` verifying `lastError()` and `console.warn` output on RPC rejection.

### Constraints Check
- `nsh/workbench/App.tsx`: `432` lines (`<= 600` target).
- No changes to `vendor/`, `nsh/theme.json`, `nsh/packages/venire-ui/`, or Flutter files.
- No `git commit`.

## 2. Verification Results

| Command | Exit Code | Result |
|---------|-----------|--------|
| `grep -nE '\.catch\(\(\) => \{\s*\}\)' nsh/workbench/src/appBackendController.ts nsh/workbench/src/appBubblesController.ts nsh/workbench/src/ptiloBackend.ts nsh/workbench/App.tsx` | `0` | `ZERO_SILENT_CATCHES` |
| `bun build --no-bundle <each of the 4 modified files> --outdir /tmp/nsh44_syntax_check` | `0` | `ALL_SYNTAX_OK` (all 4 files transpiled cleanly) |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: not running`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh test App.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` (`/Users/glow/.cargo/bin` returned `Operation not permitted` in sandbox) |
| `/Users/glow/.nsh/bin/nsh test BubblesShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `/Users/glow/.nsh/bin/nsh test src/appBubblesController.test.ts` | `1` | `venire-ptilo-native` not linked under `src/` target (must run from app root with `cargo` available) |

## 3. Diff Stat
```
 nsh/workbench/App.tsx                          | 21 ++++++++++++---
 nsh/workbench/src/appBackendController.ts      | 29 ++++++++++++++++++---
 nsh/workbench/src/appBubblesController.test.ts | 36 ++++++++++++++++++++++++++
 nsh/workbench/src/appBubblesController.ts      | 14 ++++++++--
 nsh/workbench/src/ptiloBackend.ts              | 10 +++++--
 5 files changed, 99 insertions(+), 11 deletions(-)
```

## 4. Remaining Follow-Up (Unsandboxed / Host with `cargo`)
- Run from `nsh/workbench`: `nsh test App.test.tsx BubblesShowcase.test.tsx` and confirm exit code `0`.
- Pure logic cleanup task; no visual/layout changes or screenshot parity capture required.
