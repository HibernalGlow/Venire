# V29-R155-HEL-DISC-CARDS 只读审计：`ptilo_feed_cards.tsx`

- **目标文件**：`nsh/packages/venire-ui/src/components/discover/ptilo_feed_cards.tsx`（共读取前 300 行，已覆盖全文件）
- **约束核对**：只读审计，未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 与 `done_queue.jsonl`。

## 1. 硬编码色值与主题 Token 建议

| 行号 | 位置 | 现状 | 建议 |
| --- | --- | --- | --- |
| L168 | `buildImageArea` (`infoStyle === "overlay"`) | `backgroundColor: "rgba(0,0,0,0.52)"` | 替换为主题 scrim token（如 `theme().colors.scrim` 叠加 0.52 透明度，或统一语义遮罩 token），避免硬编码字面量。 |

- **已接入主题（正向）**：`CornerBadge` 调用处（L155-156）使用 `secondaryContainer`/`onSecondaryContainer`；`PreviewHiddenAnchorSlot`（L62-75）使用 `inverseSurface`/`inverseOnSurface`/`outlineVariant`/`surfaceContainerHighest`/`onSurfaceVariant`；图片占位与卡片容器（L128/L214/L266）及 Section 标题文案（L286/L294）均使用 `useVenireExpressiveTheme()`。
- **附带非色值字面量**：圆角 `6`/`8`/`18`/`24`（L60/L35/L212/L263）、字号 `9.5`/`10.5`/`11.5`/`14.5`、`minHeight: 144`（L127）、`padding: 14`（L265）可后续收敛至 M3E shape/type/spacing token。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用**：`Card`（`variant="filled"`，L206/L259）、`Button`（`variant="filled" | "tonal"`, `size="extraSmall"`，L186/L299）。
- **缺口与建议**：
  1. `Tree__CornerBadge_build`（L29）与 `Tree__PreviewHiddenAnchorSlot_build`（L51）为手写 `View + Text` 胶囊，建议评估复用 `nsh-m3` 的 `Badge`/`Chip` 或收敛为共享 `Pill` 原语。
  2. 标题/副标题/角标均直接使用裸 `nsh` `Text` 并手写 `fontSize`/`fontWeight`，未对接 M3E 排版 scale（`labelSmall`/`titleSmall`/`bodySmall`）。
  3. 两处 `Card` 均覆写了 `borderRadius`（`18`/`24`）与 `padding`（`0`/`14`），建议改为基于主题 shape role / card variant 驱动。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 行号 | 当前硬编码文案 | 建议 `nsh-i18n` key | 参数 |
| --- | --- | --- | --- |
| L80 | `"下载已隐藏"` | `discover.card.downloadHidden` | - |
| L80 | `"已隐藏"` | `discover.card.hidden` | - |
| L154 | `"留存"` | `discover.card.kept` | - |
| L189 | `"已收藏"` / `"收藏"` | `discover.card.bookmarked` / `discover.card.bookmark` | - |
| L190 | `"取消收藏"` / `"收藏作品"` | `discover.card.unbookmarkA11y` / `discover.card.bookmarkA11y` | - |
| L209 | `` `打开作品 ${props.artwork.title}` `` | `discover.card.openArtworkA11y` | `{ title }` |
| L302 | `"更多"` | `discover.section.more` | - |
| L303 | `` `查看全部 ${props.title}` `` | `discover.section.viewAllA11y` | `{ title }` |

## 4. 最小单测缺口

1. **`aspectRatio` 边界与回退**：验证 `width/height` 超出 `[0.65, 1.6]` 时正确 clamp，缺失或 `<= 0` 时回退 `0.85`，显式传入 `aspectRatio` 时优先使用。
2. **`infoStyle` 三分支**：`"overlay"` 渲染底部遮罩并传 `onDarkOverlay={true}`；`"minimal"` 渲染收藏 `Button` 且随 `bookmarked` 切换 `variant`/文案/无障碍标签；`"below"` 将元数据置于图片下方并传 `onDarkOverlay={false}`。
3. **角标与占位槽**：`isKept={true}` 显示 `"留存"` 角标且左侧 badge 区 `right` 改为 `48`（否则 `8`）；`PreviewHiddenAnchorSlot` 覆盖 `onDark` 切换、`showDownloadIcon` 默认文案及自定义 `label`。
4. **缺省与交互回调**：无 `thumbnailUrl` 时不渲染 `Image`；默认 `testID` 为 `ptilo-artwork-card-${id}`；点击卡片/收藏按钮触发 `onOpenDetail`/`onToggleBookmark`；`PtiloDiscoverSectionCard` 仅在传入 `onActionTap` 时渲染操作按钮并触发回调。
