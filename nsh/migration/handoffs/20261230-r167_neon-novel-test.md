# R167 Neon Novel Test Handoff (NSH-60)

- **Task**: `V29-R167-NEON-NOVEL-TEST` — `NSH-60` `novelFacadeAdapter.ts` real-behavior unit tests
- **Date**: 2026-12-30
- **Status**: Ready for host AGY typecheck / `nsh test` / commit

## Files Read
- `nsh/workbench/src/novelFacadeAdapter.ts`
- `nsh/workbench/tsconfig.json`, `nsh/workbench/.nsh/tsconfig.json`, `nsh/workbench/.nsh/types/nsh/test.d.ts`
- `nsh/workbench/App.test.tsx`, `nsh/workbench/App.tsx` (import convention verification)

## Files Created
- `nsh/workbench/NovelFacadeAdapter.test.ts` (pure `nsh/test` `expect, test`, zero `node:*`, zero forbidden assertions/methods)
- `nsh/migration/handoffs/20261230-r167_neon-novel-test.md`

## Coverage Summary
- `decodeNovelReply`: empty/blank/invalid JSON includes method name & `<=160` char snippet; `ok: true` unwraps falsy `data` (`0`, `false`, `""`, `null`) and preserves flat payloads; `ok: false` throws `NovelFacadeError` with `code`/`method`.
- `normalizeNovelError`: string-to-`{ code: "NOVEL_ERROR", message }`, object defaults, non-record `undefined`; error precedence verified (`error.message > message > venire-novel-nshm error on <method>`).
- `assertStyleKeyHex`: valid 16-char hex lowercasing; rejects `0x` prefix, short/long strings, whitespace, and non-hex chars.
- `assertNonEmptyResultsJson`: accepts trimmed non-empty array/object; rejects empty/blank, `[]`, `{}`, malformed JSON, and primitives.
- `runNovelPoCSession`: mock `NovelFacadeLike` verifies local TXT enforces `open_document(source, true)`, `pixiv_markup` passes `false`, full Route B loop + `close_document` in `finally`; mid-session errors always call `close_document` and swallow secondary close failures without masking the primary error; `open_document` failure skips `close_document`.
- `createNovelFacadeAdapter` + `wrapCamelCaseNovelFacade`: verifies camelCase bridge forwarding, default `localTxt = true`, and style-key validation.

## Guardrails Checked
- Zero `run_command` / `grep_search` / `list_dir` calls; zero compilation/commit performed (deferred to host AGY).
- Untouched: `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `App.tsx`, `done_queue.jsonl`.
