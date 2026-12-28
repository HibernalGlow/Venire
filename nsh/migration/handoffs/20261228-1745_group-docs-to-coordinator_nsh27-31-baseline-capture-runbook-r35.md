# [V28-BIG-NSH27-31-DOCS-R35] 5 站点基线采集指令卡（`NSH-27` ~ `NSH-31`）

- **时间**: 2026-12-28T01:12:00-08:00
- **范围**: `NSH-27` Anime-Pictures、`NSH-28` Telegram、`NSH-29` X、`NSH-30` BooruFlow、`NSH-31` Unified
- **写域边界**: 只读扫描 `vendor/ptilo`，仅新增本 handoff；未修改 `vendor/`、`nsh/workbench/App.tsx`、`ledger/`、`theme.json`、`venire-ui/src/index.ts`，未执行 `git commit`。

## 1. 5 站点 `vendor/ptilo`（只读）Flutter 入口与 NSH 对照表

| 任务 ID | 站点 | `vendor/ptilo/flutter/lib/` 真源入口 | 已有 Fixture / 参考测试 | NSH 侧 Harness / Showcase | 真实基线目标目录 |
| --- | --- | --- | --- | --- | --- |
| `NSH-27` | Anime-Pictures | `workspace/ptilo_qjs_anime_pictures.dart`（QuickJS 站点适配，挂载于统一工作区） | 暂无专用 golden | `nsh/migration/screenshots/group_multisite_anime_pictures_real/`（3 NSH PNG + 3 对比图） | `nsh/migration/screenshots/flutter_latest/anime_pictures/`（当前空目录） |
| `NSH-28` | Telegram | `features/telegram/ptilo_telegram_page.dart`（Widget: `PtiloTelegramPage`）；子模块 `telegram_account.dart` / `telegram_chats.dart` / `telegram_chat_layout.dart` / `telegram_thread.dart` / `telegram_image.dart` / `telegram_video.dart` / `telegram_work.dart`（共 13 文件） | `vendor/ptilo/flutter/test/telegram_fixture.dart` | `nsh/migration/screenshots/group_multisite_telegram_real/`（3 NSH PNG）+ `nsh/workbench/TelegramShowcase.test.tsx`（4 tests） | `nsh/migration/screenshots/flutter_latest/telegram/`（待建） |
| `NSH-29` | X | `features/x/ptilo_x_page.dart`（Widget: `PtiloXPage`）；主干 `ptilo_x_feed.dart` / `ptilo_x_flare_home.dart` / `ptilo_x_sections.dart` / `ui/x_post_card.dart` / `ui/x_dm_view.dart` / `ui/x_notifications_view.dart`（共 31 文件） | `vendor/ptilo/flutter/test/x_fixture.dart` | 无独立 `group_*` 目录；`nsh/workbench/XSiteShowcase.test.tsx`（4 tests） | `nsh/migration/screenshots/flutter_latest/x/`（待建） |
| `NSH-30` | BooruFlow | `shell/ptilo_direct_site_catalog.dart`（L337-356）、`shell/ptilo_site_archetype.dart`（L170-201）、`shell/ptilo_workspace_switcher_state.dart`、`workspace/ptilo_workspace_navigation.dart`、`features/settings/ptilo_settings_outline_catalog.dart`、`features/settings/ptilo_site_login_dialog.dart` | 暂无专用 golden | `nsh/migration/screenshots/group_booruflow/`（7 NSH PNG + `README.md`） | `nsh/migration/screenshots/group_booruflow/flutter/`（空目录） |
| `NSH-31` | Unified | `workspace/ptilo_unified_filter.dart`、`features/dialogs/ptilo_unified_collection_filter_content.dart`、`features/dialogs/ptilo_unified_collection_filter_sheet.dart` | `flutter_latest/ptilo_search_energy_dark_unified.png`（仅搜索态 1 张） | `nsh/migration/screenshots/group_unified/`（4 NSH PNG + `nsh-m3@0.3.3` + `README.md`） | `nsh/migration/screenshots/group_unified/flutter/`（空目录，R34 已补建） |

## 2. 一键采集与对比指令卡

> 约定尺寸：桌面逻辑 `960×604`（2× 像素 `1920×1209`）、移动逻辑 `390×806`（1.5× 像素 `585×1209`）；同一站点须保持同尺寸、同主题、同状态、同时间。
> 现有工具（`nsh/migration/tools/`）：`compare_parity.py`、`recapture_ui.py`、`compare_motion.py`、`run_expressive_matrix_compare.py`、`run_sidebar_matrix_compare.py`。

### 2.1 准备目标目录

```bash
mkdir -p \
  nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile} \
  nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile} \
  nsh/migration/screenshots/flutter_latest/x/{desktop,mobile} \
  nsh/migration/screenshots/group_booruflow/flutter \
  nsh/migration/screenshots/group_unified/flutter
```

### 2.2 NSH 侧无头校验与截图（待共享 `nsh` 锁释放后执行）

```bash
# NSH-27 Anime-Pictures
cd nsh/migration/screenshots/group_multisite_anime_pictures_real && nsh check --offline && nsh test --offline --target macos --headless

# NSH-28 Telegram & NSH-29 X (Workbench Showcase)
cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless TelegramShowcase.test.tsx XSiteShowcase.test.tsx

# NSH-30 BooruFlow
cd nsh/migration/screenshots/group_booruflow && nsh check --offline && nsh test --offline --target macos --headless BooruFlowRealParity.test.tsx

# NSH-31 Unified
cd nsh/migration/screenshots/group_unified && nsh check --offline && nsh test --offline --target macos --headless UnifiedRealParity.test.tsx
```

### 2.3 Flutter 真源基线采集与四联图比对模板

将桌面 `1920×1209` 与移动 `585×1209` 真实 Flutter 截图按上述目标目录落盘（`NSH-28` 优先复用 `vendor/ptilo/flutter/test/telegram_fixture.dart`，`NSH-29` 优先复用 `vendor/ptilo/flutter/test/x_fixture.dart`），随后统一生成四联对比图（Flutter、NSH、50% 叠图、4× 差异）并记录 `MAE` / `Match(<=12)`：

```bash
# 通用四联图模板（在仓根目录执行）
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  <flutter_baseline.png> \
  <nsh_capture.png> \
  <out_compare_4panel.png> \
  "<SITE> <desktop|mobile> <theme> <state>"

# 示例：NSH-30 BooruFlow 桌面 Sage Dark
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/group_booruflow/flutter/booruflow_desktop_sage_dark.png \
  nsh/migration/screenshots/group_booruflow/nsh/booruflow_desktop_sage_dark.png \
  nsh/migration/screenshots/group_booruflow/compare/booruflow_desktop_sage_dark_compare.png \
  "BooruFlow Desktop Sage Dark"

# 示例：NSH-31 Unified 桌面 Dark Latest
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/group_unified/flutter/unified_desktop_dark_latest.png \
  nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_latest.png \
  nsh/migration/screenshots/group_unified/compare/unified_desktop_dark_latest_compare.png \
  "Unified Desktop Dark Latest"
```

在取得真实同尺寸 Flutter 基线并回填四联图 `MAE` / `Match(<=12)` 前，上述 5 站点均不得标记为 `VERIFIED`。
