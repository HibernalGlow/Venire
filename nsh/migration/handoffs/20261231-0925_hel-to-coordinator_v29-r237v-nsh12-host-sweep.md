---
id: 20261231-0925_hel-to-coordinator_v29-r237v-nsh12-host-sweep
from: hel
to: coordinator
task: NSH-12
round: V29-R237V-HEL-NSH-12
type: handoff
status: open
created: 2026-12-31 09:25
---

# [V29-R237V-HEL-NSH-12] NSH-12 Host-Sweep 宿主实测与 4-Panel 验收（未标 `VERIFIED`）

## 结论

- 已通过 **Zeron MCP `custom_local_mcp__zeron:run_command`** 在 `glow-air` 宿主环境打通执行（`nsh 0.11.1 (9b9260c)`、`cargo`、`uv` 全部可用；统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
- 已完成 `NSH-1/2/6/7` 四个 Showcase 测试重跑与独立目录 `nsh/migration/screenshots/compare_r237v_nsh12/` 下 12 组 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 四联图生成。
- **未修改任何业务源码、系统设置、共享热点文件（`App.tsx` 当前 555 行 <= 600 行），未重启应用、未打开新标签**。
- **`NSH-1` / `NSH-2` / `NSH-6` / `NSH-7` / `NSH-12` 均不得标为 `VERIFIED`**：本轮宿主实测暴露了真实回归（3 个测试失败、`NSH-2` Light 主题误渲染为暗色、`NSH-6` 主题/控件与旧基线严重错位），且 `NSH-1` Expressive 4 态与 `NSH-7` 仍缺真实 Flutter 基线。

## 1. 任务卡核对（Ordinal / 状态 / 依赖）

| 任务 | Ordinal | 状态 | 本轮实测结果 | 阻塞 / 缺失 |
| --- | --- | --- | --- | --- |
| `NSH-1` `[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收` | `1000` | `In Progress` (`PARTIAL`) | `SidebarShowcase.test.tsx` `EXIT=1` (8/11 pass) | `"Ptilo ★"` vs `"Ptilo"` 断言失败；`R32` `--target` 下 `M3.theme` 不可用；Expressive 4 态缺 Flutter 基线；1x vs 2x DPR |
| `NSH-2` `[Group B] SidebarWorkspaceBubbles 真实基线复核与验收` | `2000` | `In Progress` (`PARTIAL`) | `BubblesShowcase.test.tsx` `EXIT=1` (13/15 pass) | Light 截图实际渲染为暗色（`MAE=182.60`, `0.3%`）；`切换到 Re:Zero 第八章` 匹配 2 个视图；`group_b_bubbles_real/` 现为 0 PNG |
| `NSH-6` `[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采` | `6000` | `In Progress` (`PARTIAL`) | `LocalRankingShowcase.test.tsx` `EXIT=1` (2/3 pass) | 断言期望 `"筛选"` 但屏幕仍为 `"筛选 (2)"`；`nsh-m3` 按钮/背景色及纵向间距与旧基线严重偏离（Dark `11.8%` / Light `66.7%`） |
| `NSH-7` `[Tag & Article] PtiloSpotlightArticleCard 真实导入基线重采与验收` | `7000` | `In Progress` (`PARTIAL`) | `TagArticleCardsShowcase.test.tsx` `EXIT=0` (1/1 pass) | 4 处 `warn Badge.containerColor/contentColor` 传 hex 而非 `ColorRole`；缺 Flutter 真实基线 |
| `NSH-12` `[Host Sweep] 在 Zeron/宿主环境统一重跑 NSH-1/2/6/7 真实基线与 4-Panel 验收` | `12000` | `In Progress` | 依赖 `NSH-1/2/6/7`；宿主链路已通，但 4 张卡均未满足 `VERIFIED` | 待上述测试/主题回归修复与真实基线补采 |

## 2. Zeron 状态与宿主测试命令/退出码

