# [V28-DETAIL-SCHEMA-R5] 详情页自定义强类型纯 TS 契约文件落地

- **任务编号**：`V28-DETAIL-SCHEMA-R5`
- **角色**：`group-page-me` → `coordinator` / `Neon`
- **状态**：`COMPLETE`（仅新增 1 个纯 TS 契约文件 + 本 handoff）
- **边界核查**：仅新增 `nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、新增文件
- `nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`
  - **零运行时依赖**（仅 `import type` 引入 `../expressive/VenireControlDial` 与 `../expressive/VenireNonModalSideDrawer`）。
  - **覆盖契约内容**：
    1. **`~/.freya/` 持久化键名（`PTILO_DETAIL_FREYA_KEYS`）**：`detail.toolbarCustomization`（对齐 Dart `kPtiloDetailCustomizationKey`）、`detail.layout.desktopMode`、`detail.layout.mobileMode`、`detail.controlDial.bindings`、`detail.sideDrawer.config`、`detail.toolbarCustomization.zones`。
    2. **对齐 Flutter 真源（`ptilo_detail_toolbar_config.dart`）的规范 ID 与枚举**：`PTILO_DETAIL_CONTEXT_IDS`（9 项）、`PTILO_DETAIL_TOOLBAR_ACTION_IDS`（6 项）、`PTILO_DETAIL_TABS_MODES`（4 项）、`PTILO_DETAIL_TABS_STYLES`（4 项）、`PTILO_DETAIL_MODULE_IDS`（7 项）及 `defaultOrder` / `withTabs` 默认顺序。
    3. **桌面/移动独立布局模式**：桌面 6 态（`center | dockedLeft | dockedRight | floatingLeft | floatingRight | expanded`），移动 3 态（`singleColumn | compactSheet | immersive`），含 `wideBreakpointPx`（默认 `900`，钳位 `640..1600`）与 `mobileCollapseSecondarySections`。
    4. **工具栏显隐与排序 + 区块配置（`PtiloDetailZoneConfig`）**：`toolbarActions`（`id`/`visible`/`overflowOnly`）、`moduleOrder`、`hiddenModules`、`tabsMode`/`tabsStyle`、`tabsMaxWidth`（默认 `176`，钳位 `120..280`）。
    5. **`VenireControlDial` 扇叶绑定契约**：`PTILO_DETAIL_DIAL_ACTION_IDS`（12 个动作 ID）与 `PtiloDetailControlDialBindings = VenireControlDialBindings<PtiloDetailDialActionId>`。
    6. **`VenireNonModalSideDrawer` 宽度与模式契约（`PtiloDetailSideDrawerConfig`）**：复用 `VenireNonModalSideDrawerVariant`（`desktopInspector` 默认 `340` / `landscapeSplit` 默认 `320`，钳位 `220..clamp(maxContainerWidth * 0.52, 220, 440)`），含 `defaultPanel: "customize" | "comments"` 与 `dismissOnContentTap`。
    7. **安全默认值与纯函数编解码**：`PTILO_DETAIL_CUSTOMIZER_DEFAULTS`、`normalizePtiloDetailZoneConfig`、`resolvePtiloDetailZone`、`normalizePtiloDetailCustomizerConfig`、`encodePtiloDetailCustomizerConfig`、`decodePtiloDetailCustomizerConfig`。

---

## 二、命令与退出码
- `python3` 提取 `ptilo_detail_toolbar_config.dart` 键名、枚举与默认配置：**exit 0**
- `python3` 校验 `detail_customizer_contract.ts` 导出、纯类型导入与括号平衡：**exit 0**
- 未运行 `nsh check/test --offline`（本文件为纯 TS 契约，供 13:57 `Neon` 在宿主环境接入并统一执行 `nsh check/test`）。
