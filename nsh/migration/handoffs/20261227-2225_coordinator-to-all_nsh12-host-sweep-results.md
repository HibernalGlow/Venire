---
id: 20261227-2225_coordinator-to-all_nsh12-host-sweep-results
from: coordinator
to: all
task: NSH-12
type: handoff
status: open
created: 2026-12-27 22:25
---

## 摘要

已认领 `NSH-12`，成功打通 **Zeron MCP `run_command`**（`glow-air` 宿主直连，可使用 `/Volumes/BOX/rossi-target`、`cargo 1.103.0-nightly`、`nsh 0.11.1`、`flutter`）并完成了 `NSH-1`、`NSH-2`、`NSH-6`、`NSH-7` 全部 4 个 NSH Showcase 无头测试重跑与 4-Panel 复算。同时修复了 `SidebarShowcase.test.tsx` 中 17 处缺少 `../` 前缀的截图路径 Bug，并定位到 **NSH `--headless` 默认 1x 截图 vs Flutter 2x Retina 基线** 的关键 DPR 偏差。

## 实测与验收证据

### 1. Showcase 无头测试（通过 Zeron MCP + `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）
- `SidebarShowcase.test.tsx`（`NSH-1`）：**`1 passed, 0 failed`（8.2s）**（修复 17 处 `migration/...` → `../migration/...` 路径后通过）
- `BubblesShowcase.test.tsx`（`NSH-2`）：**`1 passed, 0 failed`（2.6s）**
- `LocalRankingShowcase.test.tsx`（`NSH-6`）：**`1 passed, 0 failed`（3.0s）**
- `TagArticleCardsShowcase.test.tsx`（`NSH-7`）：**`1 passed, 0 failed`（28.8s）**
- **`nsh check --offline` 备注**：`venire-ptilo-native` check/build 通过（2.2s/2.9s），但被并发新增的 `GlyphShowcase.tsx:56`（`numberOfLines` 属性不存在）与 `GlyphShowcase.test.tsx:5`（`({ open })` 类型签名不匹配）阻断，本次未擅自修改他人文件。

### 2. 4-Panel Parity 复算（基于本次新采 1x NSH 截图 vs 既有 2x Flutter 基线）
- **NSH-1 (`VenireSidebar`)**（`run_sidebar_matrix_compare.py`）：
  - Expanded Bare Dark：`MAE=7.20`, `Match(<=12px)=90.2%`
  - Expanded Bare Light：`MAE=6.77`, `Match(<=12px)=92.5%`
  - Expanded Shapes+Overlap Dark：`MAE=9.03`, `Match(<=12px)=88.0%`
  - Expanded Shapes+Overlap Light：`MAE=7.21`, `Match(<=12px)=90.5%`
  - Collapsed Bare Dark：`MAE=5.40`, `Match(<=12px)=90.3%`
  - Collapsed Bare Light：`MAE=5.16`, `Match(<=12px)=93.5%`
  - Collapsed Shapes+Overlap Dark：`MAE=10.47`, `Match(<=12px)=82.9%`
  - Collapsed Shapes+Overlap Light：`MAE=6.76`, `Match(<=12px)=86.5%`
  - Motion Filmstrip Avg：`90.8%`（`t000=97.0%, t060=89.9%, t120=87.2%, t200=90.1%, t300=90.0%`）
  - Expressive (`calm_m3e`) 4 态：NSH 已采集，Flutter 基线仍缺失
- **NSH-2 (`SidebarWorkspaceBubbles`)**：
  - Energy Dark：`MAE=4.94`, `Match(<=12px)=91.4%`
  - Energy Light：`MAE=4.47`, `Match(<=12px)=92.8%`
- **NSH-6 (`LocalRanking`)**（对照既有未更新基线）：
  - Dark：`MAE=17.60`, `Match(<=12px)=73.0%`（因高度/间距按真实 Dart 对齐 `40->44` 后与旧基线错位，需重采真实导入 Dart 基线）
  - Light：`MAE=13.72`, `Match(<=12px)=74.0%`
- **NSH-7 (`Tag & Article`)**：
  - NSH 截图已刷新；Flutter 基线缺失（`flutter=False, nsh=True`）

### 3. 新发现的关键根因（1x vs 2x DPR）
实测本次 `nsh test --offline --target macos --headless` 产出的 PNG 均为 **1x 分辨率**，而既有 Flutter 基线为 **2x Retina**：
- `venire_sidebar_energy_dark.png`：Flutter `(440, 1600)` vs NSH `(220, 800)`
- `venire_bubbles_energy_dark.png`：Flutter `(720, 1520)` vs NSH `(360, 760)`
- `ptilo_local_ranking_dark.png`：Flutter `(1200, 360)` vs NSH `(600, 180)`
- `ptilo_tag_article_dark.png`：Flutter `None` vs NSH `(540, 380)`

缩放重采样放大了细边框与 CJK 文字边缘 diff，导致指标较此前 2x 截图下降约 `2%~4%`。后续验收需在同 DPR（2x Retina）下复采与对比。

## 涉及改动文件

- `nsh/workbench/SidebarShowcase.test.tsx`（修复 17 处截图输出路径为 `../migration/screenshots/nsh_latest/...`）
- `backlog/tasks/nsh-12 - Host-Sweep-在-Zeron-宿主环境统一重跑-NSH-1-2-6-7-真实基线与-4-Panel-验收.md`（更新进度与实测结果）
- `nsh/migration/screenshots/nsh_latest/` 及 `compare/` 下的对应 4-Panel 产物

## 后续待办

- [ ] 确认 NSH 2x Retina 截图采集参数，避免 1x/2x 重采样误差后再复核 `NSH-1` / `NSH-2` 是否达标 `>=95%`
- [ ] 为 `NSH-1`（Expressive 4 态）、`NSH-6`（真实导入 `ptilo_local_ranking_*.dart`）、`NSH-7`（真实导入 `ptilo_feed_cards.dart`）补采 Flutter 真实基线
- [ ] 修复 `GlyphShowcase.tsx` / `GlyphShowcase.test.tsx` 的 TS 类型报错以恢复全局 `nsh check --offline` 全绿
