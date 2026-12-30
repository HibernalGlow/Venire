# R172 HEL-SIDEBAR-A 回执（NSH-76 侧边栏组件闭环包 · 6 文件）

- 日期：2026-12-30
- 范围：`nsh/packages/venire-ui/src/components/sidebar/` 下 6 个文件
- 工具边界：仅使用 `view_file` / `replace_file_content` / `write_to_file`（零命令、零编译、未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`）

## 改动摘要

1. `VenireSidebar.tsx`
   - 根容器与展开/折叠开关外层补齐 `accessibilityState={{ expanded }}`，并向折叠按钮 `VenireSidebarFooterRow` 透传 `accessibilityState`。
   - 根容器补充 `flexShrink: 0`，避免窄宽父容器挤压侧边栏轨道宽度。
   - 导航列表为空（`groups.length === 0`）且展开时补充统一中文空态文案「暂无导航项」（绑定 `palette().onSurfaceVariant`）。
   - 保持全部 `export` 与 `props` 契约不变。

2. `VenireSidebarNavItem.tsx`
   - `ENERGY_FAMILIES` 接入 `VENIRE_ENERGY_HUE_PAIRS`（`blue` / `green` / `teal` / `amber` / `yellow` / `red` / `cyan`），保留完整导出结构与 `EnergyFamilyName` 契约。
   - 交互容器补齐 `accessibilityState={{ selected }}`、`onKeyDown`（`Enter` / `Space`）与 `overflow-hidden min-w-0`。
   - 图标包裹层设置 `flexShrink: 0`，文案容器与 `<Text>` 补齐 `flex-1 min-w-0` + `flexShrink: 1`，窄宽不挤压图标、不裁切溢出。

3. `VenireSidebarGroupHeader.tsx`
   - 外层补充 `overflow-hidden`，标题非空时输出 `accessibilityLabel={props.title}` 并避免渲染空白占位文本。
   - 标题容器与 `<Text>` 补齐 `flexShrink: 1`，延续 `palette().onSurfaceVariant` 动态语义色。

4. `VenireSidebarFooterRow.tsx`
   - 新增向后兼容的可选 `accessibilityState` 回调 prop，默认回退 `focused ? { selected: true } : undefined`。
   - 交互容器补齐 `overflow-hidden min-w-0`，图标包裹层 `flexShrink: 0`，文案容器与 `<Text>` `flexShrink: 1`。

5. `VenireSidebarWorkspaceHeader.tsx`
   - 移除未使用的 `opPct` 临时变量，补充 `accentColor || palette().primary` 兜底防止空色值。
   - 组合工作区名称、置顶状态（「已置顶」）与副标题作为 `accessibilityLabel`，补齐 `accessibilityState={{ expanded }}` 与 `onKeyDown`。
   - 将固定 `w-[196px]` 替换为 `flex-1 min-w-0 overflow-hidden` + `flexShrink: 1`，图标/徽章/星标/展开箭头统一 `flexShrink: 0`，消除折叠态及窄宽溢出。

6. `VenireSidebarWorkspaceQuickStrip.tsx`
   - 工作区胶囊按钮补齐 `accessibilityState={{ selected: isActive() }}` 与 `onKeyDown`（管理按钮同步补齐键盘触发）。
   - `ws.accentColor` 增加 `palette().primary` 兜底，胶囊行与激活态胶囊补充 `min-w-0 overflow-hidden` + `flexShrink: 1`，未激活胶囊与徽章/管理区固定 `flexShrink: 0`。

## 契约与验证交接

- 全部原有 `props` / `export` 契约保留，仅 `VenireSidebarFooterRow` 新增可选 `accessibilityState`。
- 新增导入仅限仓库内已核实的 `VENIRE_ENERGY_HUE_PAIRS`（`../../tokens/venire_theme`）与 `nsh` 既有的 `Text`。
- 后续类型检查、编译、视觉回归与提交由宿主机 AGY 统一执行。
