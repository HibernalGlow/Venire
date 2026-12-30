# 20261230-r166_hel-test-site-regress

- Task: `V29-R166-HEL-TEST-SITE-REGRESS` — 非法路由回归单测
- Status: Completed (files written; build/test/commit deferred to host AGY)

## Changed Files
- Added: `nsh/workbench/SiteArchetypeInvalidRoute.test.ts`
- Added: `nsh/migration/handoffs/20261230-r166_hel-test-site-regress.md`

## Coverage
- Valid `allowsTabName("pixiv", ...)` routes: `recommend`, `discover`, `ranking`, `following`, `search`, `keep`, `watchlater`, `wulfperl`, `library`, `settings` (with default and explicit `allowDiscoverForLegacy` true/false).
- Invalid `allowsTabName("pixiv", ...)` routes: `"unknown_route"`, `"__invalid__/404"`, `""`, `"   "`, `"chats"`, `"feed"`, `"recommend/../admin"` (with default and explicit `allowDiscoverForLegacy` true/false).
- Mixed-case and whitespace normalization checks across both valid and invalid routes.

## Constraints Check
- Read-only references inspected: `nsh/workbench/src/siteArchetype.ts`, `nsh/workbench/SiteArchetypeTransition.test.ts`.
- Uses only `nsh/test` (`expect`, `test`) and `./src/siteArchetype` (`allowsTabName`); no `node:*`, no `.toString()`, no `expect.objectContaining`.
- No edits to `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88` Telegram code, or `done_queue.jsonl`.
- No shell commands, `run_command`, `grep_search`, or `list_dir` invoked.

## Host AGY Verification Hint
- Run `SiteArchetypeInvalidRoute.test.ts` via the workbench `nsh/test` runner.
