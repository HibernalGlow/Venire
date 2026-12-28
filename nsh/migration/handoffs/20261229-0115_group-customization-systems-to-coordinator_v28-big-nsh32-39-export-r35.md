# Handoff: V28-BIG-NSH32-39-EXPORT-R35（自定义配置导出/导入 Schema v1 与版本迁移测试）

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Tasks**: `NSH-32` + `NSH-39`
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（导出/导入 API 与单测完成，静态审计与括号平衡校验通过；宿主机/Zeron 待复跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless`）

## 1. 改动文件（未触碰热点文件、未提交）

- `nsh/workbench/src/freyaSharedStore.ts`
- `nsh/workbench/GlobalCustomizersContract.test.tsx`
- `nsh/migration/handoffs/20261229-0115_group-customization-systems-to-coordinator_v28-big-nsh32-39-export-r35.md`（本文件）

**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。
**严格保留不变**：`resolveMobileDockTabs(..., includeWulfperl = false)` 默认隐藏移动端 Skwir（`wulfperl`）。

## 2. 本轮新增能力与覆盖

1. **`freyaSharedStore.ts`**：
   - 新增 `exportCustomizersSnapshot()`：输出带 `schemaVersion: 1` 的完整 JSON 快照（`topBar`、`bubblePlacement`、`dock`、`shape`、`cards`）。
   - 新增 `importCustomizersSnapshot(raw: unknown)`：
     - 支持 JSON 字符串或对象输入，损坏 JSON / `null` / 非对象安全返回 `{ migratedFromVersion: 0, appliedKeys: [] }`；
     - 兼容缺 `schemaVersion` 的旧版 v0 快照与部分缺失分区；
     - 自动剥离误混入的 `ptiloAccount`；
     - 兼容旧字段名（`feedLayoutMode`/`layoutMode`、`cardCornerRadiusDp`/`cornerRadiusDp`、`cardGridSpacingDp`/`gridSpacingDp`）及旧值 `"grid"` → `"masonry"`；
     - 对所有数值执行严格区间钳制（`randomIntervalSeconds [5, 300]`、`densityOffset [-1, 2]`、`cardCornerRadiusDp [0, 32]`、`cardGridSpacingDp [4, 24]`、`cardMinWidthDp [140, 320]`）。
2. **`GlobalCustomizersContract.test.tsx`**：
   - 新增用例 `"exportCustomizersSnapshot & importCustomizersSnapshot support v1 JSON round-trip, legacy v0 migration, clamping & account stripping"`。

## 3. 验证命令与结果

- 静态扫描与括号平衡校验见回报输出。
- 宿主机 / Zeron 待跑：`nsh check --offline && nsh test --offline --target macos --headless GlobalCustomizersContract.test.tsx`。
