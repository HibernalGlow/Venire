# Handoff: `V29-R207-HEL-PARITY-PAWCHIVE-P0SET` — Pawchive / P0 Settings 4-Panel 补齐与诊断

- **Date**: `2026-12-30 03:36 -08:00`
- **Task**: `【V29-R207-HEL-PARITY-PAWCHIVE-P0SET】`
- **Mode**: 纯截图诊断与 4-Panel 产出（零源码改动）
- **Status**: `PARTIAL`（`group_p0_settings` 2 张 4-Panel 已产出并记录非同构差异；`group_pawchive` 缺真实 Flutter 基线且尚无 NSH 渲染 PNG）

## 1. `group_p0_settings`（2 PNG → 2 张 4-Panel 已产出）

输出目录：`nsh/migration/screenshots/group_p0_settings/compare/`

| NSH 截图 | Flutter 基线 | 尺寸 (FL / NSH) | MAE | Match (`<=12px`) | 同构性结论 |
| --- | --- | --- | --- | --- | --- |
| `nsh/settings_desktop.png` | `flutter_latest/ptilo/desktop/settings-cards.png` | `1920x1209` / `1920x1800` | `209.02` | `0.3%` | **非同构**：浅色 P0 读写联动测试表单 vs 深色「画框与卡片」Expressive Bento 实时预览页 |
| `nsh/settings_mobile.png` | `flutter_latest/ptilo/mobile/settings-cards.png` | `585x1209` / `780x1688` | `30.34` | `45.3%` | **非同构**：深色 P0 读写联动测试表单 vs 深色移动端「画框与卡片」Bento 引线预览页 |

产物：
- `nsh/migration/screenshots/group_p0_settings/compare/settings_desktop_vs_cards_4panel.png`
- `nsh/migration/screenshots/group_p0_settings/compare/settings_mobile_vs_cards_4panel.png`

诊断说明：`group_p0_settings` 的 `App.tsx` 为极简设置持久化联动校验台（列宽/间距/画幅/主题开关 + 写入计数 + 重启恢复），与 `flutter_latest/ptilo/*/settings-cards.png` 仅语义相关，布局与主题均不同构（桌面端浅色 vs 深色导致 MAE 偏高至 `209.02`）。

## 2. `group_pawchive`（4 PNG 核验结果：缺 NSH 渲染图 & 缺 Flutter 基线）

目录内现存 4 张 PNG 均为**输入预览资源**（复用自 `group_kemono/assets/*.png`），非 NSH 渲染截图：
- `assets/cover_main.png` (`360x440`, `7431` B)
- `assets/cover_a.png` (`240x160`, `3033` B)
- `assets/cover_b.png` (`120x160`, `2153` B)
- `assets/cover_c.png` (`120x160`, `2226` B)

缺失项如实记录：
1. **无 NSH 渲染截图**：`group_pawchive/nsh/` 不存在；`group_pawchive/nsh.json` 仍锁定 `"dependencies": { "nsh-m3": "0.3.3" }`（非零依赖 `resolve.alias` shim），按铁律不改源码/不跑 `cargo`。
2. **无同构 Flutter 基线**：`find_by_name` 检索 `nsh/migration/screenshots/flutter_latest/` 中 `*pawchive*` 命中 `0` 条（全目录 `*pawchive*.png` 亦为 `0` 条）。

## 3. 后续建议（宿主机 / 后续轮次）

- `group_pawchive`：需先将 `group_pawchive/nsh.json` 切至 `group_settings_shell_real/` 零依赖 shim 模板并产出 `nsh/pawchive_m3_*.png`，同时补采 `flutter_latest/pawchive/{desktop,mobile}/` 真实基线后再跑 `compare_parity.py`。
- `group_p0_settings`：若需高 Match 验收，应以功能同构的 `group_page_settings/` 或对齐深色主题/Bento 布局后的真实页面作为 4-Panel 对比对象。

## 4. 边界核对

- 未修改任何源码、`nsh.json`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/` 或 `done_queue.jsonl`；未运行 `cargo`。
