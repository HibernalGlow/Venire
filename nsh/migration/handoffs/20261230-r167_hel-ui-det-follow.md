# V29-R167-HEL-UI-DET-FOLLOW 回执

- **任务**：优化 `PtiloExpressiveFollowButton` 动态明暗语义色、`accessibilityLabel` / `accessibilityState`（含 `selected` / `busy` / `disabled`）、中文文案与弹性过渡动效。
- **修改文件**：`nsh/packages/venire-ui/src/components/detail/ptilo_detail_expressive_follow_button.tsx`
- **关键改动**：
  1. **修复并优化动态明暗语义色**：将不存在的 `theme().scheme.*` 改为已核实的 `theme().colors.*`（`primaryContainer` / `onPrimaryContainer`、`tertiaryContainer` / `onTertiaryContainer`），并结合 `theme().isDark` 与 `colors().outlineVariant` 补足暗色/已关注态描边对比度与 `busy`/disabled 态透明度区分。
  2. **无障碍属性补全**：为 `Pressable` 增加动态 `accessibilityLabel`（覆盖“关注/已关注，点击关注/取消关注”及 `busy` 态“正在关注/正在取消关注”）与 `accessibilityState={{ selected: followed(), busy: busy(), disabled: isDisabled() }}`。
  3. **中文文案兜底**：清洗 `followLabel` 后若为空则兜底 `"关注"`；`followingLabel` 空白时兜底 `"已关注"`，避免出现空文案或重复 `+` 号。
  4. **弹性动效保留与规范化**：复用已核实的 `useVenireMotionRole("microEffect")` 与 `buildVenireTransitionStyle`（来自 `../expressive`），保留按压圆角形变（`12↔9` / `999↔16`）与微缩回弹（`scale: 0.94`），支持系统减弱动画降级。
- **契约与边界**：
  - 保留全部导出与 props：`sanitizeFollowLabel`、`PtiloExpressiveFollowButtonProps`、`PtiloExpressiveFollowButton`、`Tree__PtiloExpressiveFollowButtonState_build`。
  - 未新增未核实导入；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- **验证状态**：零编译/零运行命令执行，待宿主机 AGY 统一执行类型检查、构建与提交。
