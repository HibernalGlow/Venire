# Handoff: `V29-R208-HEL-PARITY-PAGE-SETTINGS` — Page Settings 4-Panel 核验与差异汇总

- **Date**: `2026-12-30 03:48 -08:00`
- **Task**: `【V29-R208-HEL-PARITY-PAGE-SETTINGS】`
- **Mode**: 纯截图诊断与差异汇总（零源码改动、零 `cargo`）
- **Status**: `DONE`（`group_page_settings/` 28 PNG 中 9 张有同构 Flutter 基线的 NSH 截图均已具备 `*_4panel.png`；其余 1 张展开态无同构基线，已如实列出）

## 1. 现有 9 组 4-Panel 指标汇总（`group_page_settings/compare/`）

| 场景 | FL 基线 (`flutter_latest/ptilo/`) | 尺寸 (FL / NSH) | MAE | Match (`<=12px`) |
| --- | --- | --- | ---: | ---: |
| `media_desktop` | `desktop/settings-fushiMedia.png` | `1920x1209` / `1920x1210` | `13.95` | `73.2%` |
| `appearance_desktop` | `desktop/settings-appearance.png` | `1920x1209` / `1920x1210` | `16.30` | `62.0%` |
| `permissions_desktop` | `desktop/settings-permissions.png` | `1920x1209` / `1920x1210` | `18.99` | `58.8%` |
| `network_desktop` | `desktop/settings-network.png` | `1920x1209` / `1920x1210` | `19.27` | `50.2%` |
| `cards_desktop` | `desktop/settings-cards.png` | `1920x1209` / `1920x1210` | `20.01` | `56.5%` |
| `download_desktop` | `desktop/settings-download.png` | `1920x1209` / `1920x1210` | `21.61` | `43.3%` |
| `navigation_desktop` | `desktop/settings-navigation.png` | `1920x1209` / `1920x1210` | `23.44` | `37.3%` |
| `appearance_mobile` | `mobile/settings-appearance.png` | `585x1209` / `586x1210` | `32.87` | `36.5%` |
| `index_mobile` | `mobile/settings-index.png` | `585x1209` / `586x1210` | `37.44` | `33.5%` |

## 2. Top 5 视觉差异（基于原图与 4-Panel 实测）

1. **缺失 Expressive Bento 双栏画布与引线连线（桌面端全页）**：FL 采用顶部模式切换条（定制布局/换形/引线/画布/列表）+ 双栏卡片 + 贝塞尔引线；NSH 为单列纵向堆叠大卡片且仅右上「浅色」按钮，导致大面积纵向位移。
2. **移动端首页顶栏与 Bento 缩略插图简化（`index_mobile` MAE `37.44`）**：NSH 缺失 FL 的返回键、彩色图标、头像与右侧按钮组，卡片内预览插图简化为几何色块。
3. **实时预览舞台保真度差异**：`appearance` 缺 `1–6` 编号徽标与 `#Tags`/操作图标行；`navigation` 缺双卡渐变预览与悬浮 Dock；`media` 标题/结构不同（「Fushi 播放器」测试台 vs「媒体与播放」设置卡）。
4. **控件密度、文案与分组顺序偏差**：`network`（网络与直连 vs 网络与代理，缺 `App API`/`OAuth` 列表）；`download`（下载配置 vs 下载与存储，控件全宽）；`permissions` 缺下半部 5 条独立权限状态行。
5. **1px 尺寸差与测试交互态偏移**：FL/NSH 差 1px（`1209` vs `1210`、`585` vs `586`）；且测试拍图态未与基线默认态对齐（如 `download` `×4` vs `×3`、`cards` `10/14dp` vs `8/12dp`、`network` `SOCKS5` vs `DIRECT`）。

## 3. 缺失同构基线与未覆盖项

- **有 NSH 图但缺同构 FL 基线**：`nsh/settings_bento_expanded_desktop.png`（`1920x1210`，桌面展开 Bento 侧栏 + 权限中心）；`flutter_latest/ptilo/desktop/` 无 `settings-index.png` / `settings-bento*.png`。
- **有 FL 基线但 `group_page_settings/nsh/` 未拍图**：
  - 桌面（13 个）：`about`、`aiTranslate`、`backup`、`booruSources`、`browse`、`diagnostics`、`gestureCommands`、`mute`、`pulseHub`、`quickReview`、`reader`、`stackReview`、`theme`。
  - 移动（19 个）：除 `index` 与 `appearance` 外其余 19 个 `settings-*.png`。

## 4. 边界核对

- `group_page_settings/` 共 28 PNG（`nsh/` 10 + `compare/` 9×2）。
- 零源码修改、零 `nsh.json`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`/`vendor/`/`done_queue.jsonl` 修改；未运行 `cargo`。
