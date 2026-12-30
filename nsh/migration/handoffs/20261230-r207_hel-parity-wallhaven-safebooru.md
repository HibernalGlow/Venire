---
id: 20261230-r207_hel-parity-wallhaven-safebooru
from: hel
to: coordinator
scope: NSH-23 / NSH-24
status: partial
created: 2026-12-30
---

# R207 Wallhaven / Safebooru 4-Panel 补齐与基线诊断

纯截图对比与诊断，未修改任何源码、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`。

## 1. 盘点结论

- **`group_wallhaven/`**：`nsh/` 目录 **0 PNG**；`nsh.json` 仍含 `"dependencies": { "nsh-m3": "0.3.3" }`（未改动）。
- **`group_multisite_wallhaven_real/`**：`nsh/` 含 **4 PNG**（桌面暗色 latest/day_dated、亮色 day 均为 `1920×1208`；移动暗色 latest 为 `586×1208`），但 **`flutter_latest/wallhaven/{desktop,mobile}/` 均为空（0 PNG）— 缺同构基线**，仅存非同构 `compare/ref_pixiv_vs_wallhaven_{desktop,mobile}_4panel.png`。
- **`group_safebooru/`**：`nsh/` 目录 **0 PNG**；`nsh.json` 仍含 `"dependencies": { "nsh-m3": "0.3.3" }` 且缺 `App.tsx`/`nsh.lock`（未改动）。
- **`flutter_latest/safebooru/`**：实存 **2 PNG**（`desktop/safebooru_dark_latest.png` `1920×1209`、`mobile/safebooru_dark_latest.png` `585×1209`）。
- **Zeron 状态**：`zeron status` → `Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`**。

## 2. Safebooru 实测 `compare_parity.py` 4-Panel 结果

输出目录：`nsh/migration/screenshots/group_safebooru/compare/`（exit 0）：

| 产物 PNG | 对比源（Flutter 基线 vs NSH） | MAE | Match (`<=12px`) |
| --- | --- | ---: | ---: |
| `r207_safebooru_round2_desktop_4panel.png` | `flutter_latest` `1920×1209` vs `probe/round2` `1920×1210` | `8.59` | **`72.5%`** |
| `r207_safebooru_round2_mobile_4panel.png` | `flutter_latest` `585×1209` vs `probe/round2` `586×1210` | `9.62` | **`79.8%`** |
| `r207_safebooru_r1_desktop_4panel.png` | `flutter_latest` `1920×1209` vs `probe/r1` `1920×1210` | `8.59` | **`72.5%`** |
| `r207_safebooru_r1_mobile_4panel.png` | `flutter_latest` `585×1209` vs `probe/r1` `780×1612`（缩放对齐） | `8.57` | **`83.1%`** |

## 3. 缺失项与后续建议

1. **Wallhaven 缺同构基线**：需先在宿主采集 `flutter_latest/wallhaven/{desktop,mobile}/` 真实基线后，再跑 `compare_parity.py`（当前禁止以 Pixiv 基线冒充同构结果）。
2. **零依赖 Shim 重采**：两目录 `nsh.json` 仍引用 `nsh-m3@0.3.3`，需在后续允许改代码的轮次复用 `group_settings_shell_real/` 的 `resolve.alias` shim 模板，并于宿主恢复 Zeron IPC 后重采：
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WallhavenM3Parity.test.tsx`
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SafebooruRealParity.test.tsx`
3. **Safebooru 差距**：桌面/移动 `Match(<=12px)` 均未达 `95%`（`72.5%` / `79.8%`），与 R34 结论一致，暂不可核销 `VERIFIED`。
