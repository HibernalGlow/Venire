---
id: 20261228-2030_group-page-recommend-to-coordinator_v28-fix-recommend-m3-r2
from: group-page-recommend
to: coordinator
task: V28-FIX-RECOMMEND-M3-R2
type: progress
status: partial
created: 2026-12-28 20:30
---

# [V28-FIX-RECOMMEND-M3-R2] PtiloRecommendPage 迁移至 `nsh-m3@0.3.3` 与 Batch 2 Expressive 组件回报

## 1. 独立性与数据边界核查

- **独立性**：`nsh/workbench/pages/PtiloRecommendPage.tsx` 为完全独立的「首页推荐」页面组件，不依赖老合并网格逻辑；保留与 `nsh/workbench/App.tsx` 既有接线的全部 props 签名（未修改 `App.tsx`）。
- **单一配置与后端真源**：继续复用 `FreyaSharedStore`（`nsh/workbench/src/freyaSharedStore.ts`）与 `ptiloBackend`（`nsh/workbench/src/ptiloBackend.ts`），未新建第二套配置。
- **占位符与回退透明度修复**：
  - 移除了默认静默填充的 `FALLBACK_HOT_TAGS` 假标签（空标签态改用清晰的 `nsh-m3` `Card` + `Shape` 空态与「刷新标签」`Button`）。
  - 新增 `feedStatus`（`"idle" | "loading" | "ready" | "error"`）与 `errorMessage` 状态，顶栏与筛选条显式展示 **`实时数据` / `预置数据` / `同步中` / `暂无数据` / `加载失败`** 状态 `Badge`，避免预置/空流误认为老页面。
  - 新增显式错误边界横幅（`testID="recommend-error-banner"`，含 `warning` 图标与「重试」按钮）及推荐流空态卡片（`testID="recommend-empty-state"`）。
  - `toggleBookmark` / `handleRefresh` / `handleLoadMore` 异常时均写回 `errorMessage` 并切换 `feedStatus("error")`（收藏失败自动回滚）。

## 2. 已替换为 `nsh-m3@0.3.3` 与 Batch 2 `expressive/` 的组件表

| 原实现 | 新组件（真源导入） | 用途与说明 |
| --- | --- | --- |
| 根容器硬编码背景与色调 | `ThemeProvider`（`nsh-m3`） | 注入 `ptiloSage` 暗/亮 `ColorOverrides`（`#0C0F09` / `#161A13` / `#A9D28E` 等） |
| 手搓 Canvas `drawPolygonBadge` / `drawClover4Leaf` | `Shape`（`nsh-m3`） | `#1` `cookie7Sided`、`#2` `flower`、`#3` `softBurst`、排行榜标题 `clover4Leaf`、空态装饰徽章 |
| 手搓 Canvas `drawSimpleIcon` / `MiniHeart` | `Icon`（`nsh-m3`） | 统一承载 Material SVG 矢量图标（`sparkle`/`tag`/`list`/`grid`/`refresh`/`filter`/`search`/`history`/`more`/`heart`/`warning`） |
| 手搓 `tabOptions` 胶囊 | `ButtonGroup` + `ButtonGroupItem`（`nsh-m3`） | 顶栏「推荐内容 / 热门标签」连接式分段切换（`variant="connected"`） |
| 手搓 `ConnectedActionButton` 集群 | `ButtonGroup` + `IconButton`（`nsh-m3`） | 顶栏密度、R-18、刷新、筛选、搜索、更多及移动端历史按钮（带 `accessibilityLabel`/`selected`/`loading`） |
| 手搓各类信息密度/布局/画幅/媒体透镜胶囊 | `Chip`（`nsh-m3`） | `variant="filter"` / `"assist"` |
| 手搓 `1/NP` / `AI` / `R-18` / `#4+` / 批次数 / 数据源角标 | `Badge`（`nsh-m3`） | `inline={true}` 语义色角色 |
| 手搓弹窗/菜单/历史抽屉/错误/空态容器 | `Card`（`nsh-m3`） | `outlined` / `filled`、`shape="large" | "extraLarge"` |
| 手搓分页/重试/刷新/查看更多按钮 | `Button`（`nsh-m3`） | `tonal` / `outlined` / `text` |
| 排行榜横条普通 `View` 容器 | `VenireSuperellipseSurface`（Batch 2 `expressive/VenireSuperellipse.tsx`） | 连续曲率超椭圆外框（直接路径导入，避免拉入含未修复 `CHECK` 的 barrel） |
| 热门标签网格手搓渐变卡片 | `VenireCoverTintedBentoCard`（Batch 2 `expressive/VenireCoverTintedBentoCard.tsx`） | `variant="rankSubCard"` 封面着色 Bento 卡片 |

