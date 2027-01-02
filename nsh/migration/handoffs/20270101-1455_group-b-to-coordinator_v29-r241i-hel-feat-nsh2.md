# Handoff: `[V29-R241I-HEL-FEAT-NSH2]` — Group B `SidebarWorkspaceBubbles` 真实基线复核与验收

- **日期**: 2027-01-01
- **任务标记**: `[V29-R241I-HEL-FEAT-NSH2]`
- **Backlog 卡片**: `NSH-2`（`ordinal: 2000`, `dependencies: []`, `assignee: @group-b`, `milestone: m-0`, `priority: high`）
- **状态**: **`PARTIAL` / `In Progress`（严禁标 `VERIFIED`）**
- **变更范围**: 仅追加本交接文件与 `r241i` 五组四联图产物；未修改任何源码、未触碰共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未触碰 Telegram/Quill。

## 1. 环境与磁盘状态

| 检查项 | 命令 | 退出码 | 实测输出 |
| --- | --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow` | `0` | `/System/Volumes/Data`: `460Gi` total, `420Gi` used, **`10Gi` avail** (`98%` capacity; 非 `<1Gi` 磁盘满) |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`, `Mode: synced` |
| Zeron 执行 | `zeron tool call run_command --stdin` | `1` | `Error: HTTP 403: bearer token belongs to a different agent process` |
| Paseo 备援 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0` (shell stderr) | `Operation not permitted`（沙箱阻断访问 `/Users/glow/.local/paseo-cli/`） |
| NSH 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`；`/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted` |
| Flutter | `which flutter` | `0` | `/opt/homebrew/bin/flutter` |

## 2. 本轮实测命令与退出码

| 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `git -C Venire log -3 --format='%ci %h %s' -- flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart` | `0` | 确认 `2026-12-27 22:17:18 +0800 de9ee5c9 fix(design-system): 修复 VenireInteractiveSurface 双层边框叠画并对齐热区` 已在工作树 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx` | `0` (CLI error output) | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesRealParity.test.tsx`（在 `group_b_bubbles_real/`） | `0` (test failed) | `open("./BubblesRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `2` | 沙箱无 DNS（`Failed to fetch: https://pypi.org/simple/pillow/`） |
| `python3 nsh/migration/tools/compare_parity.py ...`（5 组全量） | `0` | 全部生成成功（见第 3 节） |

## 3. 本轮新产出四联图与 MAE / Match(<=12)

根目录：`nsh/migration/screenshots/group_b_bubbles_real/`

| 场景 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) | 达标(>=95%) |
| --- | --- | --- | --- | ---: | ---: | --- |
| Sidebar Bubbles Isolated Dark | `flutter/sidebar_bubbles_real_dark.png` | `nsh/sidebar_bubbles_isolated_dark.png` | `compare/r241i_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` (`94.45%`) | 否（差 0.55pp） |
| Sidebar Bubbles Isolated Light | `flutter/sidebar_bubbles_real_light.png` | `nsh/sidebar_bubbles_isolated_light.png` | `compare/r241i_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` (`95.55%`) | 是 |
| Floating Island Rail Dark | `flutter/floating_island_rail_dark.png` | `nsh/floating_island_rail_dark.png` | `compare/r241i_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` | 是 |
| Sidebar Bottom Sage Dark | `flutter/sidebar_bottom_sage_dark.png` | `nsh/sidebar_bottom_sage_dark.png` | `compare/r241i_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` | 是 |
| Ptilo Real Left Rail | `flutter/ptilo_real_left_rail.png` | `nsh/ptilo_real_left_rail.png` | `compare/r241i_ptilo_real_left_rail_4panel.png` | `2.25` | `95.6%` | 是 |

## 4. 逐区像素差异根因（基于本轮四联图实测）

对 `sidebar_bubbles_real_{dark,light}.png` vs `sidebar_bubbles_isolated_{dark,light}.png`（`720×600`, `432,000` 像素）逐区统计 `max(|ΔRGB|) > 12`：

| 区域 | Dark 差异像素 / 占比 / MAE | Light 差异像素 / 占比 / MAE | 视觉观察（已看 `r241h` 四联图） |
| --- | --- | --- | --- |
| 展开态顶部标题区 (`y:0..120`) | `3,705` / `6.43%` / `4.45` | `2,922` / `5.07%` / `4.35` | `工作区气泡 (4)` 与 `+1 展开` 字体字重与基线轻微偏移 |
| Card 1 WLOP 选中 (`y:120..265`) | `2,951` / `4.24%` / `3.94` | `2,653` / `3.81%` / `3.91` | Flutter 原图采自 `de9ee5c9` 前（双层 `0.35` 边框叠画） |
| Card 2 Re:Zero (`y:265..400`) | `4,885` / `7.54%` / `7.82` | `4,518` / `6.97%` / `7.25` | **主要差异区**：标题 `Re:Zero 第八章`、副标题 `小说 68%` 基线与字距偏移 + 进度环图标锯齿 |
| Card 3 全局搜索 (`y:400..540`) | `5,364` / `7.98%` / `6.79` | `5,031` / `7.49%` / `6.88` | **主要差异区**：标题/副标题排版基线偏移与关闭按钮 `×` 居中微小偏移 |
| 折叠态窄栏 (`x:480..720`) | `5,886` / `4.09%` / `2.37` | `3,719` / `2.58%` / `2.34` | `WL`/`42` 徽章与 `+1` 胶囊字重/边缘抗锯齿差异 |

## 5. 具体阻塞路径与宿主机接续步骤

因无法在本会话内取得有效 Zeron Bearer Token、访问 Paseo CLI 或启动本地 dev server / `nsh 0.12.0`，**停下等待处理，未做盲改或伪造 `VERIFIED`**：

1. **修复 Zeron / Paseo 执行通道**：提供属于当前代理进程的 Zeron IPC token，或允许宿主机直接执行无沙箱命令（避免 `HTTP 403` 与 `Operation not permitted`）。
2. **对齐 NSH CLI 版本**：升级 `build/nsh/nsh-latest/bin/nsh` 至 `>= 0.12.0`（或使用已安装的 `~/.nsh/bin/nsh`），解决 `nsh-core requires nsh 0.12.0; this is nsh 0.11.1`。
3. **重采 Flutter 基线与 NSH 截图**：
   - 基于 `de9ee5c9` 之后的 Flutter 重采 `flutter/sidebar_bubbles_real_{dark,light}.png`（消除旧版双描边误差）。
   - 宿主机执行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
       nsh test --target macos --offline BubblesShowcase.test.tsx
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_b_bubbles_real
     nsh test --target macos --offline BubblesRealParity.test.tsx
     nsh test --target macos --offline RealBubblesPopover.test.tsx
     ```
   - 针对 Card 2 / Card 3 的文字基线与关闭按钮居中偏差迭代修复至 Dark/Light 均 `Match(<=12) >= 95%`。

任务唯一标记：`[V29-R241I-HEL-FEAT-NSH2]`
