---
from: group-polish-linecount
to: coordinator
date: 2026-12-28 17:20
scope: NSH-40
status: partial
---

# Handoff: [V28-BIG-NSH40-SPLIT-NEXT-R33] `VenireActionGlowLayer.tsx` 三模块安全拆分（全部 `<=650` 行）

- **Task**: `NSH-40`（`V28-BIG-NSH40-SPLIT-NEXT-R33`）
- **Status**: `In Progress` / `PARTIAL`（剩余 6 个超 1000 行自有文件：`PtiloDiscoverPage.tsx`、`PtiloFollowingPage.tsx`、`PtiloRecommendPage.tsx`、`PtiloLibraryPage.tsx`、`PtiloMePage.tsx` 与热点禁改 `App.tsx`）

## 选型理由

- 按 R32 清单优先选择 `nsh/packages/venire-ui/src/components/` 下的超 1000 行非热点文件：`VenireActionGlowLayer.tsx`（原 `1214` 行，无并发写入冲突）。
- 未触碰 `App.tsx`、`freyaSharedStore.ts`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 拆分结果与改动文件（100% 导出兼容）

| 文件 | 拆分前行数 | 拆分后行数 | 上限 (`<=650`) | 括号平衡 (`br/pa/sq`) | 职责 |
| --- | ---: | ---: | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowPalette.ts`（新增） | — | **329** | `<=650` | `0/1/0`（正则字面量内 `\(`） | 指标常量、19 种动作光效类型、时长 helper、色彩数学、`createVenireGlowPalette` 与缓动曲线 |
| `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowPainter.ts`（新增） | — | **482** | `<=650` | `0/0/0` | 纯 Canvas 2D 绘制原语（`drawBloom`、`paintVenireActionGlow`、`paintVenireTapDots`、`paintVenireTransportBurst`、`paintLineBand`、`paintSideFlow`、`paintFlowLight`、`paintGlowWait`） |
| `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowLayer.tsx`（瘦身） | 1214 | **465** | `<=650` | `0/0/0` | 全量 `export *` 重导出子模块 + `VenireActionGlowController`、`VenireActionGlowContext`、`useVenireActionGlow`、`VenireActionGlowLayer`、`VenireActionGlowTrigger` |

## 命令与退出码

| 命令 | 环境 / 目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` 三模块安全拆分与行数/括号自检 | repo root | **`0`** | `329 / 482 / 465` 行，全部 `<=650` |
| `nsh check --offline` | Zeron `glow-air` / `nsh/workbench` | `1` | `durationMs: 15820`，`✓ Built 4 Rust crates (3.1s)`——**3 个拆分模块及全部调用方零报错**；仅无关并发文件 `search/SearchResultsPaneTestHarness.tsx(18,5)/(29,5)` 报错（未越界修改） |

## 边界确认

- 未触碰 `App.tsx`、`freyaSharedStore.ts`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
