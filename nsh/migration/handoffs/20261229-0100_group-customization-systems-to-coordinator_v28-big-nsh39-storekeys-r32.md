# Handoff: V28-BIG-NSH39-STOREKEYS-R32（`freyaSharedStore.ts` 补齐 `appearance.shape*` 与 `cards.*` 读写）

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Task**: `NSH-39`（按 R31 handoff 闭环 `freyaSharedStore.ts` 缺失的 14 个键位读写）
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（源码与单测已完成；沙箱无 `nsh` 访问权限，需宿主机/Zeron 跑 `nsh test --offline --target macos --headless`）

## 1. 改动文件（严禁触碰 `App.tsx`、未提交）

- `nsh/workbench/src/freyaSharedStore.ts`
- `nsh/workbench/FreyaSharedStore.test.tsx`
- `nsh/workbench/GlobalCustomizersContract.test.tsx`
- `nsh/migration/handoffs/20261229-0100_group-customization-systems-to-coordinator_v28-big-nsh39-storekeys-r32.md`（本文件）

**严格保留不变**：`resolveMobileDockTabs(ws = activeWorkspace(), includeWulfperl = false)` 默认隐藏移动端 Skwir（`wulfperl`）逻辑未改动。
**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。

## 2. 本轮新增 API 与行为

1. **`appearance.shape*`（复用 `createVenireShapeConfigFromKeyValues` / `DEFAULT_VENIRE_SHAPE_CONFIG`）**
   - Getters：`shapeConfig(options?)`、`shapeMorphEnabled()`、`shapeRandomTrigger()`、`shapeRandomIntervalSeconds()`、`shapeFixedHeroPreset()`。
   - Setters：`setShapeConfig(next: Partial<VenireShapeConfig>)`（`randomIntervalSeconds` 钳制 `[5, 300]`）、`resetShapeConfig()`（恢复 `DEFAULT_VENIRE_SHAPE_CONFIG`）。
2. **`cards.*`（复用 `normalizePtiloFeedLayoutMode` / `resolvePtiloGridSpacing`）**
   - Getters：`cardCornerRadiusDp()`（钳制 `[0, 32]`）、`cardGridSpacingDp()`（经 `resolvePtiloGridSpacing`）、`cardLayoutMode()`（兼容旧值 `"grid"` → `"masonry"`）、`cardAspectMode()`、`cardInfoStyle()`、`cardDensityOffset()`（钳制 `[-1, 2]`）、`cardMinWidthDp()`（钳制 `[PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX]`）、`cardDensityConfig()`。
   - Setters：`setCardCornerRadiusDp`、`setCardGridSpacingDp`、`setCardLayoutMode`、`setCardAspectMode`、`setCardInfoStyle`、`setCardDensityOffset`、`setCardMinWidthDp`、`setCardDensityConfig(patch)`。
3. **测试扩充**
   - `FreyaSharedStore.test.tsx`：新增 2 个用例（`appearance.shape*` 往返/钳制/reset 与 `cards.*` 往返/旧值 `"grid"` 兼容/钳制）。
   - `GlobalCustomizersContract.test.tsx`：对齐断言从仅校验圆角/间距升级为完整校验 `shape*` 与全部 7 个 `cards.*` 字段（`cardDensityConfig()` 逐字段全等）。

## 3. 验证结果与阻塞

- 静态审计与括号平衡校验见回报输出。
- 宿主机 / Zeron 待跑：`nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx`。
