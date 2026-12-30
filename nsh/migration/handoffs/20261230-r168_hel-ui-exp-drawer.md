# V29-R168-HEL-UI-EXP-DRAWER Handoff

- **日期**: 2026-12-30
- **任务**: 优化 `VenireNonModalSideDrawer.tsx` 动态明暗语义色、无障碍语义与对比度
- **改动文件**: `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx`

## 变更摘要
1. **动态明暗语义色与层级对比度**
   - 抽屉主表面填充色：暗色模式提升为 `surfaceContainer`，亮色模式保持 `surfaceContainerLow`，无全屏暗 scrim 时也能明确区分浮层边界。
   - 抽屉边框色：暗色模式提升为 `outline`，亮色模式保持 `outlineVariant`。
   - 抽屉头部底色：暗色模式使用 `surfaceContainerHigh`，亮色模式使用 `surfaceContainer`，强化标题栏与内容区层级。
   - 标题栏 `Divider`：AMOLED 暗色模式下使用 `outline`，其余场景保持 `outlineVariant`。
   - 关闭按钮 `Icon`：暗色模式切换为 `onSurface` 提升对比度，亮色模式保持 `onSurfaceVariant`。
   - 内容区容器显式绑定 `backgroundColor: drawerFillColor()`。
2. **无障碍属性完善**
   - 抽屉容器补充 `accessibilityLabel`（带 `title` 时为 `${title}侧栏`，否则为 `侧栏`）与 `accessibilityState={{ expanded: props.open }}`。
   - 点击主内容区关闭热区补充语义化 `accessibilityLabel` 与 `accessibilityState={{ expanded: props.open, disabled: !props.open }}`。
   - 头部关闭 `IconButton` 补充语义化 `accessibilityLabel`（带 `title` 时为 `关闭${title}`，否则为 `关闭侧栏`）与 `accessibilityState={{ expanded: props.open, disabled: !props.open }}`。
3. **契约与边界检查**
   - 零新增导入；所有原有 `props` 与 `export` 契约完全保持不变。
   - 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。

## 验证说明
- 本轮严格遵循零编译规则，未执行构建/测试/提交；请由宿主机 AGY 兜底进行类型检查、编译与双主题可视化验收。
