# [V28-PAGE-SETTINGS-N1] Ptilo 独立「设置」页面组件（R1）

- **状态**：`PARTIAL`（独立 `PtiloSettingsPage` 组件、`freyaSharedStore` 单一真源读写与恢复、独立 harness 4/4 通过、桌面与移动端 9 组四联图已产出；未达 `>=95%` 像素对齐门禁，且未接入 `nsh/workbench/App.tsx`，按规则不标 `VERIFIED`）
- **专属写域执行**：未修改 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 新增文件清单

- `nsh/workbench/pages/PtiloSettingsPage.tsx`（导出 `PtiloSettingsPage`、`PTILO_SETTINGS_SECTIONS`、`type PtiloSettingSectionId`、`type PtiloSettingsPageProps`）
- `nsh/migration/screenshots/group_page_settings/`
  - `nsh.json`（含 `resolve.alias` 将 `venire-ptilo-native` 指向本目录 `native_stub.ts`）
  - `tsconfig.json`
  - `native.d.ts`、`native_stub.ts`
  - `App.tsx`
  - `SettingsPage.test.tsx`
  - `nsh/`（10 张 NSH 实测原图）
  - `compare/`（9 张四联对比图 `*_4panel.png`）

## 2. 验证命令与退出码

- `zeron status`（`glow-air`）：`exit 0`（`Engine: running`, `Mode: synced`）
- `nsh check --offline && nsh build --offline`（`cwd=nsh/migration/screenshots/group_page_settings`）：`exit 0`（`✓ No type errors in .`、`✓ Built App.tsx into .nsh/out (248.7 KB js, 603.3 KB bytecode, 52ms)`）
- `zeron mcp` `run_command`: `mkdir -p nsh compare && nsh test --offline --target macos SettingsPage.test.tsx`：`exit 0`（`✓ 4 tests: 4 passed, 0 failed (7.7s)`）
- `python3 nsh/migration/tools/compare_parity.py ...`：`exit 0`（全部 9 组）

## 3. 四联对比图与实测指标

| 视图 | Flutter 基线 | NSH 原图 | 四联图 (`compare/`) | MAE | Match(<=12) |
| --- | --- | --- | --- | ---: | ---: |
| 桌面-外观与详情 | `flutter_latest/ptilo/desktop/settings-appearance.png` (1920×1209) | `nsh/settings_appearance_desktop.png` (1920×1210) | `appearance_desktop_4panel.png` | 23.39 | 48.5% |
| 桌面-画框与卡片 | `settings-cards.png` (1920×1209) | `nsh/settings_cards_desktop.png` (1920×1210) | `cards_desktop_4panel.png` | 20.42 | 54.8% |
| 桌面-网络与代理 | `settings-network.png` (1920×1209) | `nsh/settings_network_desktop.png` (1920×1210) | `network_desktop_4panel.png` | 18.82 | 55.4% |
| 桌面-下载与存储 | `settings-download.png` (1920×1209) | `nsh/settings_download_desktop.png` (1920×1210) | `download_desktop_4panel.png` | 21.62 | 48.0% |
| 桌面-媒体与播放 | `settings-fushiMedia.png` (1920×1209) | `nsh/settings_media_desktop.png` (1920×1210) | `media_desktop_4panel.png` | 18.85 | 62.2% |
| 桌面-导航与气泡 | `settings-navigation.png` (1920×1209) | `nsh/settings_navigation_desktop.png` (1920×1210) | `navigation_desktop_4panel.png` | 22.77 | 34.0% |
| 桌面-权限与诊断 | `settings-permissions.png` (1920×1209) | `nsh/settings_permissions_desktop.png` (1920×1210) | `permissions_desktop_4panel.png` | 18.48 | 51.2% |
| 移动-设置首页 | `flutter_latest/ptilo/mobile/settings-index.png` (585×1209) | `nsh/settings_index_mobile.png` (586×1210) | `index_mobile_4panel.png` | 33.73 | 33.3% |
| 移动-外观与详情 | `settings-appearance.png` (585×1209) | `nsh/settings_appearance_mobile.png` (586×1210) | `appearance_mobile_4panel.png` | 30.96 | 44.5% |

## 4. 已还原区块与未完缺口

- 已还原（全部绑定 `freyaSharedStore`，修改即写回、重载恢复）：
  - 左侧分类导航（桌面默认 72px 折叠图标轨道 + 一键展开 316/372px Bento 首页；`settings.bentoCollapsed` 持久化）
  - 移动端 2 列 Bento 首页 + 全局搜索过滤 + 详情返回导航
  - 20 个一级分类目录完整注册，其中 `appearance`、`theme`、`cards`、`fushiMedia`、`network`、`download`、`navigation`（含 `onOpenTopBarCustomizer` 回调）、`permissions`、`diagnostics`、`about` 均有完整可交互控件与预览区。
- 未完缺口：
  - 外层 `60px` 应用主侧栏由宿主 `App.tsx` 提供，独立组件对比时存在横向偏移；
  - 尚未绘制 `VenireSettingsLivePreview` 曲线引线（callout leader lines）与「定制布局 / 换形 / 引线|画布|列表」工具条；
  - 移动端 Bento 首页卡片尚未绘制微缩图形预览（如色板簇、`Aa` 排版块、手势轨迹曲线）；
  - 其余 10 个分类（`reader`/`browse`/`quickReview`/`stackReview`/`pulseHub`/`gestureCommands`/`aiTranslate`/`mute`/`booruSources`/`backup`）当前为统一入口+开关占位，待后续波次细化；
  - 待 coordinator 在 `nsh/workbench/App.tsx` 接入 `<PtiloSettingsPage store={sharedStore} onOpenTopBarCustomizer={() => topCustomizerOpen.set(true)} />`。
