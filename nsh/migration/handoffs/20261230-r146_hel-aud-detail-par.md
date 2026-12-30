# V29-R146-HEL-AUD-DETAIL-PAR — DetailParityShowcase 只读审计

- 范围：`nsh/workbench/DetailParityShowcase.tsx`（全文件 223 行，已读 1–223 行）
- 性质：只读审计；未改业务代码、`App.tsx`、`vendor/`、共享热点及 `done_queue.jsonl`

## 1. 硬编码 hex/RGB 颜色与建议主题 token

| 行号 | 当前值 | 用途 | 建议 token / 方案 |
| :--- | :--- | :--- | :--- |
| L85 | `#3E513B` | `galleryCard` 预览占位底色 | `scheme().secondaryContainer` 或 `surfaceContainerHighest`（若模拟图面，抽入 fixture） |
| L91 | `#FFFFFF` | `galleryCard` 预览叠加文字 | 配对 `scheme().onSecondaryContainer` / `onPrimary`；深色图面叠加层建议统一 `onImageOverlay` token |
| L113–114 | `rgba(64,72,76,0.28)` / `rgba(191,200,205,0.28)` | 外层卡片边框 | 改为 `withAlpha(scheme().outlineVariant, 0.28)` 或 `nsh-m3` `outlineVariant` |

其余背景与文字已走 `getDetailScheme(isDark())`（`surface`、`surfaceContainerLow`、`onSurface`、`onSurfaceVariant`、`primary`、`secondary`、`tertiary`）。

## 2. 硬编码文案与建议 `nsh-i18n` key

| 行号 | 当前文案 | 建议处理 / key |
| :--- | :--- | :--- |
| L23–29 | `白面鸮`、`厚涂`、`明日方舟`、`玻璃花房`、`清晨`、`原创构图` | 模拟 fixture 数据，建议抽至 fixture 文件；`AI屏蔽` 建议 `detail.tag.aiBlocked` |
| L52 / L60 | `标签` / `#` | `detail.section.tags` / `detail.tag.prefix`（或保留符号常量） |
| L75 / L93 | `画面预览` / `晨雾中的白面鸮与玻璃花房 · P1` | `detail.section.gallery` / fixture 占位文案 |
| L122 | `作品详情` | `detail.header.title` |
| L141 / L147 | `晨雾中的白面鸮与玻璃花房` / `白面鸮工房 · @ptilopsis_lab · Pixiv` | fixture 作品标题与作者元信息 |
| L168 | `作品信息` | `detail.section.stats` |
| L174 / L177 / L180 | `3.8w 浏览` / `4.2k 点赞` / `2.9k 收藏` | `detail.stats.views` / `detail.stats.likes` / `detail.stats.bookmarks`（参数化 `{count}`） |
| L183 | `12-18` | fixture 日期，建议本地化日期格式化 |
| L191 / L200 | `评论` / `夜轨：光影层次太舒服了…` | `detail.section.comments` / fixture 评论内容 |
| L207 | `收起详情` | `detail.action.collapse` |
| L218 | `NEXT_STATE` | parity harness 专用触发文本，无需进入业务 `nsh-i18n` |

## 3. 平行手搓 M3 组件风险与 `nsh-m3 0.3.3` 复用评估

- **高风险（L124–134）**：Header 关闭按钮手搓 `<View role="button" class="w-[36px] h-[36px]">` + `<DetailGlyph name="close" />`，缺 `nsh-m3` `IconButton` 的 state-layer/ripple、focus 态与 `accessibilityLabel`；且点击热区 `36px` 小于 M3 最小 `48×48dp`（外层 header 虽为 `48px`，内层 View 仍仅 `36px`）。建议替换为 `nsh-m3 0.3.3` `IconButton`。
- **低风险（L7, L218）**：直接引用 `nsh/base` `Button` 且以 `opacity: 0.01` 作为隐藏状态切换触发器，未复用 `nsh-m3` `Button`；缺 `accessibilityLabel` / `testID`。
- **结构提示（L106–116）**：外层 `borderRadius: 28` 容器手工拼装边框与底色，建议评估由 `VenireDetailBentoSurface` 统一封装。
- **主题链路提示**：组件依赖 `getDetailScheme(isDark())` + `isDark` prop 透传，未直接消费 `nsh-m3` ThemeProvider；需在下游 `venire-ui/src/components/detail` 核查是否已对齐 `nsh-m3 0.3.3` token。

## 4. 最小单测覆盖建议

1. **状态与响应布局**：连续点击 `NEXT_STATE` 遍历 `STATES`（暗色窄屏 → 亮色窄屏 → 暗色宽屏），断言 `wide=true` 为 `flex-row` 3:2 分栏、窄屏为 `flex-col` 堆叠。
2. **明暗主题切换**：断言 `isDark` 切换后外层容器与文本颜色随 `getDetailScheme(isDark())` 更新，且不存在遗留硬编码色值回归。
3. **标签与卡片内容**：断言 7 个 `TAGS`（覆盖 `favorite`/`accent`/`normal`/`blocked`）及 `玻璃花房` 的 `selected=true` 状态；断言 4 张卡片标题与 `countText`（`7`/`3`/`2400×3200`/`2`）。
4. **交互与可访问性**：断言 `comments` 卡片 `collapsible={true}` 可展开/收起；关闭按钮、TagChip、`CollapsePill` 的 `onPress` 可触发（迁移 `IconButton` 后补 `48px` 热区与 `accessibilityLabel` 断言）。
