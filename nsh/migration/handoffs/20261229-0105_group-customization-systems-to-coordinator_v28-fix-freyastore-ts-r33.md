# Handoff: V28-FIX-FREYASTORE-TS-R33（修复 `freyaSharedStore.ts` 2 处 `PtiloFeedLayoutMode` TS2345）

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Task**: `NSH-39`（修复 `nsh/workbench/src/freyaSharedStore.ts` 第 539、971 行 `TS2345`）
- **Date**: `2026-12-29`
- **Status**: `FIXED`（静态类型核查、单测复核与括号平衡全过；宿主机/Zeron 待复跑 `nsh check --offline`）

## 1. 改动文件（严禁触碰 `App.tsx`、未提交）

- `nsh/workbench/src/freyaSharedStore.ts`
- `nsh/migration/handoffs/20261229-0105_group-customization-systems-to-coordinator_v28-fix-freyastore-ts-r33.md`（本文件）

**同步核查（零新增类型问题）**：
- `nsh/workbench/FreyaSharedStore.test.tsx`（`layoutMode: "stream"` 与 `feedLayoutMode: "grid"` 均符合 `PtiloFeedLayoutMode` / 快照解析）
- `nsh/workbench/GlobalCustomizersContract.test.tsx`（`CardDensityConfig.layoutMode` 本身为 `PtiloFeedLayoutMode`）

**严格保留不变**：`resolveMobileDockTabs(ws = activeWorkspace(), includeWulfperl = false)` 默认隐藏移动端 Skwir（`wulfperl`）逻辑未改动。
**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。

## 2. 根因与修复

- **根因**：`normalizePtiloFeedLayoutMode(mode: PtiloFeedLayoutMode)`（`PtiloMasonryGrid.tsx:42`）不接受宽泛的 `string`。
- **修复**：
  1. 新增 `parseFeedLayoutMode(raw: unknown): PtiloFeedLayoutMode`，仅放行 `"stream"` 与 `"grid"`（归一化为 `"masonry"`），其余回退 `"masonry"`。
  2. `cardLayoutMode()` 改为调用 `parseFeedLayoutMode(stringValue("cards.feedLayoutMode", "masonry"))`（修复原第 539 行 `TS2345`）。
  3. `setCardLayoutMode(mode: PtiloFeedLayoutMode)` 与 `setCardDensityConfig` 的 `patch.layoutMode?: PtiloFeedLayoutMode` 收窄为 `PtiloFeedLayoutMode`，写入前仍经 `normalizePtiloFeedLayoutMode(parseFeedLayoutMode(mode))` 兜底（修复原第 971 行 `TS2345`）。

## 3. 验证结果

- `grep` 确认 `resolveMobileDockTabs` 仍保持 `includeWulfperl = false`，且 `normalizePtiloFeedLayoutMode` 调用点均已收窄为 `PtiloFeedLayoutMode`。
- 括号平衡校验与 scoped `git status --short` 通过（退出码 `0`）。
- 宿主机 / Zeron 复核命令：`nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx`。
