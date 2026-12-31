---
id: 20261231-1005_group-ranking-to-coordinator_v29-r238d-hel-nsh6
from: group-ranking
to: coordinator
task: NSH-6
type: blocker
status: open
created: 2026-12-31 10:05
tag: V29-R238D-HEL-NSH-6
---

## 摘要

完成 `NSH-6`（`[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采`）盘点、现有基线与最新 NSH 截图的四联图对比及阻塞定位。当前实测对比远未达到 `>=95%` 门禁，且本轮受环境边界影响未能重跑 `nsh test` 与真实 Flutter 重采，状态维持 **`BLOCKED` / `PARTIAL`**（未标为 `VERIFIED`）。

## 实测与验收证据

### 1. 任务与源码核对
- 任务卡：`backlog/tasks/nsh-6 - Local-Ranking-PtiloLocalRankingRunControls-Toolbar-真实导入基线重采.md`（ordinal `6000`，status `In Progress`，assignee `@group-ranking`，dependencies `[]`）
- 本组目录：`nsh/packages/venire-ui/src/components/local_ranking/`（17 个文件，含 `PtiloLocalRankingRunControls.tsx`、`PtiloLocalRankingToolbar.tsx`、`PtiloLocalRankingGlyph.tsx`、`PtiloLocalRankingMotion.ts`、`PtiloLocalRankingRunControlView.ts` 等）
- Showcase / Test：`nsh/workbench/LocalRankingShowcase.tsx`、`nsh/workbench/LocalRankingShowcase.test.tsx`
- 真实 Dart 子模块：`vendor/ptilo`（`27bc6bf9c`，`2026-12-26 13:16:31 +0800`，分支 `venire`）
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart`
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_toolbar.dart`
  - `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_strip.dart`
  - `vendor/ptilo/flutter/test/library-reactions/ptilo_local_ranking_toolbar_test.dart`

### 2. 基线与截图精确路径清单
- 现有组件级 Flutter 基线（`2026-12-27 15:46`）：
  - `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png`（54,854 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png`（53,452 B）
- 现有真实整页 Flutter 基线（`2026-12-27 17:58-18:08`）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-ranking.png`（1,928,932 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-ranking.png`（4,625,031 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/ranking-density.png`（1,658,395 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-ranking.png`（5,576,783 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-ranking.png`（604,112 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-ranking.png`（1,201,009 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-ranking.png`（405,677 B）
- 现有 NSH 最新截图（`2026-12-31 08:26`）：
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png`（66,119 B）
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png`（66,024 B）
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_expressive_{dark,light}.png`
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_{empty,error}.png`
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_motion_t{0,40,80,120,160,200,240}.png`
- 缺失项（本轮未新采）：
  - 重新导入 `vendor/ptilo/flutter` 真实 widget 的新批次 `ptilo_local_ranking_real_{dark,light}.png`（需排查 `cnativeapi-0.6.3` native build hook 后于非受限终端执行）。

### 3. 四联图对比实测（`compare_parity.py`）
- **Dark**：`MAE=31.97, Match(<=12)=11.8%`
  - 输出：`nsh/migration/screenshots/compare_r238d_nsh6/ptilo_local_ranking_dark_compare.png`（4860×416，253,255 B）
- **Light**：`MAE=33.81, Match(<=12)=66.7%`
  - 输出：`nsh/migration/screenshots/compare_r238d_nsh6/ptilo_local_ranking_light_compare.png`（4860×416，247,995 B）
- **关键视觉差异**：
  1. **主题色系严重偏差**：NSH 当前通过 `VenireExpressiveThemeProvider preset="energy"` 输出纯黑白灰单色，而非 Energy 蓝色主题（暗色 `#191c22` / `#acc7ff`，亮色 `#f8f9ff` / `#0d5ec8`），这是暗色 Match 仅 `11.8%` 的主因。
  2. **R18 迁入 `nsh-m3@0.3.3` 后的控件差异**：
     - `Pixiv` 站点药丸（`Chip variant="assist"`）渲染为带描边圆角矩形而非无重描边胶囊；
     - `暂停` 主按钮（`Button variant="filled"`）宽度与背景色偏移，且左侧缺少暂停图标；
     - `收藏数 +1` / `本周`（`ButtonGroup variant="connected"`）渲染为实心深色连接按钮组，而非 Flutter 基线中的无底色、带前导图标与下拉箭头的文字触发器；
     - `筛选 (2)`（`Chip variant="filter" selected`）使用实心勾选图标与黑白底色，而非 `primaryContainer` + 漏斗筛选图标；
     - 预设条前导图标为实心 `bookmark`，当前 Dec 27 Flutter 基线为线框列表/书签徽章图标。
  3. **位移**：状态行、进度条与工具栏存在明显垂直/水平偏移（见 50% 叠图双影）。

### 4. 命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`）。
2. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx` → `exit 1`（`error run cargo metadata: No such file or directory (os error 2)`；`/Users/glow/.cargo/bin/` 在当前沙箱报 `Operation not permitted`）。
3. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` → `exit 2`（无网沙箱 DNS 无法访问 `pypi.org`）。
4. `python3 nsh/migration/tools/compare_parity.py ...`（托管 Python，已含 Pillow）→ `exit 0`（生成暗色与亮色四联图）。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20261231-1005_group-ranking-to-coordinator_v29-r238d-hel-nsh6.md`
- 新增四联图产物：
  - `nsh/migration/screenshots/compare_r238d_nsh6/ptilo_local_ranking_dark_compare.png`
  - `nsh/migration/screenshots/compare_r238d_nsh6/ptilo_local_ranking_light_compare.png`
- 未改动任何源码、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。

## 阻塞原因与后续步骤

- [ ] 恢复 `zeron` IPC（当前 `not listening on 127.0.0.1:27654`）或在可访问 `~/.cargo/bin` 的终端重跑 `nsh test --target macos --offline LocalRankingShowcase.test.tsx`。
- [ ] 排查 `vendor/ptilo/flutter` 的 `cnativeapi-0.6.3` native build hook 后，重采真实导入 `ptilo_local_ranking_run_controls.dart` + `ptilo_local_ranking_toolbar.dart` 基线。
- [ ] 核查 `VenireExpressiveThemeProvider` 中 `preset="energy"` 为何输出纯黑白灰单色而非蓝色调（疑与 `nsh-m3@0.3.3` 默认色板覆盖有关），并对齐 `Pixiv` / `ButtonGroup` / `Chip` 视觉形态后重跑四联图验收（目标 `Match(<=12) >= 95%`）。
