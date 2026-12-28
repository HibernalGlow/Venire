# NSH-38 Library Parity R13 — 书库页视觉对照与四联图基线（group-feed-masonry-parity）

- 时间：2026-12-28 14:14
- 关联任务：`backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（维持 `PARTIAL`）
- 角色：书库页视觉对照（只读业务源码，不改代码）

## 1. 产出与量化指标

对比工具：`nsh/migration/tools/compare_parity.py`（命令退出码：`0`）

| 视角 | Flutter 真源 | NSH 现有截图 | 输出四联图 | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 桌面 | `flutter_latest/ptilo/desktop/tab-library.png` (`1920×1209`) | `group_page_library/nsh/library_desktop_r4.png` (`1920×1210`) | `nsh/migration/screenshots/group_nsh38_library_parity/compare/nsh38_library_desktop_4panel.png` (`7740×1265`) | `51.38` | `26.6%` | `PARTIAL` |
| 移动 | `flutter_latest/ptilo/mobile/tab-library.png` (`585×1209`) | `group_page_library/nsh/library_mobile_r4.png` (`585×1209`) | `nsh/migration/screenshots/group_nsh38_library_parity/compare/nsh38_library_mobile_4panel.png` (`2400×1265`) | `46.82` | `33.7%` | `PARTIAL` |

## 2. 视觉差异清单（Flutter 真源 vs NSH `PtiloLibraryPage.tsx` / `r4` 截图）

### 2.1 桌面端（`MAE=51.38, Match(<=12)=26.6%`）

1. **结构坐标高度对齐**：左侧 `NavigationRail`、顶栏标题与五分区切换器、同步状态条（`公开收藏 / 私密收藏 / 在线列表`）、搜索栏与 `最近收藏 / 全部`、筛选行（`仅看 Pixiv / 筛选 / 排序 / 多选作品 / 整理收藏与标签`）及 5 列瀑布流主网格均与 Flutter 基本 1:1 对齐。
2. **占位封面 vs 真实插画（主要 MAE 来源）**：NSH `library_desktop_r4.png` 使用复用矢量/插画占位图（橙蓝富士山/灯塔），Flutter 为真实 Pixiv 插画/漫画。
3. **顶栏右侧 5 分区图标条差异**：NSH 第 1 项（书签）为高亮实心圆形选中态；Flutter 5 枚图标均维持低对比暗色胶囊内嵌态。
4. **卡片角标与标签行**：
   - NSH 第 1/4 张卡右上角显示绿色六边形圆点徽章；Flutter 为心形/脑图等语义小徽章或无徽章。
   - NSH 每张卡片均展示双行标签（`#ギルティギア` / `#制服` 等），Flutter 仅部分卡片展示标签，导致底部文字区略高、第 2 行卡片顶边微下移约 `10–15px`。
5. **左侧导航头像与图标微差**：Flutter 左下为动漫头像，NSH 为绿色 `P` 字母头像；个别导航图标字形略有差异。

### 2.2 移动端（`MAE=46.82, Match(<=12)=33.7%`）

1. **【P1 真实重叠缺陷】双列卡片底栏收藏数与心形按钮重叠**：
   - 左卡（`あっ、ギルティギア！と BL...`）：`❤ 1.9k` 被右侧青色实心心形图标直接遮挡，仅露出 `1.`。
   - 右卡（`夕暮れの図書室`）：`❤ 28k` 与右侧青色心形图标左边缘紧贴/轻度重叠。
   - 原因：双列移动端卡片宽度偏窄，底栏缺少 `maxWidth` 自适应隐藏收藏数或 `flex-shrink` / 右侧留白保护。
2. **搜索框占位符过度截断**：NSH 截断为 `搜索标`（Flutter 为 `搜索标题、画...`），因右侧 `最近收藏` / `全部` 按钮占宽略大。
3. **顶栏右侧图标数量**：Flutter 含头像 + 设置 + 多窗口图标（3 项）；NSH 仅 `P` 头像 + 设置（缺第 3 项）。
4. **5 分区切换条与纵向微偏移**：同桌面端第 1 项高亮实心圆态差异；前两行内边距略高，导致 2 列网格整体下移约 `10–18px`。

## 3. 下一轮修复建议（仅记录，本轮未改源码）

1. **P1**：在 `PtiloLibraryPage.tsx` 卡片底栏补齐窄宽保护（对 `compact` 双列卡片限制画师名 `flex` 收缩并给心形按钮保留固定右间距，或窄于阈值时隐藏收藏数），彻底消除 `❤ 1.9k` / `❤ 28k` 重叠。
2. **P1**：移动端收紧 `最近收藏` / `全部` 按钮水平内边距，恢复搜索占位符可读性。
3. **P2**：对齐顶栏 5 分区图标条的选中态视觉与移动端顶栏第 3 枚辅助图标，后续接入真实离线缩略图复跑 `compare_parity.py`。

## 4. 变更与边界确认

- **新增文件**：
  - `nsh/migration/screenshots/group_nsh38_library_parity/compare/nsh38_library_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_library_parity/compare/nsh38_library_mobile_4panel.png`
  - `nsh/migration/handoffs/20261228-1414_group-feed-masonry-parity-to-coordinator_nsh38-lib-parity-r13.md`
- **命令与退出码**：
  - `mkdir -p .../group_nsh38_library_parity/compare && python3 compare_parity.py ... (desktop) && python3 compare_parity.py ... (mobile)` → `exit 0`
- **边界**：未修改任何业务源码，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
