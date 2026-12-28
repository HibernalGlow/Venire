---
from: group-polish-linecount
to: coordinator
date: 2026-12-28 17:10
scope: NSH-40
status: partial
---

# Handoff: [V28-BIG-NSH40-LINECOUNT-R32] AGENTS.md 1000 行上限全仓清查与 `ptiloBackend.ts` 安全拆分

- **Task**: `NSH-40`（`V28-BIG-NSH40-LINECOUNT-R32`）
- **Status**: `In Progress` / `PARTIAL`（全仓清查完成；已完成 1 个超 1000 行辅助文件安全拆分，剩余 7 个超 1000 行文件待分波次拆分）

## 1. 全仓行数清查报告（扫描范围：`nsh/packages/venire-ui/src/`、`nsh/workbench/`）

- 排除目录/后缀：`.nsh`、`target`、`node_modules`、`vendor`、`.git`、`dist`、`build`、`.gen.tsx`、`.gen.ts`。
- **总扫描文件数**：`291`（`.ts` / `.tsx` / `.rs`）
- **达到 `>= 900` 行文件数**：`13`（拆分前 `8` 个 `>1000` 行、`5` 个 `900–1000` 行；拆分后 **`7` 个 `>1000` 行**、`6` 个 `900–1000` 行）

| 拆分前行数 | 拆分后行数 | 状态 | 文件路径 |
| ---: | ---: | --- | --- |
| 1856 | 1856 | `OVER_1000` | `nsh/workbench/pages/PtiloDiscoverPage.tsx` |
| 1814 | 1814 | `OVER_1000` | `nsh/workbench/pages/PtiloFollowingPage.tsx` |
| 1721 | 1721 | `OVER_1000` | `nsh/workbench/pages/PtiloRecommendPage.tsx` |
| 1691 | 1691 | `OVER_1000` | `nsh/workbench/pages/PtiloLibraryPage.tsx` |
| 1474 | 1474 | `OVER_1000` | `nsh/workbench/pages/PtiloMePage.tsx` |
| 1214 | 1214 | `OVER_1000` | `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowLayer.tsx` |
| **1131** | **963** | **`NEAR_1000`（已拆分）** | `nsh/workbench/src/ptiloBackend.ts`（拆出 `ptiloBackendAuth.ts` `177` 行） |
| 1099 | 1099 | `OVER_1000`（禁改热点） | `nsh/workbench/App.tsx` |
| 990 | 990 | `NEAR_1000` | `nsh/workbench/pages/PtiloSettingsPage.tsx` |
| 970 | 970 | `NEAR_1000` | `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` |
| 968 | 968 | `NEAR_1000` | `nsh/workbench/WulfperlSkwirTabView.tsx` |
| 933 | 933 | `NEAR_1000` | `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx` |
| 920 | 920 | `NEAR_1000` | `nsh/workbench/src/freyaSharedStore.ts` |

## 2. 本轮安全拆分：`nsh/workbench/src/ptiloBackend.ts`

- **改动文件**：
  1. 新增 `nsh/workbench/src/ptiloBackendAuth.ts`（`177` 行，`br=0, pa=0, sq=0`）
     - 提取认证状态与 Android 路径初始化纯辅助逻辑：`BackendStatusInfo`、`AuthAccountSummary`、`AuthStatusResult`、`BackendAuthStateKind`、`BackendAuthState`、`ResolveBackendAuthStateInput`、`AndroidPathInitResult`、`SESSION_EXPIRED_PATTERN`、`resolveBackendAuthState`、`formatBackendAuthStateLabel`、`initAndroidBackendPaths`。
  2. 修改 `nsh/workbench/src/ptiloBackend.ts`（`1131` → **`963`** 行，`br=0, pa=0, sq=0`）
     - 通过 `export * from "./ptiloBackendAuth";` 全量重导出，**100% 保持既有导出契约不变**，零调用方修改。

## 3. 命令与退出码

| 命令 | 环境 / 目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` 全仓 `>=900` 行扫描 | repo root | `0` | `TOTAL_SCANNED=291`, `GE_900_COUNT=13`（`8` `OVER_1000` + `5` `NEAR_1000`） |
| `python3` 安全拆分 + 括号平衡自检 | repo root | `0` | `ptiloBackend.ts=963`、`ptiloBackendAuth.ts=177`（均 `br=0, pa=0, sq=0`） |
| `nsh check --offline` | Zeron `glow-air` / `nsh/workbench` | `1` | **本轮 `ptiloBackend.ts` / `ptiloBackendAuth.ts` 及所有调用方零报错**（`✓ Built 4 Rust crates (18.3s)`）；仅 3 处无关并发文件报错：`DynamicColorMatrix.test.tsx`、`search/SearchResultsPane.test.tsx`、`src/freyaSharedStore.ts(539,34)` |

## 4. 边界确认与后续建议

- 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- 建议后续按优先级逐个拆分剩余 5 个页面文件（`PtiloDiscoverPage.tsx`、`PtiloFollowingPage.tsx`、`PtiloRecommendPage.tsx`、`PtiloLibraryPage.tsx`、`PtiloMePage.tsx`）与 `VenireActionGlowLayer.tsx`。
