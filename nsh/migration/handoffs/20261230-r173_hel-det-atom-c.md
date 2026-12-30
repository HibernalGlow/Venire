# V29-R173-HEL-DET-ATOM-C 详情原子与文章卡闭环回执

- **批次**：`V29-R173-HEL-DET-ATOM-C`（5 文件闭环）
- **范围**：`nsh/packages/venire-ui/src/components/detail/`（4 文件）+ `tag_article_cards/`（1 文件）
- **执行模式**：零编译、仅 `view_file` / `replace_file_content` / `write_to_file`（未触碰 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl` / `NSH-88`）

## 改动清单（5/5 已实改）

1. `nsh/packages/venire-ui/src/components/detail/VenireDetailBentoSurface.tsx`
   - 移除 `getDetailScheme(..., "ptilo_sage")` 与 `applyDetailAmoledOverride` 冗余导入及橄榄绿静态回退，统一走 `detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack)` 动态语义色。
   - `VenireDetailMiniPill` / `VenireDetailCollapsePill` 补齐 `accessibilityLabel`、`accessibilityState={{ selected }}`、`maxWidth: "100%"`、`truncate` 与 `flexShrink: 1 / minWidth: 0`（图标包裹 `flexShrink: 0`）。
   - `VenireDetailBentoSectionHeader` 标题补充 `flexShrink: 1, minWidth: 0`，前导色块/Canvas 徽标补充 `flexShrink: 0`。

2. `nsh/packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard.tsx`
   - 标题补充 `flexShrink: 1`；`sourceLabel` 胶囊补充 `maxWidth: "45%"`、`overflow: "hidden"` 与 `truncate` 防止窄宽挤占标题。
   - 作者右侧箭头、系列徽标两侧图标、ConnectedButtonGroup 各 38x38 按钮与翻译按钮容器均补充 `flexShrink: 0`。
   - 为 Pixiv 跳转按钮、系列胶囊、下载、收藏、稍后查看、保留、阅读器、浏览器打开及关注/翻译包裹节点补齐中文 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。

3. `nsh/packages/venire-ui/src/components/detail/VenireDetailTagChip.tsx`
   - 移除 `getDetailScheme(..., "ptilo_sage")` 橄榄绿静态回退与多余导入，统一派生自 `detailSchemeFromExpressiveColors`。
   - 补齐中文语义 `accessibilityLabel`（含前缀与 `（已屏蔽）`/`（收藏）` 后缀）及 `accessibilityState={{ selected: isChecked() }}`。
   - 勾选图标容器补充 `flexShrink: 0`。

4. `nsh/packages/venire-ui/src/components/detail/VenireDetailThumbnailDockPill.tsx`
   - 外层容器增加 `flex-wrap`、`maxWidth: "100%"` 与中文 `accessibilityLabel`（含当前页/总页数）。
   - 每个缩略图按钮补充 `accessibilityLabel`、`accessibilityState={{ selected: active() }}` 与 `flexShrink: 0`；缩略图 `<Image>` 补齐 `accessibilityLabel`；页码徽章与图层图标容器补充 `flexShrink: 0`。

5. `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`
   - 外层卡片与封面补充 `maxWidth: "100%"`、`flexShrink: 0`、`overflow: "hidden"`；封面分类 `Badge` 外层补充 `maxWidth: Math.max(0, w - 16)` 防溢出。
   - 正文容器补充 `minWidth: 0`，标题与日期补齐 `flexShrink: 1, minWidth: 0`（日期加 `truncate`）。
   - 外层交互卡片补充含日期的中文 `accessibilityLabel` 与 `accessibilityState={{ selected: false }}`。

## NSH TSX 类型与规范自检

- 未使用 `style={() => ...}`、`accessibilityLabel={() => ...}`、`accessibilityState={() => ...}`。
- 未使用 `numberOfLines` 或 `accessibilityRole`。
- 未引入未定义色值 token（沿用 `VenireDetailScheme` 与 `nsh-m3` 已验证语义 token：`tertiaryContainer` / `onTertiaryContainer` / `onPrimaryContainer` / `onSurfaceVariant`）。
- 未调用 `run_command` / `grep_search` / `list_dir`；未修改 `done_queue.jsonl`。

## 待宿主机 AGY 兜底验证

- `tsc` / typecheck、构建与真机/模拟器窄宽视觉及暗黑/动态色切换验收统一由宿主机 AGY 执行。
