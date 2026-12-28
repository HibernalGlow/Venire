# Handoff: `[V28-NSHM3-PIVOT-R1-LIBRARY]` `PtiloLibraryPage` 向 `nsh-m3 0.3.3` 转向盘点与最小适配方案

- **From**: `group-page-library`
- **To**: `coordinator`
- **Status**: `BLOCKED_ON_CRATE_LOCK`（已完成 `nsh-m3 0.3.3` 真实 API 核对与组件映射；因 `nsh-m3` 尚未接入 `nsh/workbench/nsh.json` 且不在本地 Cargo 缓存中，本轮仅做盘点与交接，未改共享配置或业务源码）
- **Date**: 2026-12-27

## 1. 状态与边界核验
- **已立即停止新增/扩写手搓通用 M3 基础组件**（不再扩展 `Glyph` / `LibrarySectionConnectedGroup` / 手搓 `Chip` / `Button` / `TextField` / `NavigationRail` 等）。
- **已完整保留现有实现与全部未提交验证证据**：`nsh/workbench/pages/PtiloLibraryPage.tsx` 及 `nsh/migration/screenshots/group_page_library/` 下 r1~r4 截图与四联图（r4 实测 Desktop `MAE=51.38, Match(<=12)=26.6%` / Mobile `MAE=46.82, Match(<=12)=33.7%`）。
- **禁改边界核验**：未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。

## 2. `nsh-m3 0.3.3` 接入与兼容性实测
- **`docs.rs/crate/nsh-m3/latest`** 已确认最新版本 **`0.3.3`**（`2026-12-28`），依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`（与本仓 `nsh 0.11.1 (9b9260c)` 匹配）。
- **标准接入方式**：`nsh add nsh-m3`（写入 `nsh.json` `"dependencies"` 与 `nsh.lock`），执行 `nsh check` 后自动生成 `.nsh/types/nsh-m3.d.ts`；TSX 直接 `import { ... } from "nsh-m3"`。
- **本机现状（阻塞点）**：
  - `nsh/workbench/nsh.json` 目前仅包含 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，**尚未声明 `nsh-m3`**。
  - `/Users/glow/.cargo/registry/src` 当前**未缓存 `nsh-m3`**（`NOT_IN_CARGO_CACHE`）。

## 3. `PtiloLibraryPage.tsx` 组件映射（`nsh-m3` 复用 vs 领域保留）

### A. 可直接由 `nsh-m3 0.3.3` 替换 / 包裹 / 复用的部分
| 现有 `PtiloLibraryPage.tsx` 实现 | 转向策略 | `nsh-m3 0.3.3` 导出原语 |
|-----------------------------------|----------|-------------------------|
| 根主题与硬编码色板（`#11140E` / `#1A1D16` / `resolveChromePalette`） | **包裹/复用** | `ThemeProvider`（支持 seed + scheme 动态色，接入 Venire `ptiloSage` / `energy` 双主题）+ `ThemeReveal` |
| `Glyph`（手写 `<Canvas>` + `drawVenireGlyph`） | **替换** | `Icon`（基于 `md-icons` / Material Symbols `outlined`/`rounded`/`sharp`，`currentColor` 着色） |
| `LibraryHeaderBadge` 表达性多边形底纹 | **替换/组合** | `Shape`（35 种 M3E `MaterialShape` 原生变形）+ `Icon` |
| `LibrarySectionConnectedGroup`（5 子分区连接按钮组） | **替换** | `ButtonGroup` + `ButtonGroupItem`（Connected 模式，原生 neighbor squeeze 与弹簧形变） |
| 桌面/移动顶部返回、刷新、清空、操作按钮 | **替换** | `IconButton` / `Button` / `AppBar` |
| `renderMirrorControlCard` 外框卡片 | **替换** | `Card` |
| 公开/私密切换胶囊（`lib-restrict-public/private`） | **替换** | `ButtonGroup` + `ButtonGroupItem`（或 `Tabs`/`Tab`） |
| 书库搜索框 / 策展搜索 / 历史搜索 / 标签输入框 | **替换** | `SearchBar` / `TextField` |
| 筛选与整理条（`仅看站点`、`筛选`、`排序`、`多选作品`、`整理收藏与标签`、`标签筛选条`、`历史时间筛选`、`策展分组`） | **替换** | `Chip`（Assist/Filter/Input/Suggestion） |
| 批量操作工具条（`renderBatchToolbar`） | **替换/组合** | `Toolbar` + `Button` / `IconButton` |
| 左侧独立导航栏（仅 standalone harness `renderLeftRail`） | **替换** | `NavigationRail` + `NavigationRailItem` + `NavigationRailSection` |
| 整理抽屉 / 移动至策展夹弹窗 / 反馈提示 | **替换** | `SideSheet` / `BottomSheet` / `Dialog` / `Menu` / `Snackbar` |
| 历史列表视图行、加载与空态指示 | **替换** | `List` / `ListItem` / `Divider` / `LoadingIndicator` / `Badge` |

