# NSH-38 Discover R10 — 发现页视觉对照与四联图基线（group-feed-masonry-parity）

- 时间：2026-12-28 13:52
- 关联任务：`backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（维持 `PARTIAL`）
- 角色：发现页视觉对照（只读业务源码，不改代码）

## 1. 产出与量化指标

对比工具：`nsh/migration/tools/compare_parity.py`（命令退出码：`0`）

| 视角 | Flutter 真源 | NSH 现有截图 | 输出四联图 | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 桌面 | `flutter_latest/ptilo/desktop/tab-discover.png` (`1920×1209`) | `group_page_discover/nsh/discover_desktop.png` (`3420×1956`) | `nsh/migration/screenshots/group_nsh38_discover_parity/compare/nsh38_discover_desktop_4panel.png` (`7740×1265`) | `73.84` | `19.3%` | `PARTIAL` |
| 移动 | `flutter_latest/ptilo/mobile/tab-discover.png` (`585×1209`) | `group_page_discover/nsh/discover_mobile.png` (`1170×1956`) | `nsh/migration/screenshots/group_nsh38_discover_parity/compare/nsh38_discover_mobile_4panel.png` (`2400×1265`) | `83.02` | `15.6%` | `PARTIAL` |

## 2. 视觉差异清单（Flutter 真源 vs NSH `PtiloDiscoverPage.tsx` / 现有截图）

### 2.1 桌面端（`MAE=73.84, Match(<=12)=19.3%`）

1. **宿主外壳缺失（主要水平偏移源）**：Flutter 左侧含 `NavigationRail`（`p` 标志 + 5 个导航图标 + 底部头像/筛选/面板），独立页面截图 `discover_desktop.png` 无此列，导致整页内容左移。
2. **占位封面 vs 真实插画（主要像素 MAE 源）**：NSH 截图使用复用矢量/插画占位图（橙蓝富士山/灯塔调色），Flutter 使用多样化 Pixiv 实图。
3. **纵向高度分配差异（首屏可见行数）**：Flutter `1920×1209` 首屏由 Row 1（`当前最热` + `热度标签`/`最新投稿`）与 Row 2（`本月收藏` + `Pixivision 特辑`）占满，`Shaft 精选榜单` 位于首屏折叠线以下；NSH 截图纵向压缩了 Row 1/Row 2，导致 Row 3（`Shaft 精选榜单`）完整露在首屏底部。
4. **模块级细节**：
   - 顶栏右侧胶囊操作区对齐接近，NSH 图标按钮间距略宽。
   - `热度标签`：Flutter 首屏可见约 4.5 张卡片（卡片略高），NSH 水平展示 5 张完整卡片，三图拼贴结构一致。
   - `最新投稿`：深青底色条 + 左侧 `30 / 最新投稿 →` 结构高度一致；Flutter 可见 3 张竖卡，NSH 展示 4 张。
   - `本月收藏`：橄榄绿容器 + `#1` 主卡 + 右侧 2 张叠加卡及心形数字角标（`11276` / `10688` / `8709`）高度一致，NSH 主卡高度略矮。
   - `Pixivision 特辑`：NSH 完整渲染 `PIXIVISION 特辑` 主卡与 2 张 `插画` 副卡，未出现 Flutter 最右侧第 3 张卡片的窄换行异常。

### 2.2 移动端（`MAE=83.02, Match(<=12)=15.6%`）

1. **【P0】响应式断点未切换为单列堆叠**：`discover_mobile.png`（`1170×1956`）实际仍渲染了**双列桌面 Bento 布局**（`当前最热` 与 `热度标签`/`最新投稿` 左右并排、`本月收藏` 与 `Pixivision 特辑` 左右并排），而 Flutter `585×1209` 为单列垂直堆叠。这是移动端 MAE（`83.02`）高于桌面端（`73.84`）的首要原因。
2. **顶栏两行结构与下载角标缺失**：Flutter 移动端第 1 行为「徽标+发现 / 头像+`99+` 下载角标+设置」，第 2 行为右对齐操作胶囊；NSH 截图为单行顶栏且无 `99+` 下载角标。
3. **底部悬浮导航缺失**：Flutter 底部含绿色悬浮胶囊导航（推荐 / 发现 / 动态 / 我的），独立页面截图不包含宿主导航栏。
4. **卡片宽度挤压**：受双列布局影响，移动端 `热度标签` / `最新投稿` / `本月收藏` 卡片标题截断比 Flutter 更激进（如 `メリークリ...`、`ポケモンと人...`、`マナミからの...`）。

## 3. 下一轮修复建议（仅记录，本轮未改源码）

1. **P0（移动端）**：核查 `PtiloDiscoverPage.tsx` 与 `group_page_discover/Mobile.tsx` 的宽度断点判定，确保 `585px` 逻辑宽度下强制切换为单列垂直 Bento 堆叠（而非双列）。
2. **P1（桌面端纵向比例）**：对齐 Row 1 / Row 2 的卡片最小高度/比例，避免桌面 `1920×1209` 首屏过度压缩而提前露出 `Shaft 精选榜单`。
3. **P1（移动端顶栏）**：补齐可选下载角标（`99+`）与移动端两行顶栏适配。
4. **P2（对比口径）**：在宿主带 `NavigationRail` / 底部导航的真实截图到位后，复跑 `compare_parity.py` 剥离外壳偏移与占位封面影响。

## 4. 变更与边界确认

- **新增文件**：
  - `nsh/migration/screenshots/group_nsh38_discover_parity/compare/nsh38_discover_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_discover_parity/compare/nsh38_discover_mobile_4panel.png`
  - `nsh/migration/handoffs/20261228-1352_group-feed-masonry-parity-to-coordinator_nsh38-discover-r10.md`
- **命令与退出码**：
  - `mkdir -p .../group_nsh38_discover_parity/compare && python3 compare_parity.py ... (desktop) && python3 compare_parity.py ... (mobile)` → `exit 0`
- **边界**：未修改任何业务源码，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
