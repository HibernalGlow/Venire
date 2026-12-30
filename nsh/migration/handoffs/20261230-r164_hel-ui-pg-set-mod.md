# V29-R164-HEL-UI-PG-SET-MOD

- 目标文件: `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`（仅改 L261+，L1-260 未动）
- 约束核验: 未调用 `run_command`/`grep_search`/`list_dir`；未新增导入；未改 props/export 契约；未碰 `App.tsx`/`vendor/`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`/`done_queue.jsonl`

## 实质性 UI 与无障碍改进

1. **网络设置 (`renderNetworkSection`)**
   - 顶部状态卡（直连 / DoH / 图床模式）补齐中文 `accessibilityLabel` 与 `accessibilityState={{ selected: on }}`。
   - 启用/未启用状态切换动态明暗语义色：`containerColor`、`borderColor`、图标底色与文本颜色随 `on` 在 `col`/`sc.onSurface` 与 `sc.outlineVariant`/`sc.onSurfaceVariant` 间动态切换。
   - 端点策略列表项（App API / OAuth）外层补齐中文 `accessibilityLabel`。
2. **媒体与流媒体调试台 (`renderFushiMediaSection`)**
   - 新增基于 `mediaUrlInput().trim().length > 0`、`backend`、`fit` 的动态中文提示与语义状态。
   - `TextField` 增强状态感知 `accessibilityLabel`，并补充动态着色提示文案（已填来源高亮 `tc().primary`，空态 `sc.onSurfaceVariant`）。
   - `加载并播放` `Button` 外层补充 `accessibilityState={{ selected: backend === "fushi" }}` 与动态中文 `accessibilityLabel`。
   - `Fushi 实时画面视口` 补齐组合中文 `accessibilityLabel` 与 `accessibilityState={{ selected: hasMediaUrl }}`，边框、徽标色（`primaryContainer`/`surfaceContainerHigh`）、播放按钮底色及提示文案均随明暗主题与输入状态动态切换。
3. **导航与权限设置 (`renderNavigationSection` / `renderPermissionsSection`)**
   - `open-topbar-customizer` 按钮补充 `accessibilityState={{ selected: false }}` 与更清晰的中文 `accessibilityLabel`。
   - 权限列表每项外层补齐含状态与说明的中文 `accessibilityLabel` 及 `accessibilityState={{ selected: false }}`。

## 后续交接

- 请宿主机 AGY 执行类型检查、构建/测试与提交。
