# Handoff: V28-BIG-NSH34-TOPBAR-FULL-R29（顶部功能区自定义编辑器全闭环）

- **From**: `@group-p0-topcustom`
- **To**: `@coordinator`
- **Task**: `NSH-34`（`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`，`ordinal: 34000`）
- **Date**: `2026-12-29`
- **Status**: `PARTIAL` / 保持 `In Progress`（AC #4 真实 Flutter 4-Panel 对照仍为 R6：桌面 `91.0%`、移动 `66.1%`，未达 `95%`；且当前沙箱无 `nsh` 可执行文件访问权限，需宿主机/Zeron 跑 `nsh check/test`）

## 1. 改动文件（未触碰热点文件、未提交）

- `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`（523 行）
- `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`（783 行）
- `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（641 行）
- `nsh/workbench/TopBarMultiStateShowcase.tsx`（424 行）
- `nsh/workbench/TopBarMultiStateShowcase.test.tsx`（336 行）
- `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`
- `nsh/migration/handoffs/20261229-0045_group-p0-topcustom-to-coordinator_v28-big-nsh34-topbar-full-r29.md`（本文件）

**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。

## 2. 本轮完成项

1. **状态机边界与非法配置兜底（`ptilo_top_bar_config.ts`）**
   - 新增：`parseTopBarTabMode`、`parseHeaderItemPlacement`、`sanitizeTopBarRule`、`sanitizeTopBarZoneConfig`、`sanitizeTopBarCustomization`、`moveTopBarRule`、`setTopBarRulePlacement`。
   - `moveTopBarRule`：对负数、越界、非整数、`NaN`、`from === to` 均安全返回克隆原序，不修改输入数组。
   - `setTopBarRulePlacement`：强制保护 `isSlotPlaceholder` 不进入 `"overflow"`（自动钳制为 `"visible"`，允许 `"hidden"`），未知 placement 回退 `"visible"`。
   - 加固 `normalizeTopBarRules`、`partitionTopBarRules`、`serializeTopBarCustomization`、`saveTopBarCustomizationToStore` 对非法枚举值与布尔字段的归一化兜底。
2. **编辑器与渲染守卫（`ptilo_top_bar_editor.tsx`、`PtiloTopBar.tsx`）**
   - `ActionRuleListEditor` 复用 `moveTopBarRule` 与 `setTopBarRulePlacement`，首项禁用「上移」、末项禁用「下移」。
   - `CompactToggleTag` 补齐 `accessibilityLabel`。
   - `PtiloTopBar.tsx` 中 `activeTabMode()` 增加枚举守卫，非法值回退 `"compact"`。
3. **Showcase 与单测扩充（`TopBarMultiStateShowcase.tsx/.test.tsx`）**
   - 新增 Energy 主题切换按钮（`calm_m3e` ↔ `energy`），内存 store 写入路径接入 `sanitizeTopBarCustomization`。
   - 新增/强化单元测试覆盖：`moveTopBarRule` 全边界、`setTopBarRulePlacement` 槽位钳制、解析器/清洗器对损坏 JSON 的恢复、`normalizeTopBarRules` 非法 placement 回退、重置默认/页面覆盖隔离及 Dark/Light/Energy 三主题 token 区分度。

## 3. 验证命令与退出码

- **静态审计**（硬编码 hex / `numberOfLines` / 内联 `<svg>`）：
  - 命令：`grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx nsh/workbench/TopBarMultiStateShowcase.tsx nsh/workbench/TopBarMultiStateShowcase.test.tsx`
  - 结果：`GREP_EXIT=1`（**0 处命中**）
- **括号平衡校验**（Python 脚本检查上述 5 个文件）：
  - 退出码：`0`（5 个文件全部 `OK`）
- **NSH 离线校验与单测**：
  - 命令：`nsh check --offline` 与 `nsh test --offline --target macos --headless TopBarMultiStateShowcase.test.tsx`（Cwd: `nsh/workbench`）
  - 结果：`CHECK_EXIT=127` / `TEST_EXIT=127`（`/bin/sh: nsh: command not found`；沙箱对 `/Users/glow/.cargo/bin` 与 `/Users/glow/.local/bin` 返回 `Operation not permitted`）

## 4. 剩余待办（交由宿主机 / Zeron 复核）

1. 在宿主机或 Zeron 中执行 `nsh check --offline` 与 `nsh test --offline --target macos --headless TopBarMultiStateShowcase.test.tsx`。
2. 补齐 AC #4 真实 Flutter 4-Panel 对比（当前 R6：桌面 `1920×1210` `Match(<=12)=91.0%`、移动 `586×1210` `Match(<=12)=66.1%`），达到 `>= 95%` 后再变更任务状态。
