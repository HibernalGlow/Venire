---
id: NSH-34
title: '[P0][基础组件] 顶部自定义区域配置、编辑与真实渲染复刻'
status: In Progress
assignee:
  - '@group-p0-topcustom'
created_date: '2026-12-28T01:30:00Z'
labels:
  - foundation
  - top-bar
  - settings
priority: high
ordinal: 34000
dependencies: []
---

## Description

依据 Flutter `ptilo_top_bar_customizer.dart`、`ptilo_virtual_top_bar_settings_page.dart`、`ptilo_top_bar_config.dart` 与 `ptilo_top_bar_host.dart`，补齐 NSH 顶部自定义区域。复用现有 `freyaSharedStore.resolveTopBarConfigForPage`，不建立第二份配置状态。支持可见/隐藏/溢出配置、全局与按页切换及 shaped 标记，并使编辑后的配置即时驱动 `PtiloTopBar` 重渲染。

## Acceptance Criteria

- [x] 实现位于 `nsh/packages/site-shell/src/shell/` 与 `nsh/packages/venire-ui/src/components/chrome/`，避开生成文件与共享公共 index。
- [x] 编辑面板写入现有共享配置链路，并测试修改后即时生效、再次加载后恢复。
- [x] 测试覆盖默认值、页面级覆盖、隐藏项与溢出行为，包含桌面和移动布局。
- [ ] 独立 harness 通过 check/build/test，保存原图并生成真实 Flutter 对照 4-Panel，记录 MAE 与 Match(<=12)。未达到 95% 时保持未验收并记录差异。
  - R5（同视图 `PtiloVirtualTopBarSettingsPage`，已对齐 `#0C0F09` 背景色）：
    - Desktop（`1920×1210` @ DPR `2.0` vs `2.0`）：`MAE=7.53`，**`Match(<=12)=88.6%`**（较 R4 `57.1%` 提升 +31.5pp，距 95% 差 6.4pp）→ `compare/topcustom_desktop_r5_4panel.png`
    - Mobile（`586×1210`，Flutter DPR `1.5` vs NSH DPR `2.0`）：`MAE=27.33`，**`Match(<=12)=49.4%`**（主因 DPR 1.5x vs 2.0x 导致逻辑视口相差 1.33x）→ `compare/topcustom_mobile_r5_4panel.png`
  - R6（移动端对齐 DPR `2.0` + 桌面端卡片垂直微调，仍保持 `PARTIAL` 未达 95%）：
    - Desktop（`1920×1210` @ DPR `2.0` vs `2.0`）：`MAE=7.00`，**`Match(<=12)=91.0%`**（较 R5 `88.6%` 提升 +2.4pp，距 95% 差 4.0pp）→ `compare/topcustom_desktop_r6_4panel.png`
    - Mobile（`586×1210` @ DPR `2.0` vs `2.0`）：`MAE=22.28`，**`Match(<=12)=66.1%`**（较 R5 `49.4%` 提升 +16.7pp；真实 Flutter 在 `293pt` 极窄宽度下触发 `RenderFlex overflowed by 8.5 pixels on the right`，且 `Tab 样式` / `气泡摆位` 自动换行而 NSH 为单行不溢出）→ `compare/topcustom_mobile_r6_4panel.png`
- [x] 新增 coordinator handoff，注明改动文件、命令、退出码、图像路径、遗留工作。不得提交或修改共享 theme、公共 index、ledger、vendor、Flutter 源码。

## R21 审计与边界加固（2026-12-28）

- **静态扫描**：`ptilo_top_bar_config.ts`、`ptilo_top_bar_editor.tsx`、`ptilo_top_bar.gen.tsx`、`ptilo_top_bar_customizer.gen.tsx`、`ptilo_top_bar_host.gen.tsx` 与 `PtiloTopBar.tsx` 均确认硬编码 hex 色值 `0` 处、`numberOfLines` `0` 处（仅 `chrome_tokens.ts` 作为主题 token 定义文件含 109 处色板定义，无 `numberOfLines`）。
- **逻辑修复**：`nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx` 中 `topBar` 与 `pageActions` 的 `onSetAll` 批量切换已跳过 `isSlotPlaceholder` 槽位（如 `bubble`），避免无意义修改占位槽位的 `shaped` 标记。
- **边界单测**：`nsh/workbench/TopBarMultiStateShowcase.test.tsx` 新增用例覆盖：
  - `normalizeTopBarRules`：丢弃过期 ID、重复 ID 去重（保留首项与用户顺序）、新增可用项按 `defaultPlacement` 与 `shaped: false` 追加；
  - `partitionTopBarRules`：`isSlotPlaceholder` 允许 `hidden`，禁止进入 `overflow`；
  - `clearTopBarPageOverride`：清除不存在的页面覆盖时为无副作用 no-op（保持引用）；
  - `withTopBarDefault` 重置全局默认时保留各页独立覆盖，`serializeTopBarCustomization` 保持 `version: 1`；
  - `parseMobileBubblePlacement` 对非法值/空值回退为 `"floatingAboveDock"`。
