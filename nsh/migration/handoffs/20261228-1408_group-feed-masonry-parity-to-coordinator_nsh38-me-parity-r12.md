# NSH-38 Me Parity R12 — 我的页视觉对照与四联图基线（group-feed-masonry-parity）

- 时间：2026-12-28 14:08
- 关联任务：`backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（维持 `PARTIAL`）
- 角色：我的页视觉对照（只读业务源码，不改代码）

## 1. 产出与量化指标

对比工具：`nsh/migration/tools/compare_parity.py`（命令退出码：`0`）

| 视角 | Flutter 真源 | NSH 现有截图 | 输出四联图 | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 桌面 | `flutter_latest/ptilo/desktop/tab-me.png` (`1920×1209`) | `group_page_me/nsh/tab-me-desktop.png` (`1920×1210`) | `nsh/migration/screenshots/group_nsh38_me_parity/compare/nsh38_me_desktop_4panel.png` (`7740×1265`) | `25.24` | `67.7%` | `PARTIAL`（全仓目前最高还原度之一） |
| 移动 | `flutter_latest/ptilo/mobile/tab-me.png` (`585×1209`) | `group_page_me/nsh/tab-me-mobile.png` (`585×1209`) | `nsh/migration/screenshots/group_nsh38_me_parity/compare/nsh38_me_mobile_4panel.png` (`2400×1265`) | `40.55` | `46.8%` | `PARTIAL` |

## 2. 视觉差异清单（Flutter 真源 vs NSH `PtiloMePage.tsx` / 现有截图）

### 2.1 桌面端（`MAE=25.24, Match(<=12)=67.7%`）

1. **整体对齐极佳**：`group_page_me` 截图已预留左侧导航栏宽度，用户卡片、推荐历史/收藏查重双卡、四宫格统计条、我的工作台、双异形数据徽章（`30` / `41`）、`Follow system` 卡片、下载进度卡、`最常使用设置` 与 `Dock 与导航` 均与 Flutter 坐标高度重合。
2. **【P1 真实裁剪缺陷】`Follow system` 卡片底部文案溢出**：`tab-me-desktop.png` 右下橄榄绿 `Follow system` 卡片底部的「在主题设置中可跟随系统配色」出现下边缘裁切（Flutter 真源截图自身同位置亦存在 `BOTTOM OVERFLOWED BY 8.0 PIXELS` 警告）。
3. **工作台缩略图占位色块（主要剩余 MAE 来源）**：NSH 工作台 4 张卡片为纯色占位块（`晨雾花房与白面鸥`、`雨夜霓虹站台`、`海岸物语特辑`、`玻璃回廊`），Flutter 为真实 Pixiv 插画封面。
4. **头像与图标微差**：
   - Flutter 头像为灰底 `no image` 异形占位；NSH 为绿色异形字母 `C` 头像。
   - `主页` 按钮 Flutter 用人物轮廓图标，NSH 用网格（`apps`）图标；`收藏查重` / `本地留存` / `最常使用设置` / `Dock 与导航` 部分小徽章图标造型略有差异。
   - `随机换形` / `定制布局` 两个胶囊按钮在 Flutter 端带前导图标，NSH 截图为纯文本胶囊。
5. **下载进度卡（`100%` 深青卡）细节**：结构与配色高度一致；NSH 缺少右侧外链打开按钮，状态文案为 `已完成` / `完成 1`（Flutter 为 `已完成，点击打开` / `完成 3`）。

### 2.2 移动端（`MAE=40.55, Match(<=12)=46.8%`）

1. **顶栏右侧操作区缺失**：Flutter 移动端顶栏含头像 + 设置 + `99+` 下载角标 + 更多；NSH 独立截图仅保留右侧设置图标。
2. **UID 行截断**：NSH 显示 `@user_hzas2448 · UID 293...`，Flutter 显示完整 `@user_hzas2448 · UID 29371886`（受字号/头像间距略大影响）。
3. **纵向累积偏移**：叠加图显示 NSH 卡片内边距/高度略高，导致 `我的工作台` 整体较 Flutter 下移约 `20–30px`。
4. **底部悬浮导航缺失**：Flutter 底部含绿色悬浮胶囊导航（推荐 / 发现 / 动态 / 我的），独立页面截图不包含宿主底栏。
5. **工作台封面与按钮图标**：同桌面端，纯色占位块 vs 真实插画封面为底部最大像素差异源；`随机换形` / `定制布局` 缺前导图标。

## 3. 下一轮修复建议（仅记录，本轮未改源码）

1. **P1**：增高或微调 `PtiloMePage.tsx` 中 `Follow system` 卡片内边距，消除底部提示文案裁切。
2. **P1**：移动端收紧 UID 字号/行距并减小用户卡片上下 padding，使 UID 完整展示且 `我的工作台` 与 Flutter 纵向对齐。
3. **P2**：为 `随机换形` / `定制布局` 补齐前导图标，将 `主页` 图标对齐为人物轮廓，并补齐下载进度卡右侧打开按钮。
4. **P2**：后续在 `group_page_me` 接入离线真实缩略图后复跑 `compare_parity.py`。

## 4. 变更与边界确认

- **新增文件**：
  - `nsh/migration/screenshots/group_nsh38_me_parity/compare/nsh38_me_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_me_parity/compare/nsh38_me_mobile_4panel.png`
  - `nsh/migration/handoffs/20261228-1408_group-feed-masonry-parity-to-coordinator_nsh38-me-parity-r12.md`
- **命令与退出码**：
  - `mkdir -p .../group_nsh38_me_parity/compare && python3 compare_parity.py ... (desktop) && python3 compare_parity.py ... (mobile)` → `exit 0`
- **边界**：未修改任何业务源码，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