- `/Users/glow/.local/zeron-cli/zeron status` → **`EXIT=0`**（`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`）。
- 备注：`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` 在非 Zeron 内部会话下返回 `EXIT=1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）；改用同源 **Zeron MCP `custom_local_mcp__zeron:run_command`**（`glow-air`）全部成功直连执行。
- 统一测试命令（工作目录 `nsh/workbench`，`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - `SidebarShowcase.test.tsx` → **`EXIT=1`**（`11 tests: 8 passed, 3 failed`, `5.6s`）
    - `VenireSidebar full state matrix...`: expected screen to contain `"Ptilo ★"`, got `"Ptilo"` (`SidebarShowcase.test.tsx:27:29`)
    - `VenireSidebar accessibility... (R28)`: same `"Ptilo ★"` vs `"Ptilo"` (`SidebarShowcase.test.tsx:149:17`)
    - `VenireSidebar R32`: `M3.theme of the native module 'nsh-m3' is not available in the test file under --target` (`SidebarShowcase.test.tsx:182:49`)
  - `BubblesShowcase.test.tsx` → **`EXIT=1`**（`15 tests: 13 passed, 2 failed`, `5.7s`）
    - `collapsed/expanded toggle...`: `切换到 Re:Zero 第八章` matches 2 pressable views
    - `VenireBubbles R32`: `expected "#F2F3F5" not to be "#F2F3F5"` (`BubblesShowcase.test.tsx:419:39`)
  - `LocalRankingShowcase.test.tsx` → **`EXIT=1`**（`3 tests: 2 passed, 1 failed`, `7.2s`）
    - `Ptilo Local Ranking 1:1 parity`: expected screen to contain `"筛选"`, got `"筛选 (2)"` (`LocalRankingShowcase.test.tsx:155:23`)
  - `TagArticleCardsShowcase.test.tsx` → **`EXIT=0`**（`1 test: 1 passed, 0 failed`, `6.6s`）
    - 有 4 条 `Badge.containerColor`/`Badge.contentColor` warning（传入 `#573e5bff` / `#fbd7fcff` / `#bbece9ff` / `#1e4e4dff` 而非 `ColorRole`）。

## 3. 真实基线盘点与四联图结果（`compare_r237v_nsh12/`）

- 真机整页基线目录已核对：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（84 PNG，桌面 `1920×1209`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/`（73 PNG，移动 `585×1209`）
  - 均为整页截图（如 `discover-ranking.png`、`tab-discover.png`、`tab-ranking.png`、`ranking-density.png`），不含 `NSH-1` Expressive、`NSH-6` 独立控件或 `NSH-7` 卡片独立基线。
- 对比命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <fl> <ns> <out> <title>`（全部 **EXIT=0**，产物写入 `nsh/migration/screenshots/compare_r237v_nsh12/`，共 12 张）。

