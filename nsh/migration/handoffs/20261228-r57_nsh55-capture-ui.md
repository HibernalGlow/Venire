---
id: 20261228-r57_nsh55-capture-ui
from: v28-r57-nsh55-capture-settings-ui
to: coordinator
task: NSH-55
type: implementation-and-verification
status: partial
created: 2026-12-28 04:05 PST
---

## 摘要

已完成 `V28-R57-NSH55-CAPTURE-SETTINGS-UI`：在 `nsh/packages/venire-ui/src/components/local_ranking/` 下补齐本地采集七分组高级设置面板、纯函数数据模型与边界校验单元测试，并复测现有基线四联像素对比图（独立 `r57_nsh55_*` 输出路径）。全程未修改 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`，未执行 `git commit`。

因 `nsh check --offline`（当前环境未在 `PATH` 暴露 `nsh` 可执行文件）、Zeron 引擎 IPC 未监听（`127.0.0.1:27654`）以及实机像素一致率未达 `>= 95%` 门槛，本轮状态维持 **PARTIAL（未标 VERIFIED）**。

## 1. 新增 / 修改文件

- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.ts`（782 行）
  - 完整覆盖 7 个高级采集设置分组：
    1. `sourceScope`（数据源范围）：去重、小写归一化、过滤 `all_prisma`、空列表回落 `["pixiv"]`（对齐 `preset_sources.rs`）
    2. `timeWindow`（时间窗）：`unrestrictedTimeRange`、预设 `all/24h/7d/1m/6m/1y/custom`、ISO 日期合法性与倒置校验、三档分钟窗口（`newestMinutes`/`recentMinutes`/`olderMinutes`，`1..43200`）
    3. `rankingWeights`（排序权重）：`bookmarks`/`views`/`bookmarkRate`/`recency`（`0..100`）、占比计算 `computeWeightRatios`、多条件 `sortRules` 去重与回落（对齐 `list_query.rs`）
    4. `dedupAndFilter`（去重过滤）：`dedupByWorkId`、`hideAi`、`hideR18`、`mediaType`（`all/illust/manga/ugoira`）、`minBookmarks`（`0..1000000`）、`knownTailStopCount`（`1..20`，默认 `5` 对齐 Rust `KNOWN_TAIL_STOP`）
    5. `concurrencyThrottle`（并发节流）：`maxConcurrentPages`（`1..8`）、`requestIntervalMs`（`0..10000`）、`loadMoreThrottleMs`（`0..5000`）、`incrementalMinutes`（`15..10080`）、`refreshMinutes`（`15..43200`）
    6. `retryPolicy`（重试退避）：`maxAttempts`（`0..8`）、`baseBackoffMs`（`1000..300000`，默认 `30000`）、`respectRetryAfter`、`retryOnNetwork`、`retryOnRateLimit`、`computeAdvancedBackoffMs`（对齐 Rust `backoff_ms`）
    7. `resultLimits`（结果上限）：`maxPages`（`1..200`）、`maxDetailsPerRun`（`1..220`）、`pageLimit`（`1..500`，对齐 `list_query.rs`）、`windowPageLimit`（`1..50`，默认 `40` 对齐默认 `maxPages`，硬上限对齐 Rust `WINDOW_PAGE_LIMIT = 50`）、`captureSnapshots`
  - 投影函数：
    - `toCollectionConfigPatch()`：严格只输出 Rust `rawJson.collectionConfig` 的 13 个规范键，不泄露任何 UI/高级扩展键
    - `toListQueryParams()`：输出兼容 `list_query.rs` 的查询参数
  - 校验函数：`validateAdvancedSettings()`（覆盖空源、非法/倒置自定义日期、窗口递增提示、全零权重、增量>全量间隔、重试次数为 0、单窗页数>总页数）
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts`（258 行）
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsPanel.tsx`（785 行）
  - 复用 `nsh-m3@0.3.3` 的 `Button`、`Card`、`Chip`、`Divider`、`IconButton`、`Switch` 与 `useVenireExpressiveTheme()` 语义色，零硬编码颜色、零 DOM/Node API
  - 内置校验错误/提示横幅、权重实时占比展示、恢复默认按钮、保存禁用保护（存在 `error` 时禁用）
- 更新 `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（8 行）：导出新增模型与面板组件
- 生成独立四联对比图：
  - `nsh/migration/screenshots/compare/r57_nsh55_local_ranking_dark_compare.png`
  - `nsh/migration/screenshots/compare/r57_nsh55_local_ranking_light_compare.png`

## 2. 实测命令、退出码与指标

### 2.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 关键输出：`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`

### 2.2 单元测试（含既有 R51 13 字段模型 + 本轮 R57 高级设置模型）
- 命令：`/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts`
- 退出码：`0`
- 结果：`tests 12 / pass 12 / fail 0 / duration_ms 282.830625`

（注：首轮运行捕获两处问题并已修复：① Node 26 原生 TS runner 需补齐相对导入 `.ts` 扩展名；② 默认 `windowPageLimit=50 > maxPages=40` 会导致初始态误报 warning，已将默认值调至 `40` 并保留 `1..50` 钳制与超限提示。）

### 2.3 文件行数核验
- 命令：`wc -l nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsPanel.tsx nsh/packages/venire-ui/src/components/local_ranking/index.ts`
- 退出码：`0`
- 结果：`782 / 258 / 785 / 8`（全部 `<= 1000` 行）

### 2.4 四联像素对比图（现有基线复测）
- 深色：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/compare/r57_nsh55_local_ranking_dark_compare.png "NSH-55 R57 Local Ranking Dark"`
  - 退出码：`0`
  - 指标：`MAE=17.60, Match(<=12)=73.0%`
- 浅色：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/compare/r57_nsh55_local_ranking_light_compare.png "NSH-55 R57 Local Ranking Light"`
  - 退出码：`0`
  - 指标：`MAE=13.72, Match(<=12)=74.0%`

## 3. 阻塞项与后续步骤

1. **`nsh` CLI 缺失**：`PATH` 未暴露 `nsh`，`/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 在当前命令检查时返回 `Operation not permitted`，未能执行 `nsh check --offline`。
2. **Zeron IPC 未监听**：`zeron status` 显示 `Engine: running` 但 `IPC: not listening on 127.0.0.1:27654`，暂无法采集新增高级设置面板的实机渲染截图。
3. **像素一致率未达 `>= 95%`**：现有 `local_ranking` 基线复测仍为 Dark `73.0%` / Light `74.0%`。
4. **后续联调建议**：在 `nshm` 桥接与 `nsh check --offline` 就绪后，将 `PtiloLocalRankingAdvancedSettingsPanel.onSave` 的 `collectionConfigPatch` 接入 `local_ranking.config.set`，并将 `toListQueryParams` 接入 `local_ranking.list`。
