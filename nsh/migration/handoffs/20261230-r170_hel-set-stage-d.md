# V29-R170-HEL-SET-STAGE-D 回执

- 日期：2026-12-30（本地 2026-12-29）
- 任务包：设置预览舞台闭环包 D（4 文件）
- 执行模式：仅 `view_file` / `write_to_file`（未调用 `run_command` / `grep_search` / `list_dir`），零编译由宿主机 AGY 兜底。

## 改动文件与要点

1. `nsh/packages/venire-ui/src/components/settings/ptilo_settings_browse_stage.tsx`
   - 核实：已全量接入 `useVenireExpressiveTheme()` 动态语义色，无硬编码 Hex/固定黑白/橄榄绿/青色。
   - 补齐卡片、收藏爱心、重置、3 个场景切换按钮、5 个开关按钮的 `accessibilityLabel` 与 `accessibilityState`（`selected` / `checked`）。
   - 头部文本、卡片标题及报错提示补充 `minWidth: 0` / `flexShrink: 1` / `maxWidth: "100%"` 防窄宽裁切。
   - 新增「隐藏已收藏」导致无可见卡片时的中文空态提示。

2. `nsh/packages/venire-ui/src/components/settings/ptilo_settings_cards_live_stage.tsx`
   - 核实：已全量接入 `theme().colors.*` 动态语义色，无硬编码色值。
   - 补齐聚光灯工具条预览、喜爱/风格反应按钮、横向带与聚光灯开关按钮的 `accessibilityLabel` 与 `accessibilityState`。
   - 预览卡与底部/反应行补充 `maxWidth: "100%"`、`minWidth: 0`、`flexShrink: 1` 与 `flexWrap: "wrap"` 防窄宽溢出裁切。

3. `nsh/packages/venire-ui/src/components/settings/ptilo_settings_control_stage.tsx`
   - 核实：已全量接入 `theme().colors.*` 动态语义色，无硬编码色值。
   - 补齐根容器、摘要胶囊及面板容器的 `accessibilityLabel`。
   - 面板卡片调整为 `minWidth: 0` / `maxWidth: "100%"` / `flexShrink: 1`，消除窄宽强制 `minWidth: 180` 溢出风险。
   - 新增 `panels.length === 0` 时的中文空态提示（「暂无可预览的设置项」）。

4. `nsh/packages/venire-ui/src/components/settings/ptilo_settings_danmaku_shape_stage.tsx`
   - 核实：已全量接入 `theme().colors.*` 动态语义色，无硬编码色值。
   - 消除英文枚举泄漏：新增 `DANMAKU_STYLE_LABELS`、`DANMAKU_AREA_LABELS`、`SHAPE_PRESET_LABELS` 中文映射，替换状态文本中的 `EDGE_BANDS` / `TRANSLUCENT_PILL` / `COOKIE_12_SIDED` 等原始枚举；`Hero` 标签中文化为「主视觉」。
   - 补齐两个 `Switch`、弹幕样式/区域按钮、测试发射/注入按钮、形状预设按钮及表面预览的 `accessibilityLabel` 与 `accessibilityState`。
   - 头部文本、弹幕预览胶囊、操作行与表面预览行补充 `minWidth: 0` / `flexShrink: 1` / `flexWrap: "wrap"`。

## 契约与约束核查

- Props / export 契约：全部保留原有导出与接口签名，未新增未核实导入。
- 边界守则：未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码，未写 `done_queue.jsonl`。
- 待宿主机 AGY 兜底：TypeScript 类型检查（重点确认 `nsh-m3` 的 `Button` / `Switch` 是否原生透传 `accessibilityState` 与 `accessibilityLabel`）、构建、测试与提交。