| 任务 | 场景 | Flutter 尺寸 | NSH 尺寸 | EXIT | MAE | Match(<=12) | 四联图路径 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSH-1 | Expanded Bare Dark | 440×1600 | 220×800 | 0 | 7.20 | 90.2% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_expanded_bare_dark.png` |
| NSH-1 | Expanded Bare Light | 440×1600 | 220×800 | 0 | 6.77 | 92.5% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_expanded_bare_light.png` |
| NSH-1 | Expanded Shapes Dark | 440×1600 | 220×800 | 0 | 9.03 | 88.0% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_expanded_shapes_dark.png` |
| NSH-1 | Expanded Shapes Light | 440×1600 | 220×800 | 0 | 7.21 | 90.5% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_expanded_shapes_light.png` |
| NSH-1 | Collapsed Bare Dark | 128×1600 | 64×800 | 0 | 5.40 | 90.3% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_collapsed_bare_dark.png` |
| NSH-1 | Collapsed Bare Light | 128×1600 | 64×800 | 0 | 5.16 | 93.5% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_collapsed_bare_light.png` |
| NSH-1 | Collapsed Shapes Dark | 128×1600 | 64×800 | 0 | 10.47 | 82.9% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_collapsed_shapes_dark.png` |
| NSH-1 | Collapsed Shapes Light | 128×1600 | 64×800 | 0 | 6.76 | 86.5% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh1_collapsed_shapes_light.png` |
| NSH-1 | Expressive 4 态（展开/收起 × 暗/亮） | MISSING | 220×800 / 64×800 | SKIP | — | — | 缺 Flutter 基线 |
| NSH-2 | Bubbles Energy Dark | 720×1520 | 360×760 | 0 | 13.72 | 87.6% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh2_bubbles_energy_dark.png` |
| NSH-2 | Bubbles Energy Light | 720×1520 | 360×760 | 0 | 182.60 | 0.3% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh2_bubbles_energy_light.png` |
| NSH-6 | Local Ranking Dark | 1200×360 | 600×180 | 0 | 31.97 | 11.8% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh6_local_ranking_dark.png` |
| NSH-6 | Local Ranking Light | 1200×360 | 600×180 | 0 | 33.81 | 66.7% | `nsh/migration/screenshots/compare_r237v_nsh12/nsh6_local_ranking_light.png` |
| NSH-7 | Tag Article Dark | MISSING | 540×380 | SKIP | — | — | 缺 Flutter 基线 |
| NSH-7 | Tag Article Light | MISSING | 540×380 | SKIP | — | — | 缺 Flutter 基线 |

## 4. 关键视觉根因（已开图确认）

1. **`NSH-2` Light 回归（`MAE=182.60`, `0.3%`）**：`nsh2_bubbles_energy_light.png` 左图为浅色 Flutter 基线，右图 NSH 实际渲染为深色主题（`#111318` 背景），说明 `BubblesShowcase` 亮色切换路径当前未生效。
2. **`NSH-6` Dark 回归（`MAE=31.97`, `11.8%`）**：`nsh6_local_ranking_dark.png` NSH 端背景变成纯黑 `#000000`、`暂停` 按钮变为白底黑字 `nsh-m3 Button`、底部工具栏与旧基线纵向错位约 16–20px，`筛选 (2)` 芯片配色与图标也与 Flutter 不一致。
3. **`NSH-1` 截图未刷新**：因 `SidebarShowcase.test.tsx` 在第 27 行（`"Ptilo ★"` vs `"Ptilo"`）提前失败，本轮未产出新截图，8 组 Energy 对比结果与 R228 相同。
4. **DPR 偏差仍存**：所有 NSH 截图均为 1x 逻辑像素（如 `220×800`, `360×760`, `600×180`），Flutter 基线为 2x Retina（`440×1600`, `720×1520`, `1200×360`）。

## 5. 剩余步骤（交由对应归属组与 coordinator）

1. `NSH-1` (`@group-a`)：对齐 `SidebarShowcase.test.tsx` 对 `"Ptilo ★"` / `"Ptilo"` 的断言；把 `R32` 中的 `M3.theme` 改为纯单测或无 `--target` 执行；补采 Expressive 4 态 Flutter 基线。
2. `NSH-2` (`@group-b`)：修复 `BubblesShowcase` 亮色模式未生效回归（`MAE=182.60` → 浅色背景）、消除 `切换到 Re:Zero 第八章` 重复匹配与 `R32` 断言失败。
3. `NSH-6` (`@group-ranking`)：修复 `筛选` / `筛选 (2)` 断言失败与纯黑背景/白底按钮主题偏差，补采真实导入 Dart 44px 基线。
4. `NSH-7` (`@group-tag-article`)：将 `PtiloSpotlightArticleCard` 传入 `Badge` 的 4 处 hex 替换为合法 `ColorRole` token 消除 warning，补采真实 Flutter 卡片基线。
5. 全局：解决 NSH 1x vs Flutter 2x Retina DPR 一致性后重跑 `NSH-12`，再评估是否更新 `ledger` 为 `VERIFIED`。
