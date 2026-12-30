# V29-R155-HEL-DISC-PAGER 只读审计

- **审计目标**：`nsh/packages/venire-ui/src/components/discover/ptilo_horizontal_feed_pager.tsx`（L1–L296，全文已读）
- **模式**：只读审计，未修改源码、`vendor/`、共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）或 `done_queue.jsonl`。

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：**0 处**（无 hex / rgb / rgba 字面量）。
- **已接入动态色 Token**：通过 `useVenireExpressiveTheme().colors` 使用 `surface`（L55, L162）、`primary` / `outlineVariant`（L96）、`onSurfaceVariant`（L103, L181, L273）、`onSurface`（L288）；`Card` 使用 `containerColor="surfaceContainerLow"`（L177, L284）；`Badge` 使用 `secondaryContainer` / `onSecondaryContainer`（L269–270）。
- **后续 Token 收敛建议**：圆点圆角 `borderRadius: 99`（L95）、间距（`columnGap: 6/8`、`rowGap: 6/8/10`、`padding: 12/20`）与字号（`11 / 12 / 12.5 / 13`）属硬编码排版/圆角常量，建议后续统一对齐 `nsh-m3` shape / typography / spacing scale。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用组件**：`Badge`、`Button`、`Card`、`Chip`（L3）。
  - `Card`：`variant="outlined" shape="large" containerColor="surfaceContainerLow"`（空态 L174–183，masonry 默认项 L281–291）。
  - `Button`：`outlined` / `text` / `tonal` + `size="extraSmall"`（L200–229）。
  - `Chip`：`variant="filter"` 滚轮切页开关（L238–248）。
  - `Badge`：`inline` 页码徽标（L265–271）。
- **复用缺口与建议**：
  - `Tree__PageDotStrip_build`（L63–108）使用 `View`（`role="button"`）手写圆点，建议评估抽取共享分页指示器原语并补齐焦点/键盘语义与过渡动画。
  - 控制栏（L187–249）为手写 `View` + `flexWrap: "wrap"`，宿主侧可核对 `nsh-m3 0.3.3` 是否已有标准按钮组/工具栏容器可复用。
  - `localPage` / `localWheel`（L143–144）采用 `nsh` `signal` 支持受控与非受控混用；受控转非受控切换时未同步 `props` 初始值，需注意潜在陈旧状态。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

全文共 **0 处**接入 `nsh-i18n`，以下中文可见文案与 `accessibilityLabel` 均硬编码：

| 位置 | 当前硬编码文案 / 无障碍标签 | 建议 `nsh-i18n` key |
| --- | --- | --- |
| L54 | `分页作用域：第 {c} / {t} 页` | `discover.pager.scopeA11y` |
| L77 | `页码指示器：第 {c} 页，共 {t} 页` | `discover.pager.dotStripA11y` |
| L90 | `跳转到第 {p} 页` | `discover.pager.jumpToPageA11y` |
| L123 | `第 {p} 页内容` | `discover.pager.pageContentA11y` |
| L161 | `横向分页容器：第 {c} / {t} 页` | `discover.pager.containerA11y` |
| L178 / L182 | `当前分页暂无内容` / `暂无分页内容` | `discover.pager.emptyA11y` / `discover.pager.emptyTitle` |
| L204–205 | `上一页` / `上一页（已到首页）` / `切换到上一页` | `discover.pager.prev` / `discover.pager.prevDisabledA11y` / `discover.pager.prevA11y` |
| L213–214 | `回到第 1 页` | `discover.pager.firstPage` |
| L225–226 | `下一页` / `下一页（已到末页）` / `切换到下一页` | `discover.pager.next` / `discover.pager.nextDisabledA11y` / `discover.pager.nextA11y` |
| L242–243 | `滚轮切页` / `关闭滚轮切页` / `开启滚轮切页` | `discover.pager.wheelPaging` / `discover.pager.wheelDisableA11y` / `discover.pager.wheelEnableA11y` |
| L267–268 | `第 {c} / {t} 页` / `当前第 {c} 页，共 {t} 页` | `discover.pager.pageBadge` / `discover.pager.pageBadgeA11y` |
| L274 | `本页 {n} 项 · 共 {total} 项` | `discover.pager.masonryCount` |
| L285 | `第 {i} 项` | `discover.pager.itemA11y` |

## 4. 最小单测缺口

1. **页码夹紧边界**：`pageCount`/`totalPages <= 0` 及 `currentPage` 越界时稳定夹紧至 `[0, total-1]`。
2. **空态渲染**：`pages=[]` 时显示 `Card` 空态文案，不发生越界。
3. **按钮禁用与回调**：首页禁用 `prev`/`first`，末页禁用 `next`；点击 `first` 同时触发 `onPageChange(0)` 与 `onFirstPage`。
4. **`onEndReached` 触发门控**：仅在切到末页且 `hasMore=true` 时触发。
5. **圆点截断与跳转**：`pageCount > maxVisibleDots`（默认 9）时截断并渲染 `{current+1}/{count}`；点击 `ptilo_page_dot_{idx}` 触发 `onSelectPage(idx)`。
6. **滚轮开关**：非受控切换更新 `selected`/a11y 并回调 `onToggleWheelPaging`；受控模式下以 `props.wheelPagingEnabled` 为准。
7. **Masonry 切片**：`pageSize <= 0` 兜底为 `1`、跨页索引偏移（`current * pageSize + idx`）、自定义 `renderItem` 与默认 `Card` 回退。

## 5. 约束与交接

- 测试、构建与 git 提交由宿主机 AGY 兜底执行。
- 审计未修改任何源码文件，符合 `AGENTS.md`（`App.tsx <= 600` 行及热点文件隔离要求）。
