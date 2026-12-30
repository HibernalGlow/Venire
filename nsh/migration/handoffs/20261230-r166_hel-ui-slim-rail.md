# V29-R166-HEL-UI-SLIM-RAIL 回执

- **任务**：优化 `nsh/workbench/src/PtiloExpressiveSlimRail.tsx` 窄侧栏按钮的 `accessibilityLabel`、`accessibilityState`（含 `selected`）、动态明暗语义色与对比度。
- **改动文件**：
  - `nsh/workbench/src/PtiloExpressiveSlimRail.tsx`
- **关键变更**：
  1. **动态明暗语义色与对比度**：
     - 启用原本未消费的 `props.isDark?.() ?? theme().isDark`（全部复用 `useVenireExpressiveTheme().colors` 已核实语义色 token，零新增导入）。
     - 暗色下侧栏边框提升为 `outline`（亮色保持 `outlineVariant`），工作区按钮背景采用 `surfaceContainerHigh` / `surfaceContainer` 并加 `outlineVariant` 描边、文字改用 `onSurface` 提升对比度。
     - 修复底部主题切换圆钮对比度：在 `primaryContainer` 背景上将文字色由 `primary` 修正为配对语义色 `onPrimaryContainer`。
  2. **无障碍属性**：
     - 全部 5 类按钮（切换工作区、导航项、主题切换、外观设置、返回首页）补充 `accessibilityState`（含 `selected` 状态）。
     - 动态化 `accessibilityLabel`：导航项选中时标注“（当前选中）”；主题切换按钮按当前明暗模式提示“切换为浅色/深色主题”；外观设置提示当前明暗模式；首页按钮基于首个目的地 `label` 动态提示“当前位于/返回”。
  3. **契约与边界**：
     - 完整保留 `PtiloExpressiveSlimRailProps` 与 `PtiloExpressiveSlimRail` 导出签名、布局尺寸及激活指示条表现不变。
     - 未新增导入，未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- **验证状态**：未执行编译/测试（按约定由宿主机 AGY 兜底）。
