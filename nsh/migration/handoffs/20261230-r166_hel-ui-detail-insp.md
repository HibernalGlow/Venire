# V29-R166-HEL-UI-DETAIL-INSP 回执

- **时间**：2026-12-29T19:01-08:00
- **任务**：优化详情检查器面板 `PtiloDetailInspectorPanel.tsx` 的动态明暗语义色、操作按钮 `accessibilityLabel` / `accessibilityState` 与中文空态可读性
- **状态**：代码改动已完成（按铁律零编译，构建/测试/提交由宿主机 AGY 兜底）

## 修改文件
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx`

## 主要改动
1. **动态明暗语义色（`s()` / `VenireDetailScheme`）**
   - 三个分区 `Card` 统一绑定 `containerColor="surfaceContainerLow"`，并显式应用 `backgroundColor: s().surfaceContainerLow` 与 `borderColor: s().outlineVariant`，确保浅色/深色/AMOLED 下表面与描边一致。
   - 桌面侧栏宽度数值 `Text` 增加 `primaryContainer` / `onPrimaryContainer` 圆角胶囊底色，提升数值对比度。
   - 工具栏操作与侧栏模块列表行按可见状态动态切换 `surfaceContainer`（可见）与 `surfaceContainerLowest` + `outlineVariant` 细边框（隐藏）。
   - 页脚持久化 key 增加 `flex-1` 与父容器 `gap-[8px]`，避免窄栏下与“恢复默认”按钮拥挤。
2. **无障碍属性补全**
   - 桌面/移动布局模式 `Chip` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 侧栏预设 `ButtonGroupItem` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 点击主区收起侧栏 `Switch` 补齐 `accessibilityLabel` 与 `accessibilityState={{ checked }}`。
   - 工具栏/模块上移下移 `IconButton` 补齐 `accessibilityState={{ disabled }}`，显隐切换 `IconButton` 补齐 `accessibilityState={{ checked, selected }}`。
   - 页脚“恢复默认” `Button` 补齐 `accessibilityLabel`。
3. **中文空态可读性**
   - 工具栏操作列表为空时渲染带动态语义色边框/背景的中文空态提示（“暂无可配置的工具栏操作” + 恢复默认引导）。
   - 侧栏模块列表为空时渲染带动态语义色边框/背景的中文空态提示（“暂无可排序的侧栏模块” + 恢复默认引导）。

## 契约与约束核对
- 原有 props (`PtiloDetailInspectorPanelProps`) 与全部 exports 保持完全不变。
- 未新增任何未核实导入或 i18n key；保留 `Icon` 原有主题色键名。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。
