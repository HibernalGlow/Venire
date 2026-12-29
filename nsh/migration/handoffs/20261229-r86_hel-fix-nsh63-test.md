# 20261229-r86_hel-fix-nsh63-test

- **Task**: `V29-R86-HEL-FIX-NSH63-TEST`
- **Status**: Done (待宿主 `nsh test` 复跑)
- **Changed files**:
  - `nsh/workbench/Nsh63SkwirReaderBridge.test.ts`
  - `nsh/migration/handoffs/20261229-r86_hel-fix-nsh63-test.md`

## What Changed

1. Replaced `import { describe, expect, test } from "bun:test"` and removed `node:fs` / `node:path` imports in `nsh/workbench/Nsh63SkwirReaderBridge.test.ts`.
2. Switched to `import { expect, test } from "nsh/test"` with pure TS imports from `./src/skwirOpenContract`, `./src/skwirReaderBridge`, and type-only import `import type { WulfperlFileEntry, WulfperlSourceInfo } from "./src/wulfperlBackend"`.
3. Flattened all `describe(...)` blocks into top-level `test("NSH-63 slice1: ...", ...)` cases (14 unit tests retained).
4. Replaced `toMatchObject(...)` with explicit `toBe(...)` / `toEqual(...)` assertions so every matcher matches verified `nsh/test` usage in existing `Nsh*.test.ts` files (`toBe`, `toBeNull`, `toEqual`, `toMatch`).
5. Removed the 3 static `readFileSync(join(import.meta.dir, ...))` filesystem audit tests (`skwirOpenContract.ts`/`skwirReaderBridge.ts` import scan, `ext/venire-skwir-native/{Cargo.toml,src/lib.rs}` scan, `src/AppWorkspacePages.tsx` scan) because the NSH runtime does not expose `node:*` modules or `import.meta.dir`. Those import-isolation checks remain outside `nsh/test` (e.g., `src/skwirReaderBridge.test.ts`).

## Static Checks & Constraints

- No source files modified (`src/`, `packages/`, `ext/` untouched).
- No `vendor/` edits, no shared hotspots touched (`theme.json`, `venire-ui/src/index.ts`, `ledger/`), `App.tsx` untouched.
- No `git commit` performed.
- Verified zero `node:` / `bun:` / `nsh` / native runtime imports in `skwirOpenContract.ts` and `skwirReaderBridge.ts` (`wulfperlBackend.ts` is imported via `import type` only, erased at runtime).

## Runner Verification

- `zeron status`: `Engine: running (pid 695)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654`.
- `ls -la /Users/glow/.nsh/bin/`: `Operation not permitted` (macOS sandbox blocked `~/.nsh`).
- **Pending host rerun**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test Nsh63SkwirReaderBridge.test.ts
  ```