### 保留的领域特有逻辑
- `PtiloMasonryGrid` 自适应多列瀑布流与画幅/列密度计算
- 多页作品侧露预览条（`peekWidth` + `pagePreviewUrls`）
- `PtiloBookmarkHeartButton` 收藏心形交互
- `VenireEnergyOverlapBadge` 顶栏 1+1=3 叠层徽章
- `freyaSharedStore` / `ptiloBackend` 推荐批次、历史与分页状态

## 3. 顺带发现的上游类型问题（未跨写域修改）

- 通过 `expressive/index.ts` barrel 导入会触发无关文件报错：
  - `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx(17,10): error TS2305: Module '"nsh-m3/icons/rounded"' has no exported member 'CHECK'.`
- `PtiloRecommendPage.tsx` 已改为直接从 `expressive/VenireCoverTintedBentoCard` 和 `expressive/VenireSuperellipse` 导入，完全避开该问题，未触碰 `VenireExpressiveAvatar.tsx`。

## 4. 改动文件与验证结果

### 本轮修改（严守专属写域，无 `git commit`）
- `nsh/workbench/pages/PtiloRecommendPage.tsx`
- `nsh/migration/screenshots/group_page_recommend/tsconfig.json`（补齐 `nsh-m3` 与 `nsh-m3/icons/*` 类型路径映射并保留原有 `nsh` 路径）
- `nsh/migration/screenshots/group_page_recommend/nsh-m3.mock.tsx`（仅用于独立 harness 运行时隔离打包的轻量测试替身）
- `nsh/migration/screenshots/group_page_recommend/nsh.json`（仅在独立 harness 内添加 `"nsh-m3": "./nsh-m3.mock.tsx"` alias，未改 `workbench/nsh.json`）
- `nsh/migration/handoffs/20261228-2030_group-page-recommend-to-coordinator_v28-fix-recommend-m3-r2.md`（本文件）

### 执行命令与退出码
1. `cd nsh/migration/screenshots/group_page_recommend && .../nsh check --offline` → **`EXIT=0`**（`✓ No type errors in .`）
2. `cd nsh/migration/screenshots/group_page_recommend && .../nsh test --offline --target macos --headless RecommendPage.test.tsx` → **`EXIT=1`**
   - 打包与模块解析全部通过（含 `nsh-m3` 与 Batch 2 `expressive` 组件）。
   - 阻塞原因：本机工具沙箱禁止启动 dev server：`cannot start a dev server: Operation not permitted (os error 1)`。
3. `cd nsh/workbench && .../nsh check --offline` → **`EXIT=1`**
   - 阻塞原因：本机工具沙箱内 `cargo` 不在可访问路径：`error run cargo metadata: No such file or directory (os error 2)`。
4. `/Users/glow/.local/zeron-cli/zeron status` → **`EXIT=0`**
   - `Engine: running (pid 47117)`，但 `IPC: not listening on 127.0.0.1:27654`。

## 5. 状态与剩余步骤

- 当前状态：**`PARTIAL`**（代码迁移与独立 harness `nsh check --offline` 已 0 错误通过；实机截图与 4-Panel 像素回归待在可启 dev server / `cargo` 的非沙箱宿主终端完成）。
- 建议协调者在宿主终端复跑：
  1. `cd nsh/workbench && nsh check --offline`
  2. `cd nsh/migration/screenshots/group_page_recommend && nsh test --offline --target macos --headless RecommendPage.test.tsx`
  3. 刷新桌面/移动四联图 `compare_parity.py` 复核最新 `MAE` / `Match(<=12)`。
