# V29-R147-HEL-UI-CHR-TOP｜PtiloTopBar.tsx 只读审计

- 范围：`nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（只读审计；未改源码、未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）
- 基准：`nsh-m3@0.3.3` + `AGENTS.md` 约束（测试/构建/提交由宿主机 AGY 兜底）

## 1. 硬编码色值与主题 token 建议
- **色值**：文件内**无** `#hex` / `rgb(...)` 硬编码色值。颜色全部走 `resolveChromePalette(isDark(), mode())`（`surface`、`onSurface`、`onSurfaceVariant`、`onSecondaryContainer`）及 `Badge` 语义色（`secondaryContainer` / `onSecondaryContainer`）。
- **改进建议**：
  - `resolveChromePalette(...)` 在 `PtiloConnectedActionGroup`、`PtiloInlineSearchPillView`、`PtiloTopBar` 三处以闭包重复调用；建议后续统一收敛至 `nsh-m3` 原生 Theme token 或单次派生 palette，减少双轨维护。
  - **非色值硬编码尺寸**（后续可 token 化）：`height=36/32`、`tabHeight=38/34`、Badge `size=34/28`、`h-[32px]`、`px-[20px]`/`paddingHorizontal: 14/20`、`text-[22px]`/`text-[17px]`、`spacing=2`、`gap: 2/6/8/10`、`minWidth: 120, maxWidth: 260`、`horizonHeight ?? 2.5`。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度
- **控件复用度（高）**：直接复用 `Badge`、`Button`、`ButtonGroup`、`Chip`、`Divider`、`Icon`、`IconButton`、`Menu`、`MenuItem` 及 `nsh-m3/icons/rounded`（其中 `TUNE as EDIT`、`LAYERS as LIST` 存在图标别名复用）。
- **圆角 / 形态**：`partitionActionRuns` 将连续 `shaped === true`（len >= 2）包入 `ButtonGroup variant="connected" size={height} spacing={2}`，其余与单项渲染为 `shape="round"` 的 `Button`/`IconButton`；`selected` 态未做 M3E shape morphing（仅切换 `tonal` / `outlined`）。
- **动效缺口**：
  - 已接入 `useVenireMotion()`、`configureVenireLayoutSpring(resolveTopBarNavMotionRole(target), effectiveTier(), isReduced())` 与 `reducedMotion` 降级。
  - `triggerNavMotion("layout")` 已定义在联合类型 `"tab" | "workspace" | "overflow" | "layout"` 中，但文件内无调用点（`mergeRows` / `isMobile` / `showSearchBox` 切换未触发弹簧）。
  - 溢出菜单 `Menu` 的 `onOpenChange` 与 Escape 路径直接调用 `props.onToggleOverflow?.()`，绕过了 `handleToggleOverflow`（漏调 `triggerNavMotion("overflow")`）。
  - `ChromeGlyphSlot` 接收了 `filled?: () => boolean` prop，但未透传至 `<Icon>`，选中态未切换填充图标。

## 3. 硬编码文案与 `nsh-i18n` key 建议
| 当前硬编码（位置） | 建议 `nsh-i18n` key |
| --- | --- |
| `` `更多操作 (${overflowEntries.length})，${overflowOpen() ? "已展开" : "已收起"}` ``（溢出按钮 `accessibilityLabel`） | `ptilo.topBar.moreActions.a11y` + `ptilo.topBar.state.expanded` / `collapsed` |
| `"搜索"`（单行/双行两处 `props.searchHint ?? "搜索"`） | `ptilo.topBar.searchHint` |
| `"气泡"`（单行/双行两处 `props.bubbleBadgeText?.() ?? "气泡"`） | `ptilo.topBar.bubble.defaultLabel` |
| `` `工作区气泡 ${props.text()}` ``（`PtiloBubbleSlotPill` `accessibilityLabel`） | `ptilo.topBar.bubble.a11y` |
| `` `${props.title()} 顶栏` ``（根 `View` `accessibilityLabel`） | `ptilo.topBar.a11y` |

## 4. 最小单测缺口
1. **`resolveConfiguredActions` 分流规则**：无 `rules` 默认行为；`visible`/`overflow`/`hidden` 过滤；未配置新 action 追加且 `shaped` 默认为 `false`；`bubble`/`isSlotPlaceholder` 受 `bubblePlacement === "inTopBar"` 控制。
2. **`partitionActionRuns` 连接组切分**：连续 `shaped: true`（>=2）输出 `connected: true`；单个 `shaped: true` 与 `shaped: false` 输出 `connected: false`；交替序列边界无合并泄漏。
3. **布局与主题模式矩阵**：`mergeRows` true/false + `layout="mobile"`（验证 `showLabels={!isMobile()}`、尺寸档位切换）以及 `themeMode="energy"` 渲染 `VenireEnergyHeaderHorizon` vs 非 Energy 渲染 `Divider`。
4. **溢出菜单与动效契约**：`Menu` `onOpenChange`、`Escape` 键、`MenuItem.onSelect` 均正确联动 `onToggleOverflow` + `onOverflowDismiss`；验证 `tab`/`workspace`/`overflow` 动效触发及 `reducedMotion` 降级。
5. **i18n 与 a11y 兜底**：未传 `searchHint` / `bubbleBadgeText` 时的默认值及动态 `accessibilityLabel`（溢出数量、展开/收起态、顶栏标题）。
