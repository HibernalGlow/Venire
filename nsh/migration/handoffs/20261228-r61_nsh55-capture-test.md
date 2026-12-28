---
id: 20261228-r61_nsh55-capture-test
from: gemini-r61
to: coordinator
task: NSH-55
type: handoff
status: open
created: 2026-12-28 05:13
---

## 摘要

基于 `PtiloLocalRankingAdvancedSettingsModel.ts` 与 `PtiloLocalRankingAdvancedSettingsPanel.tsx`，补齐全部 7 个高级采集设置分区的边界校验、默认值往返（含 `null`/`undefined`/`{}`/JSON 往返）、`toCollectionConfigPatch` 13 字段投影与 `toListQueryParams` 映射单元测试并全部跑通（24/24 pass）。未修改任何业务源码与 `vendor/`，未执行 `git commit`。

## 实测与验收证据

- 任务卡核对：`backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`（`id: NSH-55`，`status: To Do`，依赖 `NSH-32`）。
- 4-Panel Parity：N/A（本轮任务为纯模型边界校验与配置补丁单测，未改 UI 布局；Panel TSX 依赖 `nsh`/`nsh-m3` 原生运行时，不在 `node --test` 中直接渲染）。
- Motion Keyframe Filmstrip：N/A。
- 测试命令与结果：
  - `/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts`
  - 退出码：`0`
  - 结果：`tests 24 | pass 24 | fail 0 | skipped 0 | duration_ms 156.0385`（其中 `PtiloLocalRankingAdvancedSettingsModel.test.ts` 19 条全通过，`PtiloLocalRankingSettingsModel.test.ts` 5 条全通过）
- 其他工具检查：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（Engine running pid 47117，IPC 未监听 `127.0.0.1:27654`）
  - `/Users/glow/.nsh/bin/nsh --version` → 沙盒返回 `Operation not permitted`（未能在本回合跑 `nsh check --offline`）

## 7 个分区单测覆盖明细

1. **数据源范围 (`sourceScope`)**：`trim`/小写化/去重/剥离 `all_prisma`/过滤非法项/空数组回落 `pixiv`；`validateAdvancedSettings` 在 `sourceIds: []` 时报 `error:sourceScope.sourceIds`。
2. **时间窗 (`timeWindow`)**：全部 7 个 `VALID_TIME_WINDOW_PRESETS` 往返；日期字段 trim 与空串/非字符串转 `null`；`isValidIsoDate` 非法/闰年/不存在日期校验；`unrestrictedTimeRange: true` 或非 `custom` 预设跳过日期报错；单独非法 `startDate`/`endDate` 报错；相等起止日期与相等分钟窗口不报错。
3. **排序权重 (`rankingWeights`)**：全部 6 个 `VALID_SORT_FIELDS` 往返与默认 `descending: true`；非法数组回落默认；`computeWeightRatios` 覆盖全 0 总权重与正常百分比。
4. **去重与过滤 (`dedupAndFilter`)**：全部 4 个 `VALID_MEDIA_TYPES` 往返；非法布尔开关回落默认；`minBookmarks`、`knownTailStopCount` 上下界钳制。
5. **并发与节流 (`concurrencyThrottle`)**：`incrementalMinutes == refreshMinutes` 不警告；`incrementalMinutes > refreshMinutes` 报 `warning:concurrencyThrottle.incrementalMinutes`。
6. **重试与退避 (`retryPolicy`)**：`maxAttempts === 0` 仅在开启自动重试时警告；`computeAdvancedBackoffMs` 对齐 Rust `max(Retry-After, base * 2^attempt)`，覆盖负数/小数/`NaN`/`Infinity`/`null` 与 `respectRetryAfter: false`。
7. **结果上限 (`resultLimits`) 与全局边界**：`windowPageLimit == maxPages` 不警告、`>` 警告；全部 17 项 `ADVANCED_BOUNDS` 的 `clampBound`/`stepBound` 上下界及浮点截断验证。
8. **默认值往返与配置补丁投影**：`undefined`/`null`/`{}`/JSON 往返与 `DEFAULT_ADVANCED_SETTINGS` 全等；`toCollectionConfigPatch` 默认值 1:1 对齐 `DEFAULT_LOCAL_RANKING_CONFIG`（严格 13 字段），保留触发位（`automatic`/`onOpen`/`onStartup`/`onNetworkRestored`）并钳制越界输入，经 `normalizeLocalRankingConfig` 往返全等；`toListQueryParams` 覆盖单站、`all_prisma`、`unrestrictedTimeRange` 覆盖 `custom` 预设并省略日期、未归一化 `pageLimit` 钳制。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts`（扩展至 19 条单测）
- `nsh/migration/handoffs/20261228-r61_nsh55-capture-test.md`（新增）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 如需 `nsh check --offline` 与 `Panel.tsx` 实机/截图核验，请在非受限终端（启用 IPC 的 Zeron）下补跑；本轮仅验证单测，未将 `NSH-55` 标为 `VERIFIED`。
