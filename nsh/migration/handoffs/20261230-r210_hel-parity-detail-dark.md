# R210 HEL: Detail Sidebar Dark 4-Panel Parity & Diagnosis

- **Date**: 2026-12-30
- **Task**: `V29-R210-HEL-PARITY-DETAIL-DARK`
- **Status**: DONE (pure screenshot & diagnosis; zero source edits)

## Dark 4-Panel Outputs (`compare_parity.py`)
1. `nsh/migration/screenshots/group_detail_shell_real/compare/detail_docked_dark_4panel.png` (`7740×1265`)
   - NSH `nsh/detail_host_dark.png` (`2560×1600`, `dockedLeft`, avg lum `26.3`)
   - Flutter `flutter_latest/ptilo/desktop/detail-dockedLeft.png` (`1920×1209`, avg lum `44.9`)
   - **MAE=35.96 | Match(<=12px)=27.1%**
   - Regional MAE: Top-L `29.13` (`31.1%`), Top-R `26.02` (`42.7%`), Mid-L `39.16` (`22.5%`), Mid-R `41.51` (`32.7%`), Bot-L `51.99` (`30.1%`), Bot-R `27.97` (`3.4%`)
2. `nsh/migration/screenshots/group_detail_shell_real/compare/detail_center_dark_4panel.png` (`7740×1265`)
   - NSH `nsh/detail_host_dark_floating.png` (`2560×1600`, `floatingCenter`, avg lum `40.8`)
   - Flutter `flutter_latest/ptilo/desktop/detail-center.png` (`1920×1209`, avg lum `37.5`)
   - **MAE=33.22 | Match(<=12px)=25.6%**
   - Regional MAE: Top-L `25.15` (`27.3%`), Top-R `28.64` (`25.1%`), Mid-L `42.00` (`8.1%`), Mid-R `29.92` (`28.5%`), Bot-L `50.70` (`12.8%`), Bot-R `22.89` (`51.5%`)

## Cross-Baseline Reference Metrics (Diagnostic Only)
| NSH Capture | Flutter Dark Baseline | Size | MAE | Match(<=12) |
| --- | --- | --- | --- | --- |
| `detail_host_dark_floating.png` | `ptilo/desktop/detail-dockedRight.png` | `1920×1209` | `31.03` | `39.7%` |
| `detail_host_dark_floating.png` | `ptilo_detail_real_wide_dark.png` | `1800×1360` | `24.54` | `31.3%` |
| `detail_host_dark.png` | `ptilo_detail_real_dark.png` | `780×1654` | `22.68` | `41.7%` |

## Isomorphic Baseline Gap (Honest Record)
- **Missing true narrow `dockedLeft` Dark desktop baseline**: `flutter_latest/ptilo/desktop/detail-dockedLeft.png` actually captured a full-width top-carousel + bottom 2-col overlay over real artwork/feed (nearly identical structure to `detail-center.png`), NOT a narrow left-docked sidebar next to a blank host canvas.
- `ptilo_detail_real_dark.png` (`780×1654`) matches the single-column Olive-Green card stack well (`MAE=22.68`), while `ptilo_detail_real_wide_dark.png` (`1800×1360`) uses a different blue-slate seed (`#0F1417`) vs NSH Olive-Green (`#0D0F0A` / `#1B1D17`).

## Top 5 Differences
1. **Structural/Baseline Mismatch (`dockedLeft`)**: NSH renders a narrow ~32% left panel over an empty dark canvas (`#0D0F0A`), whereas Flutter `detail-dockedLeft.png` fills the whole viewport with a dimmed feed, horizontal carousel, and 2-column bottom cards (drives Bot-L `51.99` / Bot-R Match `3.4%`).
2. **Real Artwork vs Placeholder Card (`floatingCenter` Mid-L/Bot-L)**: Flutter displays real multi-page artwork and artist/recommendation thumbnail strips; NSH renders a solid olive-green placeholder with centered stack icon and plain numbered page boxes (drives Mid-L `42.00` / Bot-L `50.70`).
3. **Top Chrome / Mode Switcher & Page Strip Layout**: NSH places a full host header (`左停靠/右停靠/居中/悬浮/收起侧栏/模块排序/关闭`), tab strip, and `作品详情` bar inside the modal; Flutter `detail-center.png` uses a translucent `第1页..第8页` bar at the very top and a left navigation rail outside the modal.
4. **Card Composition & Missing Modules**: Flutter desktop detail includes horizontal `作品推荐` / `推荐画师` strips, richer inline action bar (download/like/history/bookmark/read/open/translate/rate), and categorized tag groups (`游戏`/`未分类`/`设计`/`美术`). NSH floating right column shows title/author/4-icon bar, single uncategorized `其他` tag box, and a collapsed `简介与评论` preview.
5. **Surface & Scrim Token Delta**: NSH `detail_host_dark_floating.png` uses darker outer scrim `#0F110C` and slightly lighter inner panel `#292B25` (`topbar=#1B1D17`), while Flutter `detail-center.png` sits near `#1E211A` outer/panel with `#1A1D16` cards and `#314E19` olive accents (`detail-dockedLeft.png` card `#282B24`).

## Compliance
- Zero source edits; zero `cargo` / `nsh/workbench/target` touches; untouched `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`, and `nsh.json`.
- Both 4-Panel PNGs generated directly via `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`.
