# Handoff: X Workspace Backend Wiring (`xClient` + `XWorkspaceHost`)

- **From**: gemini
- **To**: coordinator
- **Date**: 2027-01-01
- **Scope**: `nsh/workbench/src/xClient.ts`, `nsh/workbench/src/XWorkspaceHost.tsx`, `nsh/workbench/src/AppWorkspacePages.tsx`

## Changes
1. **`nsh/workbench/src/xClient.ts`** (new):
   - Typed RPC wrapper over `dispatchRpc` for existing `ptilo-engine` endpoints (`x.capabilities`, `x.session.local.read`, `x.browser.open`, `x.session.importFromBrowser`, `x.session.importBrowserJson`, `x.session.revoke`, `x.homeTimeline`, `x.followingTimeline`, `x.bookmarkTimeline`, `x.searchPosts`, `x.userTimeline`, `x.userById`, `x.userByHandle`).
   - Automatic offline/error fallback to `social_cache.x.timeline`, `social_cache.x.search`, and `social_cache.x.user`.
   - Safe normalizers (`mapRawXPost`, `mapRawXUser`) converting raw Rust JSON payloads into `XFeedPostItem` / `XUserResultItem`.
2. **`nsh/workbench/src/XWorkspaceHost.tsx`** (new):
   - Replaces the unwired `待接入数据源` placeholder with `dataSourceReady={true}` inside `Tree__PtiloXPageState_build`.
   - Wires `home`, `following`, `search`, `notifications`, `lists`, `dm`, `account` (browser login, cookie import, revoke, capabilities, profile timeline preview), and inline author profile (`Tree__XUserProfileViewState_build`).
3. **`nsh/workbench/src/AppWorkspacePages.tsx`**:
   - Routes `x:settings` directly to `PtiloSettingsPage` (matching `PtiloStandaloneSiteShell` in Flutter).
   - Routes all other `x:*` views to `XWorkspaceHost`.

## Honest Gaps / Notes
- `x.searchUsers`, `x.notifications`, `x.lists`, and `x.dmRooms` are not currently exposed in `vendor/ptilo/rust/crates/ptilo-engine/src/x_rpc.rs`; those UI tabs render their empty/honest states without faking data.
- `task check:nsh`, `task test:nsh`, and Zeron screenshot parity were **not** executed in this sandboxed environment; please run locally.
