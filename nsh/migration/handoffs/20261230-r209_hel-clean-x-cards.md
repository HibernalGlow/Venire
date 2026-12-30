# 20261230-r209_hel-clean-x-cards 回执

- **任务**：`【V29-R210-HEL-CLEAN-X-CARDS】` P0 API 清零（x 卡片/通知 `Each`/`If`/`Pressable`/`ScrollView`）
- **状态**：已完成（仅静态自检）
- **实际路径说明**：`x_notifications_view.tsx` 位于 `components/x/ui/x_notifications_view.tsx`（非 `components/x/` 顶层）。

## 修改文件（共 4 个）

1. `nsh/packages/venire-ui/src/components/x/XPostMediaGalleryPlaceholder.tsx`（299 行）
   - 将全部 9 处 `<If when={...}>` 改为 JSX 三元条件渲染 `{cond ? (...) : null}`。
2. `nsh/packages/venire-ui/src/components/x/XPostCard.tsx`（371 行）
   - 将全部 9 处 `<If when={...}>` 改为 JSX 三元条件渲染 `{cond ? (...) : null}`。
3. `nsh/packages/venire-ui/src/components/x/XNotificationRow.tsx`（217 行）
   - 将全部 5 处 `<If when={...}>` 改为 JSX 三元条件渲染 `{cond ? (...) : null}`。
   - 将 `<Each of={props.items()} key={(item) => item.id}>` 改为 `props.items().map((item, idx) => <XNotificationRow ... />)`（无 `key`）。
   - 将错误卡片 `containerColor="errorContainer"` 改为 `containerColor="surfaceContainerHigh"` 并以 `borderColor: props.scheme().error` 保留错误语义描边。
4. `nsh/packages/venire-ui/src/components/x/ui/x_notifications_view.tsx`（90 行）
   - 导入由 `Each, If, Pressable, ScrollView, Text, View` 改为 `Scroll, Text, View`。
   - 将 `<ScrollView>` 改为 `<Scroll>`，`<Pressable>` 改为 `<View role="button">`。
   - 将 `<Each items={() => items} key={(item) => item.id}>` 改为 `items.map((item) => ...)`（无 `key`）。
   - 将全部 4 处 `<If when={...}>` 改为 JSX 三元条件渲染 `{cond ? (...) : null}`。

## 静态自检结果

- 禁用 API 扫描（`<Each`/`</Each>`/`<If`/`</If>`/`Pressable`/`ScrollView`/`onCleanup`/`numberOfLines`/`accessibilityRole`/`errorContainer`/`key=`/`fit=`）：`TOTAL_HITS: 0`。
- 单文件行数上限（<= 1000）：全部达标（90–371 行）。
- 边界检查：未触碰 `x_dm_view.tsx`、`x_lists_view.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 等禁改文件；未运行 `cargo`。
