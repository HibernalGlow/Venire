# NSH-38 Settings Parity R14 — 设置页视觉对照与四联图基线（group-feed-masonry-parity）

- 时间：2026-12-28 14:18
- 关联任务：`backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（维持 `PARTIAL`）
- 角色：设置页视觉对照（只读业务源码，不改代码）

## 1. 基线说明与量化指标

说明：`flutter_latest/ptilo/{desktop,mobile}/` 下不存在 `tab-settings.png`，本轮使用真实存在的对应设置页基线（`settings-appearance.png` 与移动端 `settings-index.png`）与 `group_page_settings/nsh/` 配对对比。

对比工具：`nsh/migration/tools/compare_parity.py`（命令退出码：`0`）

| 视角/子页 | Flutter 真源 | NSH 现有截图 | 输出四联图 | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 桌面外观设置 | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209`) | `group_page_settings/nsh/settings_appearance_desktop.png` (`1920×1210`) | `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_appearance_desktop_4panel.png` (`7740×1265`) | **`16.30`** | **`62.0%`** | `PARTIAL`（全仓目前最低 MAE） |
| 移动外观设置 | `flutter_latest/ptilo/mobile/settings-appearance.png` | `group_page_settings/nsh/settings_appearance_mobile.png` | `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_appearance_mobile_4panel.png` | `32.87` | `36.5%` | `PARTIAL` |
| 移动设置首页 | `flutter_latest/ptilo/mobile/settings-index.png` (`585×1209`) | `group_page_settings/nsh/settings_index_mobile.png` (`585×1209`) | `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_index_mobile_4panel.png` (`2400×1265`) | `37.44` | `33.5%` | `PARTIAL` |

## 2. 视觉差异清单（Flutter 真源 vs NSH `PtiloSettingsPage.tsx` / 现有截图）

### 2.1 桌面外观设置（`MAE=16.30, Match(<=12)=62.0%`）

1. **左侧外壳双栏差异**：Flutter 左侧为「应用主 `NavigationRail` + 设置子分类栏」双栏；NSH 独立截图仅含设置子分类单栏，产生轻微整体左移。
2. **实时预览舞台细节与引线曲线**：Flutter 预览区包含虚线高亮框、macOS 红黄绿交通灯、`夏夜星轨与海风` 渐变背景及跨栏长贝塞尔引线；NSH 为简化实色橄榄绿预览卡与短连接弧线，主体框架位置已高度重合。
3. **右侧设置卡片控件密度**：Flutter 在 `详情布局与工具区`、`垃圾评论过滤` 卡内展示更多二级按钮/徽章（如 `详情组件设置`、`缩略图底栏`、`弹幕控制抽屉`）；NSH 当前仅渲染核心开关 Chip。
4. **顶栏右侧视图切换器**：Flutter 含 `定制布局` / `换形` / `引线·画布·列表`；NSH 仅渲染 `引线·画布·列表` 三个胶囊。

### 2.2 移动设置首页（`MAE=37.44, Match(<=12)=33.5%`）

1. **【P1 布局差异】Bento 瀑布流错落高度 vs 等高双列**：Flutter 移动端 `画框与卡片` 为跨高主卡（约 `1.6×` 于 `主题配色`），`阅读器与操作` 紧贴 `主题配色` 下方；NSH 当前使用等高 2 列行布局，导致下方卡片（`阅读器与操作`、`导航与气泡`、`外观与详情`、`快速回顾`、`卡片栈回顾`、`通知与脉搏中枢`、`手势命令`）的顺序和纵向坐标与 Flutter 偏移。
2. **顶栏返回与右侧按钮**：Flutter 顶栏含返回箭头、异形齿轮图标、头像、筛选与网格按钮；NSH 仅含方形齿轮图标 + `设置`。
3. **卡片内微缩示意图**：Flutter 在 `画框与卡片` / `快速回顾` / `卡片栈回顾` / `主题配色` 中使用渐变微缩图与异形色板；NSH 使用简化纯色矩形/圆点及图标。
4. **搜索框占位符微裁切**：移动端 `搜索设置（主题、画框、WebDAV、手势` 右端略被裁剪。

## 3. 下一轮修复建议（仅记录，本轮未改源码）

1. **P1**：移动设置首页引入不等高 Bento 错落排版（`画框与卡片` 增高），对齐 `阅读器与操作` 与 `主题配色` 纵向节奏。
2. **P2**：桌面端补充 `定制布局` / `换形` 顶栏按钮与二级配置入口（`详情组件设置`、`缩略图底栏`、`弹幕控制抽屉`），并在实时预览区细化交通灯与引线终点。
3. **P2**：收紧移动端搜索框占位符左右 padding，避免末尾省略截断。

## 4. 变更与边界确认

- **新增文件**：
  - `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_appearance_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_appearance_mobile_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_settings_parity/compare/nsh38_settings_index_mobile_4panel.png`
  - `nsh/migration/handoffs/20261228-1418_group-feed-masonry-parity-to-coordinator_nsh38-set-parity-r14.md`
- **命令与退出码**：
  - `mkdir -p .../group_nsh38_settings_parity/compare && python3 compare_parity.py ... (appearance desktop / appearance mobile / index mobile)` → `exit 0`
- **边界**：未修改任何业务源码，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
