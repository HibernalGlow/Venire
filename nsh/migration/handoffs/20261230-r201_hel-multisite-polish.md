# V29-R201-HEL-SHIM-MULTISITE 回执

- 日期：2026-12-30
- 范围：活 UI 精修 · 多站点通用空态/错误态（纯文件）
- 状态：已完成（未跑 `cargo`，未触碰 `nsh/workbench/target`、`vendor/`、`venire_telegram_ui`、`venire_swimlane`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）

## 核查结果

- `nsh/packages/venire-ui/src/components/multisite/` 不存在；实际活组件位于 `nsh/packages/venire-ui/src/components/sites/`、`discover/ptilo_site_home.tsx`、`detail/ptilo_site_detail*.tsx` 与 `nsh/packages/site-shell/src/`。
- `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：已无硬编码 Hex、无 `errorContainer`，`accessibilityLabel` 均为 `string`（经 `tr(...)` 解析），空态与错误态均复用动态语义色与 `nsh-m3` 组件。
- `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：Canvas 矢量图标，无硬编码 Hex，`accessibilityLabel` 为 `string`。
- `nsh/packages/venire-ui/src/components/discover/ptilo_site_home.tsx`：空态与顶部按钮无硬编码 Hex、无 `errorContainer`，`accessibilityLabel` 均为 `string`。
- `nsh/packages/site-shell/src/shell/ptilo_site_logo.tsx`：站点 Logo `<Image>` 使用 `class="w-full h-full object-contain"`（未误用 `fit=`，Logo 保持 `contain` 未改为 `cover`）。

## 已修改文件（2 files, +7 / -9）

1. `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`
   - `DANBOORU_SITE_PRESET`：移除硬编码 Hex `accentColor: "#2B6CB0"`，改为语义色角色 `accentRole: "primary"`（与 `REALBOORU_SITE_PRESET` 对齐，由 `PtiloSiteHomeView` 动态解析当前主题主色）。
2. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx`
   - 移除失败附件行与重试按钮中全部 `errorContainer` / `onErrorContainer` 引用（4 处）。
   - 改为 `surfaceContainerHigh` 底色 + 失败时 `borderWidth: 1` / `borderColor: theme().scheme.error` 描边，以及 `theme().scheme.error` 标题/副标题文字色，重试按钮背景保持 `"transparent"`，无障碍 `accessibilityLabel` 保留为 `string`。

## 静态验证

- `rg -n "errorContainer|onErrorContainer|#2B6CB0" nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx` -> `CLEAN: zero matches`。
- `git diff --stat` 确认仅改动上述 2 个文件，单文件行数远低于 1000 行约束。
- 注：`ptilo_site_detail.tsx` 与 `ptilo_site_detail_sections.tsx` 仍存在既有 `Each`/`Show`/`Pressable`（本次纯文件精修未改动其渲染控制流以免引入未测回归）。
