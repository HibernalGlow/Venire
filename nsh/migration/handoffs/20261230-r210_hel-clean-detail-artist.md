# V29-R210-HEL-CLEAN-DETAIL-ARTIST

- Date: 2026-12-30
- Scope: `nsh/packages/venire-ui/src/components/detail/` 下 4 个 Artist 交互文件 P0 非法 API 清零
- Mode: 仅静态自检（未跑 `cargo` / 未碰 `nsh/workbench/target` / 未改共享热点与禁碰文件）

## 修改文件

1. `ptilo_artist_selection_bar.tsx` (435 lines)
2. `ptilo_artist_related_sheet.tsx` (480 lines)
3. `ptilo_artist_workspace.tsx` (433 lines)
4. `ptilo_artist_platform_identities.tsx` (529 lines)

## 变更摘要

- `from "nsh"` 导入移除 `Each` / `Pressable` / `ScrollView` / `Show`，仅保留实际使用的 `Scroll` / `Text` / `View` / `Image`
- `<Each of={fn} key={...}>` → `{() => fn().map(...)}`；`<Show when={...} fallback={...}>` → `{() => cond ? ... : ...}`
- `<ScrollView direction="horizontal">` → `<Scroll horizontal={true}>`；`<ScrollView direction="vertical">` → `<Scroll>`
- `<Pressable>` → `<View>`，事件保留 `onPress`（经 `.nsh/types/nsh/types.d.ts` `HostProps` 校验，`View` 无 `onClick`）
- `ptilo_artist_related_sheet.tsx` 中 `<Image source={{ uri }} />` → `<Image src={...} style={{ ..., objectFit: "cover" }} />`
- 移除 JSX `numberOfLines={1}` prop
- `accessibilityLabel` 统一为 `string` 表达式（清除残留 `() => ...` 函数形式，不回退 R208）
- `theme().scheme.errorContainer` / `onErrorContainer` → `theme().scheme.error` / `onError`；`theme().scheme.outline` → `theme().scheme.primary`（保持动态语义色不回退）

## 静态自检

- `wc -l`: 435 / 480 / 433 / 529（均 <=1000 行）
- `grep -En '\b(Each|If|Pressable|ScrollView|Show|onCleanup|numberOfLines|accessibilityRole|errorContainer|onErrorContainer)\b|scheme\.outline\b|\bfit=|\bdirection=|source=\{\{|accessibilityLabel=\{\(\)'`: **0 matches (CLEAN)**
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 等禁碰/热点路径
