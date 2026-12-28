# 20261228-r62_nsh48-download-queue

- **Task**: `V28-R62-NSH48-WIRE-DOWNLOAD-QUEUE` (Backlog card: `NSH-48`)
- **Status**: `IN_REVIEW` (source changes & unit test written; dead disconnected copy verified removed; `nsh test` / screenshot parity blocked because `/Users/glow/.nsh/bin/nsh` returns `Operation not permitted` in sandbox and Zeron IPC `127.0.0.1:27654` is not listening)
- **Git commit**: NOT performed (per task instruction)

## 1. Summary of Changes

1. **Removed dead disconnected copy**:
   - `nsh/workbench/pages/PtiloMePage.tsx` (original line 757): replaced `"暂无下载任务 · 未接入实时下载队列"` with state-aware UI:
     - Active/failed strip shown whenever `activeDownloads() > 0 || failedDownloads() > 0` (so failed tasks with retry remain visible even when `activeDownloads() === 0`).
     - Error card (`testID="me_downloads_error_hint"`) when `props.downloadQueueError` is set, with retry button (`testID="me_downloads_error_retry_btn"`).
     - Empty card (`testID="me_downloads_empty_hint"`) displaying `"正在读取下载队列…"` while loading or `"暂无下载任务"` with optional refresh button (`testID="me_downloads_empty_refresh_btn"`).
   - `nsh/workbench/pages/ptilo_me_page_parts.tsx` (original line 279): removed the dead `"未接入"` subtitle inside `MeQuickActionTile`.

2. **Added read-only Rust contract adapter (`venire_state_core` / `freya_download_core`)**:
   - `nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts` (new):
     - Mirrors `core/venire_state_core/src/domain/download.rs` (`DownloadQueueView`, `DownloadSummary`, `DownloadTask`, `DownloadStatus`) and `freya_download_core` / `ptilo-engine` `booru_download.list` records.
     - Pure projection to `PtiloDownloadTaskSummary[]` + `{ activeCount, completedCount, failedCount, progressPct }`.
     - Zero TSX-side filesystem writes or Freya path concatenation; legacy Flutter compatible.

3. **Wired live RPC download queue state into `PtiloMePage`**:
   - `nsh/workbench/src/ptiloDownloadQueue.ts` (new):
     - Calls existing typed RPCs via `dispatch("booru_download.list", {})` and `dispatch("booru_download.resume", { canonicalKey })` (`nsh/workbench/src/ptilo/catalog.gen.ts`).
     - Parses both `freya_download_core` list payloads and `venire_state_core::DownloadQueueView` envelopes.
   - `nsh/workbench/pages/PtiloMePage.tsx`:
     - Added optional props `downloadQueueView?: VenireDownloadQueueView | null` and `downloadQueueError?: string | null`.
     - Derived `tasks`, `activeDownloads`, `completedDownloads`, `failedDownloads`, and `progressPct` from `props.downloadTasks` or `projectVenireDownloadQueue(props.downloadQueueView)`.
   - `nsh/workbench/src/AppWorkspacePages.tsx`:
     - Wired `downloadSnapshot` signal, `refreshDownloadQueue`, and `retryFailedDownloads` directly to `<PtiloMePage />` without touching `App.tsx`.

4. **Added unit tests**:
   - `nsh/workbench/PtiloMeDownloadQueue.test.tsx` (new): covers `normalizeDownloadStatus`, `projectVenireDownloadQueue` (empty, active with progress clamping, failed with error message, completed, cancelled ignored), and `projectFreyaDownloadList`.

## 2. Verification Results

| Check | Command | Exit Code | Result |
|-------|---------|-----------|--------|
| Dead copy removed (`PtiloMePage.tsx` & `ptilo_me_page_parts.tsx`) | `grep -rn "未接入实时下载队列" nsh/workbench/pages/ nsh/packages/venire-ui/src/` & `grep -rn "未接入" nsh/workbench/pages/ptilo_me_page_parts.tsx` | `0` | PASS (`CLEAN`) |
| Zeron CLI status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654` |
| NSH CLI check | `/Users/glow/.nsh/bin/nsh --version` | `0` (shell wrapper) | BLOCKED: `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `node` / `tsc` check | `node --version; npx tsc --version` | `0` | Not available in sandbox PATH |
| Parity screenshots (`compare_parity.py`) | Not run | — | BLOCKED: requires live `nsh` binary / host terminal outside sandbox |

## 3. Remaining Steps (For Host / Coordinator)

1. Run `nsh test PtiloMeDownloadQueue.test.tsx` and `nsh test MeShowcase.test.tsx` in `nsh/workbench/` on a host shell with access to `/Users/glow/.nsh/bin/nsh`.
2. Run `nsh check --offline` in `nsh/workbench/` to verify TypeScript declarations and imports.
3. Capture desktop/mobile `PtiloMePage` screenshots (empty, active, failed/retry states) and run `nsh/migration/tools/compare_parity.py` if marking `VERIFIED`.
4. Note: `vendor/` and `App.tsx` were NOT modified by this task; no `git commit` was run.
