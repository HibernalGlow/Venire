# V29-R210-HEL-CLEAN-DIALOGS

- **任务**: P0 API 清零 · `nsh/packages/venire-ui/src/components/dialogs/` 下 5 个文件
- **范围约束**: 仅修改指定 5 个文件；未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 或任何禁止文件；未运行 `cargo` 或截图测试（仅静态自检）。

## 修改摘要

1. `ptilo_utility_views.tsx` (175 行)
   - 移除 `nsh` 非法导入 `Each`/`If`/`ScrollView`，改为 `Scroll`/`Text`/`View`。
   - `<ScrollView>` -> `<Scroll>`。
   - 3 处 `<Each>`（`ranges`、`tabs`、`props.actions`）改为 `.map(...)`（无 `key`）。
   - 6 处 `<If>`（`onShuffleLayout`、`onResetLayout`、`onExportCsv`、`onCleanupPress`、`subtitle`、`actions`）改为三元表达式。
2. `ptilo_tag_action_menu.tsx` (98 行)
   - 移除 `nsh` 非法导入 `If`/`Pressable`，改为 `Text`/`View`/`signal`。
   - `<Pressable>` 改为 `<View role="button" accessibilityLabel={...} accessibilityState={{ disabled: Boolean(props.disabled) }} onPress={...}>`（保留 `disabled` 守卫与原无障碍标签）。
   - 8 处 `<If>`（外层菜单与 7 个 `MenuItem`）改为三元表达式。
   - 顺带修正 `const [menuOpen, setMenuOpen] = signal(false)` 为合法 NSH API `const menuOpen = signal(false)` / `menuOpen.set(...)`。
3. `PtiloTagActionMenuRow.tsx` (365 行)
   - 将未导入的 6 处 `<If>`（`dividerBefore`、`sectionTitle`、`icon`、`detail`、`subtitle`、`showCheck`）改为三元表达式。
4. `ptilo_expressive_datetime_range_dialog.tsx` (222 行)
   - 移除 `nsh` 非法导入 `Each`，改为 `signal`/`Text`/`View`。
   - 5 处 `<Each>`（年/月/日/时/分网格）改为 `.map(...)`（无 `key`）。
5. `ptilo_feature_dialogs.tsx` (264 行)
   - 移除 `nsh` 非法导入 `Each`，改为 `Scroll`/`signal`/`Text`/`View`。
   - 5 处 `<Each>`（系列章节、屏蔽标签、搜图引擎、标签工作台、订阅列表）改为 `.map(...)`（无 `key`）。

## 静态自检结果

- 行数: 175 / 98 / 365 / 222 / 264（均 <= 1000 行）
- 禁用 API 扫描 (`Each|If|Pressable|ScrollView|onCleanup|numberOfLines|accessibilityRole|errorContainer|fit=|key={`): **CLEAN: 0 hits**
- 验证状态: 仅静态自检（未执行真机截图 / `cargo`）。
