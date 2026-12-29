---
id: 20261229-r79_hel-nsh48-storage-test
from: worker-r79-hel
to: coordinator
task: NSH-48
type: test-handoff
status: open
created: 2026-12-29 07:08
---

# V29-R79-HEL-NSH48-STORAGE-TEST

## 摘要

承接 `20261229-r78_hel-nsh48-storage-slice1.md`，本轮严格保持 **只读核对** `nsh/packages/venire-ui/src/components/downloads/` 下的纯逻辑/契约模块（**未修改** `ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx` 或任何业务源码），并新增纯单测 `nsh/workbench/Nsh48StorageHelpers.test.ts`（`222` 行）：

1. **字节格式化**：覆盖 `ptiloFormatBytes` 的 `0` / 负数 / `NaN` / `±Infinity` 边界及 `B` / `KB` / `MB` / `GB` / `TB` 与超 `TB` 封顶行为。
2. **存储分类与 `.nomedia` 角色契约**：分别核对三处现有实现：
   - `ptilo_download_storage_tiles.tsx`：`formatDownloadRootKindBadge`（camelCase：`fsPath` / `androidMediaStore` / `androidSafTree`）与 `formatNomediaRoleLabel`
   - `PtiloDownloadStorageAdapter.tsx`：`rootKindBadgeLabel`（snake_case：`fs_path` / `android_media_store` / `android_saf_tree`）与 `nomediaRoleLabel`
   - `PtiloDownloadStorageTilesAdapter.tsx`：`formatDownloadRootKindBadge`（变体：`appDefault` / `androidSafTree` / `customDirectory`）
   - 校验 `tiles` 与 `adapter` 的 `.nomedia` 角色文案（`app_data` / `downloads` / `models` / `cache` / 未知角色透传）保持对称。
3. **操作状态机与辅助纯逻辑**：
   - `getDownloadStatusGroup`、`isDownloadTaskActive`、`clampDownloadProgress`
   - `ptiloFilterDownloads`、`ptiloGroupDownloads`（含空标题回退 `#workId` 与空 `sourceDisplayName` 回退 `sourceId`）、`ptiloSortByGroup`
   - `PtiloDownloadSpeedMeter` 状态机：初始 `0` → 首次采样仅建立基线 → 仅统计活跃任务字节增量（忽略 `paused`）→ `ms <= 0` 保持前值 → 字节回退归零不产生负速度 → 无活跃任务归零
   - `isDownloadImagePath`、`resolveNetworkThumbnailUrl`（仅测空串/本地路径/`undefined` 边界，避免在单测文件硬编码外链 URL）、`formatDownloadHistoryTimestamp`（含秒/毫秒时间戳兼容）、`normalizePtiloSaveWhileReadingSiteId`、`ptiloSaveWhileReadingSettingKey`、`ptiloSaveWhileReadingSitesFor`、`getDownloadScheme`

- **只读审计发现（供后续切片收敛）**：`downloads/` 下目前并存 3 套 `FreyaDownloadRootKind` 与徽章文案实现（`tiles.tsx` 的 camelCase、`PtiloDownloadStorageAdapter.tsx` 的 snake_case、`PtiloDownloadStorageTilesAdapter.tsx` 的 `appDefault/customDirectory`）。本轮严格按约束未改动组件源码，留待后续 PR 统一对齐 Rust serde 契约。
- **未触碰红线**：未修改 `ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`App.tsx`（`43` 行）、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`；未写入 `done_queue.jsonl`。
- **验证状态**：**待宿主复跑，不得标为 `VERIFIED`**——沙箱拦截 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`）。

## 实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 备注 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截，待宿主复跑 `nsh test`） |
| `wc -l nsh/workbench/src/App.tsx nsh/workbench/Nsh48StorageHelpers.test.ts nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx` | `0` | `App.tsx=43`、`Nsh48StorageHelpers.test.ts=222`、`ptilo_download_models.ts=434`、`ptilo_download_storage_panel.tsx=657`、`ptilo_download_storage_tiles.tsx=589`（均 `<=1000` 行） |
| `git status --short -- nsh/packages/venire-ui/src/components/downloads/ nsh/workbench/Nsh48StorageHelpers.test.ts nsh/workbench/src/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/` | `0` | 本轮仅新增 `?? nsh/workbench/Nsh48StorageHelpers.test.ts`；`M PtiloDownloadThumbnailAdapter.tsx` 与 `M ptilo_download_storage_panel.tsx` 为 R78 既有改动，`? vendor/ptilo` 与 `m vendor/rossi` 为既有子模块状态，本轮未动 |

## 涉及改动文件

- `nsh/workbench/Nsh48StorageHelpers.test.ts`（新建：`222` 行，纯逻辑单测）
- `nsh/migration/handoffs/20261229-r79_hel-nsh48-storage-test.md`（新建：本只追加 handoff）

## 待宿主复跑事项

- [ ] 在具备 `~/.nsh` 权限的宿主机运行：
  - `nsh test nsh/workbench/Nsh48StorageHelpers.test.ts`
  - `nsh test nsh/workbench/Nsh48StorageContract.test.ts`
- [ ] 后续切片可评估收敛 `downloads/` 下 3 套 `FreyaDownloadRootKind` 与徽章文案实现。
