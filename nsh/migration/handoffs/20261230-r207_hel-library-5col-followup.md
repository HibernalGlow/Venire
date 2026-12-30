# V29-R207-HEL-LIBRARY-5COL-FOLLOWUP Handoff

- **Date**: 2026-12-30
- **Status**: DONE（已完成 Flutter vs NSH 像素级纵向节奏实测与 Header/镜像卡/筛选条微调；沙箱内 `dev server` 阻断，附宿主机复跑命令）

## 1. 纵向节奏实测（修正 r205 基线口径）

当前磁盘 `group_library_shell_real/nsh/library_shell_dark.png`（`2560x1600`, `19:30:46`）实为 **r205 之后**的截图，对比 `flutter_latest/ptilo/desktop/tab-library.png`（`1920x1209`）：

| 元素（逻辑 dp） | Flutter (`1920x1209`, `/1.5`) | NSH 现网 (`2560x1600`, `/2.0`) | 偏差 |
| --- | --- | --- | --- |
| 镜像控制卡顶边 | `63.3dp` (`7.9%`) | `53.5dp` (`6.7%`) | `-9.8dp` |
| 镜像控制卡高度 | `114.0dp` | `120.0dp` | `+6.0dp` |
| 镜像卡底 → 筛选条顶 | `10.0dp` | `17.5dp` | `+7.5dp` |
| 网格顶边 | `231.3dp` (`28.7%`) | `227.5dp` (`28.4%`) | `-3.8dp` (`-0.3%`) |

注：r205 回执中的 `y=24%` 为 r205 重跑前旧图基线；当前 `y=28.4%` 已接近 Flutter `28.7%`，但 Header 偏紧凑、镜像卡略高且与筛选条间距偏松。

## 2. 本轮微调（仅两文件，零回退）

- `nsh/workbench/pages/ptilo_library_page_views.tsx`（589 行）：
  - 桌面 Header：`paddingTop: 10, paddingBottom: 8` → `paddingTop: 14, paddingBottom: 14`（`+10dp`，镜像卡顶边 `53.5 → ~63.5dp`）。
  - 桌面筛选 Chip 条：`marginTop: 6, marginBottom: 10` → `marginTop: 4, marginBottom: 16`（保持 compact 不变；对齐筛选条顶边 `~187.5dp` 与网格顶边 `~229.5–231.5dp`）。
  - 保留 5 列指标（`minH: 188, maxH: 340`）与全部现有属性未动。
- `nsh/workbench/pages/ptilo_library_page_sections.tsx`（504 行）：
  - 桌面镜像控制卡：`marginBottom: 10` → `6`、`paddingVertical: 10` → `8`、`gap: 7` → `6`（卡高 `-6dp` 至 `~114dp`；compact 不变，全部 `tr()` 键未动）。

## 3. 验证与宿主机复跑命令

- 沙箱实测：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx` → `cannot start a dev server: Operation not permitted (os error 1)`。
- 宿主机复跑 + 重出 4-panel：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_dark.png compare/library_shell_dark_4panel.png "Library Shell Dark (Flutter vs NSH)"
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_light.png compare/library_shell_light_4panel.png "Library Shell Light (Flutter vs NSH)"
  ```

## 4. 约束自检

- 未跑 `cargo`、未碰 `nsh/workbench/target`、`nsh.json` 零依赖 shim 未改；两文件均 `<600` 行。
- 未碰禁改路径（`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）。