- **验证与阻塞**：括号平衡校验退出码 `0`；当前沙箱 `PATH` 未暴露 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 `nsh test --offline`（需宿主机/Zeron 复核）。因 AC #4 真实对照仍未达 95%，任务保持 `status: In Progress`。
- **Handoff**：`nsh/migration/handoffs/20261228-0008_group-p0-topcustom-to-coordinator_v28-core-nsh34-topedit-r21.md`

## R29 全闭环状态机加固与非法配置兜底（2026-12-29）

- **配置层与状态机（`ptilo_top_bar_config.ts`）**：
  - 新增运行时校验/兜底函数：`parseTopBarTabMode`（非法值回退 `"compact"`）、`parseHeaderItemPlacement`（非法值回退 `"visible"`）、`sanitizeTopBarRule`、`sanitizeTopBarZoneConfig`、`sanitizeTopBarCustomization`（过滤空/非字符串 ID、重复 ID、非布尔 `showSearchBox`/`mergeHeaderRows`、非数组规则与损坏的 `pages` 覆盖项）。
  - 新增无副作用规则操作函数：`moveTopBarRule`（对越界/负数/非整数/`NaN`/`from === to` 均安全返回浅拷贝原序）与 `setTopBarRulePlacement`（强制保护 `isSlotPlaceholder` 不进入 `"overflow"`，自动钳制为 `"visible"`，允许 `"hidden"`）。
  - 加固 `normalizeTopBarRules`、`partitionTopBarRules`、`serializeTopBarCustomization` 与 `saveTopBarCustomizationToStore`，确保任何非法 `placement`/`tabDisplayMode`/`bubblePlacement` 均在序列化与分区阶段被归一化兜底。
- **编辑器与顶栏渲染（`ptilo_top_bar_editor.tsx`、`PtiloTopBar.tsx`）**：
  - `ActionRuleListEditor` 复用 `moveTopBarRule` 与 `setTopBarRulePlacement`，首项禁用「上移」、末项禁用「下移」；`CompactToggleTag` 补齐 `accessibilityLabel`。
  - `PtiloTopBar.tsx` 对 `activeTabMode()` 增加运行时枚举守卫，防止非法 `tabDisplayMode` 透传至分段栏。
- **Showcase 与单元测试（`TopBarMultiStateShowcase.tsx` / `TopBarMultiStateShowcase.test.tsx`）**：
  - `TopBarMultiStateShowcase` 新增 Energy 主题切换按钮（`calm_m3e` ↔ `energy`），内存 store 写入路径接入 `sanitizeTopBarCustomization`。
  - 扩充单测覆盖：`moveTopBarRule` 边界与不可变性、`setTopBarRulePlacement` 槽位 `overflow` 钳制、`parseTopBarTabMode`/`parseHeaderItemPlacement`/`parseMobileBubblePlacement`、`sanitizeTopBarZoneConfig`/`sanitizeTopBarCustomization` 损坏 JSON 兜底、`normalizeTopBarRules` 非法 placement 回退及 Dark/Light/Energy 三主题 token 区分度。
- **静态扫描与验证**：
  - `grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg"` 覆盖 5 个目标文件 → `GREP_EXIT=1`（**0 处命中**）。
  - 5 个目标文件括号平衡脚本校验全部 `OK`（退出码 `0`）。
  - 当前 `client:run_command` 沙箱无法访问 `/Users/glow/.cargo/bin` 与 `/Users/glow/.local/bin`（`Operation not permitted`），`nsh check --offline` 与 `nsh test --offline --target macos --headless TopBarMultiStateShowcase.test.tsx` 均返回 `127`（`nsh: command not found`），需宿主机/Zeron 复核。任务保持 `status: In Progress` / `PARTIAL`。
- **Handoff**：`nsh/migration/handoffs/20261229-0045_group-p0-topcustom-to-coordinator_v28-big-nsh34-topbar-full-r29.md`

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
