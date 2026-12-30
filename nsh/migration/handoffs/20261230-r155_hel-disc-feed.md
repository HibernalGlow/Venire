# R155 HEL-DISC-FEED — `ptilo_artwork_feed.tsx` 只读审计

- 范围：`nsh/packages/venire-ui/src/components/discover/ptilo_artwork_feed.tsx`（共 190 行）
- 约束确认：只读审计，未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`；`App.tsx` 保持不动（448 ≤ 600）。

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值：0 处**。所有颜色已通过 `useVenireExpressiveTheme()` 的 `theme().colors.*` 获取：
  - `onSurfaceVariant`（L78 空态文案、L125 画师名、L136 未收藏计数）
  - `surfaceContainerLow`（L93 默认卡片背景）
  - `outlineVariant`（L94 默认卡片边框）
  - `onSurface`（L104 作品标题）
  - `primary`（L136 已收藏文案）
- **非色值硬编码样式建议**：
  - `borderRadius: 14`（L95）→ 对齐 shape token（如 `theme().shapes.medium`）。
  - `fontSize: 12.5 / 13 / 11.5 / 11`（L78, L102, L124, L134）→ 对齐 typography scale（`bodySmall` / `titleSmall` / `labelSmall`）。
  - `spacing ?? 12`、`padding: 10`、`paddingVertical: 32`、`rowGap: 6`、`columnGap: 8`（L62, L76, L96-97, L113）→ 收敛至 spacing token。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用度：中低**。仅复用 1 个 `nsh-m3` 组件：`Card`（`variant="outlined"`，L7, L88），且内联覆盖了背景/边框/圆角/内边距。
- **可改进点**：
  - 画师点击区（L116-120）使用裸 `<View role="button" onPress={...}>` 模拟按钮，缺少 M3 state layer/ripple，建议改用 `nsh-m3` `TextButton` 或 `Button`。
  - 空态（L72-82）为裸 `<View>` + `<Text>`，缺少 Expressive 空态原语或图标引导。
  - Props 已声明 `cardInfoStyle`、`keptIds`、`onToggleBookmark`、`onQuickDownload`（L41, L45, L48, L49），但在 `renderDefaultCard` 中**均未消费**；收藏态仅切换文字与颜色，未挂 `IconButton` / `Chip` / `Badge`。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

共发现 **4 处**硬编码中文文案（及 1 处魔法 ID）：

| 行号 | 当前文本 | 建议 `nsh-i18n` Key | 说明 |
| --- | --- | --- | --- |
| L79 | `暂无匹配作品` | `discover.artwork_feed.empty` | 空态提示 |
| L90 | `` `打开作品 ${art.title}` `` | `discover.artwork_feed.a11y.open_artwork` | `accessibilityLabel`，参数 `{ title }` |
| L118 | `` `查看画师 ${art.artistName}` `` | `discover.artwork_feed.a11y.open_artist` | `accessibilityLabel`，参数 `{ name }` |
| L140 | `已收藏` | `discover.artwork_feed.bookmarked` | 收藏态文案 |
| L67 | `"artist:0"` | 常量 `UNKNOWN_ARTIST_ID` | 非 i18n，建议抽取语义常量 |

## 4. 最小单测缺口

1. **空态分支**：`items: []` 时渲染 `artwork_feed_empty_${destination}` 与空态文案；支持自定义 `testID` 覆盖。
2. **布局分支**：`layoutMode: "stream"` 输出 `artwork_feed_stream_*` 且 `isStream: true`；`grid` 模式强制 `aspectMode = "square"`，其余回退 `cardAspectMode ?? "masonry"`。
3. **`openAuthor` 回退**：`artistId` 为 `""` 或 `"artist:0"` 时触发 `onOpenDetail(art)` 而非 `onOpenArtist`；有效 ID 时透传 `(artistId, artistName)`。
4. **收藏态渲染**：`bookmarkedIds` 命中时显示 `"已收藏"` 与 `primary` 色，未命中时显示 `bookmarkCount ?? 0` 与 `onSurfaceVariant` 色。
5. **`renderCard` 透传**：验证自定义卡片收到 `computePtiloAspectRatioOrNull` 计算结果及正确 `isStream`。
6. **Key 稳定性**：`sourcePrefix:art.id` 在 stream 与 masonry 分支保持一致。

## 5. 备注

- 本次仅执行 `view_file` 与 `write_to_file`，未运行构建/测试/提交，由宿主机 AGY 兜底。
