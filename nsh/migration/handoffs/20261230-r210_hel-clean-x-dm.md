# V29-R210-HEL-CLEAN-X-DM 回执

- **日期**：2026-12-30
- **任务**：【P0 API 清零·x DM/Lists】清除 `x_dm_view.tsx` 与 `x_lists_view.tsx` 残留 `<Each>`/`<If>`/`Pressable`/`ScrollView`
- **状态**：已完成（仅静态自检）

## 修改文件（实际路径位于 `x/ui/`）

1. `nsh/packages/venire-ui/src/components/x/ui/x_dm_view.tsx`（202 行）
   - `import { Each, If, Pressable, ScrollView, Text, View, signal } from "nsh"` → `import { Scroll, Text, View, signal } from "nsh"`
   - `<Each>`（2 处：rooms / messages）→ `.map()`，移除 `key=` 与 accessor 调用（`room()`→`room`，`msg()`→`msg`）
   - `<If>`（7 处）→ 条件三元 `{cond ? (...) : null}`
   - `<Pressable>`（2 处：会话卡片 / 删除消息）→ `<View role="button" accessibilityLabel={...} onPress={...}>`
   - `<ScrollView>`（2 处）→ `<Scroll>`
   - 保持全部 DM 列表、消息发送/删除、返回/刷新/加载更多交互不变。

2. `nsh/packages/venire-ui/src/components/x/ui/x_lists_view.tsx`（225 行）
   - `import { Each, If, Pressable, ScrollView, Text, View, signal } from "nsh"` → `import { Scroll, Text, View, signal } from "nsh"`
   - `<Each>`（3 处：lists / posts / members）→ `.map()`，移除 `key=` 与 accessor 调用
   - `<If>`（7 处）→ 条件三元 `{cond ? (...) : null}`
   - `<Pressable>`（1 处：打开列表）→ `<View role="button" accessibilityLabel={...} onPress={...}>`
   - `<ScrollView>`（2 处）→ `<Scroll>`
   - 保持列表目录、详情、成员弹窗与新建/编辑/删除交互不变。

## 静态自检

- `grep -nE '\b(Each|If|Pressable|ScrollView|onCleanup|numberOfLines|accessibilityRole|errorContainer|outline)\b|\bkey='`：0 命中（`CLEAN: zero forbidden API matches`）。
- 行数合规：`x_dm_view.tsx` 202 行、`x_lists_view.tsx` 225 行（均 <=1000）。
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 等禁区/共享热点。
