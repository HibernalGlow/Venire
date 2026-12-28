# Handoff: V28-BIG-NSH34-39-CUSTOM-R31（NSH-34 + NSH-39 全局自定义契约合一测试）

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Tasks**: `NSH-34`（顶部自定义区域配置） + `NSH-39`（全局自定义系统）
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（契约核对与合一测试套件已落盘；当前 `client:run_command` 沙箱无法访问 `/Users/glow/.cargo/bin` 与 `/Users/glow/.local/bin`，需宿主机/Zeron 复核 `nsh check/test`）

## 1. 四套自定义配置契约核对矩阵

| 契约 | 源模块 | 持久化 Key 数量 / 前缀 | 序列化 & 反序列化 | 非法值回退 / 钳制 | 版本兼容 | 一键重置 |
| --- | --- | --- | --- | --- | --- | --- |
| **`top_bar`** | `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts` | 2（`navigation.topBarCustomization`, `navigation.mobileBubblePlacement`） | `serializeTopBarCustomization` + `sanitizeTopBarCustomization` / `saveTopBarCustomizationToStore` | `parseTopBarTabMode`→`"compact"`、`parseHeaderItemPlacement`→`"visible"`、`parseMobileBubblePlacement`→`"floatingAboveDock"`；`isSlotPlaceholder` 禁止进入 `"overflow"`；`moveTopBarRule` 越界安全拷贝；过滤空/重复 ID 与非布尔开关 | 输出显式 `version: 1`；兼容缺 `version` 旧快照与多余字段，跳过损坏的 `pages` 条目 | `withTopBarDefault(..., DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG)` / `clearTopBarPageOverride`（保持兄弟契约独立） |
| **`dock`** | `nsh/workbench/DockCustomizerShowcase.tsx` | 5（`navigation.mobileDock*`） | `saveDockCustomizationToStore` + `readDockCustomizationFromStore` | 损坏 JSON 数组回退默认 `order` / `[]`；非法 `labelMode`→`"selectedOnly"`；非布尔 `collapsed`→`false`、`showHub`→`true`；`toggleDockSlotHidden` 至少保留 1 个可见槽位 | 无 `version` 字段（扁平 KV）；兼容缺键与异常字符串 | `saveDockCustomizationToStore(store, DEFAULT_DOCK_CONFIG)` |
| **`shape`** | `nsh/workbench/ShapeCustomizerShowcase.tsx` | 9（`appearance.shape*`） | `saveShapeConfigToStore` + `readShapeConfigFromStore` | `randomIntervalSeconds` 钳制 `[5, 300]`；非法 `randomTrigger`/`fixedHeroPreset`/布尔字符串回退 `DEFAULT_VENIRE_SHAPE_CONFIG` | 无 `version` 字段（扁平 KV）；**缺口**：`freyaSharedStore.ts` 尚未接线 `appearance.shape*` | `saveShapeConfigToStore(store, DEFAULT_VENIRE_SHAPE_CONFIG)` |
| **`card_density`** | `nsh/workbench/CardDensityCustomizerShowcase.tsx` | 7（`cards.*`） | `saveCardDensityToStore` + `readCardDensityFromStore` + `clampCardDensityConfig` | `densityOffset` `[-1, 2]`、`cornerRadiusDp` `[0, 32]`、`gridSpacingDp` `[PTILO_WATERFALL_SPACING_MIN, MAX]`、`cardMinWidthDp` `[MIN, MAX]`；非法 `aspectMode`→`"masonry"`、`infoStyle`→`"overlay"` | 兼容旧值 `layoutMode: "grid"` → `"masonry"`；**缺口**：`freyaSharedStore.ts` 目前仅暴露 `cardCornerRadiusDp()` 与 `cardGridSpacingDp()` | `saveCardDensityToStore(store, DEFAULT_CARD_DENSITY_CONFIG)` |

**Key 命名空间隔离**：4 套契约共 **23 个** key，已通过断言确认 **零冲突**。

## 2. 新增 / 改动文件（未触碰热点文件、未提交）

- **新增**：`nsh/workbench/GlobalCustomizersContract.test.tsx`（5 个用例：23-key 命名空间零冲突、四套契约统一往返 + `freyaSharedStore` 对齐、非法 JSON/枚举/越界钳制与槽位保护、旧版无 `version` 兼容与额外字段忽略、一键重置默认且不干扰兄弟契约）
- **新增**：`nsh/migration/handoffs/20261229-0055_group-customization-systems-to-coordinator_v28-big-nsh34-39-custom-r31.md`（本文件）

**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。

## 3. 验证命令与结果

- **静态审计**（硬编码 hex / `numberOfLines` / 内联 `<svg>`）：见执行结果（`GREP_EXIT=1` = 0 命中）。
- **括号平衡校验**：Python 脚本校验 `GlobalCustomizersContract.test.tsx`。
- **NSH 离线校验与单测**：当前沙箱对 `/Users/glow/.cargo/bin` 与 `/Users/glow/.local/bin` 返回 `Operation not permitted`，无法在沙箱内执行 `nsh check --offline` 与 `nsh test --offline --target macos --headless GlobalCustomizersContract.test.tsx`；需宿主机 / Zeron 复核。

## 4. 后续建议

1. 在宿主机 / Zeron 运行：`nsh test --offline --target macos --headless GlobalCustomizersContract.test.tsx`。
2. 由唯一集成 owner 在 `freyaSharedStore.ts` 补齐 `appearance.shape*` 与其余 5 个 `cards.*` key 的读写，并将 4 套自定义系统串行挂入 `App.tsx`。