### B. 需保留的领域特有逻辑（不交由 `nsh-m3`）
1. **5 大子分区业务状态与切换协议**：`bookmarks` / `curation` / `keep` / `history` / `cache` 的路由与状态清理（退出多选、清空临时 banner）。
2. **数据契约与共享配置兼容层**：`LibrarySharedStoreLike` / `LibraryArtworkItem` / `LibraryMirrorStats` 与 `freyaSharedStore.ts`、`ptiloBackend.ts` 的字段对齐（保持独立 harness 不强绑原生 FFI）。
3. **镜像索引与筛选排序管线**：`public`/`private` 过滤、`useLocalMirror` 状态文案、关键词（标题/画师/ID/标签）搜索、`recent/oldest/bookmarks/title` 排序、高频标签计数聚合。
4. **领域卡片 `LibraryArtworkCard`**：基于宽高比的瀑布流高度计算、作品封面图 + 多页 `P`/系列/`R-18`/`AI` 业务徽章、底部渐变遮罩 + 画师关系胶囊 + Keep/收藏双态交互与多选高亮边框（**注意**：`nsh-m3` **无内置 Masonry 瀑布流容器**）。
5. **业务子模块逻辑**：策展画单分组与新建、Keep 本地留存独立排序与移除、历史时间分桶（`all/today/yesterday/week/older`）与相对时间格式化、站点标签面板（收藏/黑名单/白名单及正则匹配规则）。

## 4. 精确缺失 / 待核对 API 与最小适配层方案
1. **无内置 Masonry 瀑布流网格组件**：`nsh-m3 0.3.3` Containment 导出为 `Card`/`List`/`ListItem`/`Dialog`/`BottomSheet`/`SideSheet`/`Carousel`/`CarouselItem`/`Divider`，不包含多列瀑布流布局。**最小适配方案**：保留极薄的 `chunkIntoColumns` 多列 flex 容器（`renderMasonryGrid`），内部卡片外框/徽章/图标消费 `nsh-m3` 的 `Card` / `Badge` / `Icon` / `IconButton`。
2. **无现成 `ptiloSage` / `energy` 双主题预设**：需由 `coordinator` 在统一入口将 Venire 双主题 tokens 映射为 `nsh-m3` `ThemeProvider` 的 `seed` / `scheme` 参数（或自定义覆写 tokens）。
3. **待锁文件后核对字段签名**：`docs.rs` 首页未展开各组件精确 TSX props（如 `ButtonGroup` 的 Connected 变体 prop 名、`Chip` 选中态/icon prop、`Icon` 字符串名映射表）。待 `coordinator` 统一执行 `nsh add nsh-m3` 生成 `.nsh/types/nsh-m3.d.ts` 后，本组即可在 `PtiloLibraryPage.tsx` 中一次性完成替换与 r5 复测。
