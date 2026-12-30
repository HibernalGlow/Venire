# V29-R157-HEL-TEST-DL-MODEL 回执

- **任务**: 为 `ptilo_download_models.ts` 新增纯 TS 单元测试（`nsh/test` 写法）
- **新增文件**:
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.test.ts`
  - `nsh/migration/handoffs/20261230-r157_hel-test-dl-model.md`
- **覆盖范围**:
  - 主题与默认标签：`getDownloadScheme`、`PTILO_DOWNLOAD_SCHEME_DARK/LIGHT`、`DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS`
  - 状态与进度：`getDownloadStatusGroup`、`isDownloadTaskActive`、`clampDownloadProgress`
  - 格式化/过滤/分组：`ptiloFormatBytes`、`ptiloFilterDownloads`、`ptiloGroupDownloads`、`ptiloSortByGroup`
  - 测速器：`PtiloDownloadSpeedMeter`（基线采样、非正间隔忽略、增量聚合、回退归零、空闲重置）
  - 缩略图与时间戳：`isDownloadImagePath`、`resolveNetworkThumbnailUrl`、`formatDownloadHistoryTimestamp`（含秒级归一化、本地时区无关构造）
  - 边看边存配置：`normalizePtiloSaveWhileReadingSiteId`、`ptiloSaveWhileReadingSettingKey`、`ptiloSaveWhileReadingSitesFor`（去重、归一化、未知站点兜底）
- **约束检查**:
  - 使用 `import { describe, expect, test } from "nsh/test";`
  - 未使用 `expect.objectContaining` 或 `node:*` 模块
  - 未修改生产代码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`
- **验证状态**: 按指令仅使用 `view_file` / `write_to_file`，测试运行/构建/提交由宿主机 AGY 兜底。
