# V29-R181-HEL-PORT-SHARED-DL Handoff

- **Date**: 2026-12-29 (batch `20261230-r181_hel-port-shared-dl`)
- **Output**: `nsh/packages/venire-ui/src/components/downloads/shared_download_parity.ts`
- **Sources** (`flutter/packages/venire_shared_download/lib/src/`):
  - `shared_download_models.dart`
  - `shared_download_site_registry.dart`
  - `shared_download_coordinator.dart`
  - `freya_shared_download_store.dart`

## 已复刻 Flutter 同名符号（6 个核心 + 配套接口）

1. `SharedMediaKind` — 6 类枚举值 (`image`/`animation`/`video`/`archive`/`document`/`audio`)、`isVideo`、`isAnimated`、`fromExtension`、`parseLabel`。
2. `SharedDownloadAsset` — 只读资产描述符 (`source`/`workId`/`slot`/`variant`/`kind`/`format`/`path`/`sizeBytes`/`updatedAtMs`/`sourceUrl`)、`toJson`、`fromJson`、`isVideo`、`isAnimated`。
3. `SharedDownloadSiteTask` — 外部站点统一任务快照（冻结 `tags`、`status`、`progress`、`completedUnits`、`totalUnits`、`nativeTaskKey`、`nativeNumericId`、`errorMessage`、`outputPath`、`coverUrl`、`sourcePlugin`、`updatedAtMs`）。
4. `SharedDownloadSiteRegistry` — 进程内单例注册表 (`instance`)，含 `registerProvider`/`unregisterProvider`/`notifySiteUpdated`/`addListener`/`removeListener`/`onChanged`/`providers`/`hasSite`/`tasksForSite`/`allTasks`/`findTask`/`handlesTaskId`/`togglePauseTask`/`retryTask`/`cancelTask`。
5. `SharedDownloadTransferCoordinator` — 真实 singleflight 去重协调器 (`isInFlight`/`resolveOnce`/`clearForTest`)。
6. `FreyaSharedDownloadStore` — 共享下载索引读写与原子 `.part` 发布 (`fromFreyaRoot`/`sanitizeSegment`/`normalizeFormat`/`extractExtension`/`assetMapKey`/`indexFilePath`/`legacyPixivIndexPath`/`sharedFallbackAssetPath`/`isPublishedFile`/`atomicWriteBytes`/`atomicCopyFile`/`registerAsset`/`findAsset`/`listWorkAssets`)，通过 `SharedDownloadFsAdapter` 注入宿主持久化能力（默认附带真实 `Map<string, Uint8Array>` 内存适配器 `createInMemorySharedDownloadFsAdapter`）。

## 配套导出类型/接口

- `SharedDownloadSiteProvider`
- `SharedDownloadFsAdapter` / `createInMemorySharedDownloadFsAdapter`
- `SharedDownloadAssetJson` / `SharedDownloadAssetInit`
- `SharedDownloadSiteStatus` / `SharedDownloadSiteTaskInit`
- `FreyaSharedDownloadStoreOptions`

## 约束自检

- 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- 零编译/零命令执行，构建与测试交由宿主机 AGY 兜底。
