# 20261230-r157_hel-test-disc-rnk

- 任务：`V29-R157-HEL-TEST-DISC-RNK`
- 目标模块：`nsh/packages/venire-ui/src/components/discover/ptilo_shaft_rank_models.ts`
- 新增测试：`nsh/packages/venire-ui/src/components/discover/ptilo_shaft_rank_models.test.ts`
- 框架与约束：使用 `import { describe, expect, test } from "nsh/test";`，直接 import 被测纯函数；未使用 `expect.objectContaining`、`node:*` 或 mock。
- 覆盖范围：
  1. `PTILO_SHAFT_RANK_CHANNELS`（15 项唯一 `id`/`apiChannel` 与能力标志映射）及 `K_FEATURED_SHAFT_RANK_CHANNELS`（顺序与子集）
  2. `getShaftRankChannel` 空值/未知 ID 回退，以及 `isShaftArtistHighlight` / `isShaftWorkFeed` 互斥分类
  3. `formatShaftCompactCount`（`0` / `999` / `1000` / `9999` / `10000` / `999999` / `1000000` 边界）与 `shaftArtistKey`
  4. `shaftRankEmptyMessage`、`shaftArtistAverageBookmarks`（含 `workCount <= 0` 保护）、`shaftArtistDisplayName`、`shaftSeriesDisplayTitle`、`shaftHexAlpha`（简写/裁剪/alpha 钳制/非法输入回退）
- 未改动生产代码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 验证状态：未在会话内执行命令（按工具铁律禁调 `run_command`/`grep_search`/`list_dir`），交由宿主机 AGY 执行测试与提交。
