# [V29-R238D-HEL-NSH-4] Group F `DetailParityShowcase` 主题回退根因修复与基线四联图审计

- **任务标记**：`V29-R238D-HEL-NSH-4`
- **卡片**：`NSH-4`（`backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`，`ordinal: 4000`）
- **来源**：`group-f`
- **目标**：`coordinator`
- **日期**：`2026-12-31`
- **状态**：`PARTIAL`（**未宣称 VERIFIED**：本机沙箱无法执行 `cargo`/`nsh test`，尚未采集修复后的新 NSH 截图与 ≥95% 复测结果）

## 1. 根因定位（Real-App Baseline vs 当前 NSH）

采样 Flutter 基线 `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_*.png`（`preset: fuyunjian`）精确背景色：
- **Energy Dark / Wide Dark**：外背景 `#0F1417`，面板 `#171C1F`
- **Energy Light**：外背景 `#F5FAFD`，面板 `#F0F4F7`

比对当前磁盘上 `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_*.png` 发现核心回退根因：
- `VenireDetailBentoSurface.tsx`、`VenireDetailTagChip.tsx`、`VenireDetailMiniPill` 与 `VenireDetailCollapsePill` 均通过 `useVenireExpressiveTheme()` 读取语义色板；
- 但 `nsh/workbench/DetailParityShowcase.tsx` 未包裹 `<VenireExpressiveThemeProvider>`，导致所有卡片与标签芯片全部回退到 `expressive_theme.tsx` 的 `DEFAULT_FALLBACK_STATE`（**深色 `ptiloSage` 苔青绿**）；
- 因此 `energy_light` 出现「浅色外框 + 深色苔青绿卡片」，`energy_dark` / `wide_dark` 出现「苔青绿卡片而非 `fuyunjian` 青灰蓝卡片」。

## 2. 本轮已落盘修复

- **`nsh/workbench/DetailParityShowcase.tsx`**：
  - 复用 `VenireExpressiveThemeProvider`（底层封装 `nsh-m3@0.3.3` `ThemeProvider`）包裹 `DetailParityContent`，显式指定 `preset="fuyunjian"` 与动态 `appearanceOverride={cur().isDark ? "dark" : "light"}`；
  - 将根视图、外面板、标题、统计与评论色板从 `getDetailScheme(isDark())` 切换为 `detailSchemeFromExpressiveColors(theme().colors, isDark(), theme().amoledBlack)`；
  - 外面板边框改用 `detailHexAlpha(scheme().outlineVariant, 0.28)`，消除硬编码 `rgba(...)`；
  - 未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。

## 3. 本轮验证命令、退出码与四联图指标（修复前现状基线）

### `zeron status`
- 退出码：`0`
- 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`、`Data dir: /Users/glow/.zeron`

### `zeron tool list`
- 退出码：`0`（CLI 输出错误提示）
- 输出：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`

### `nsh test --target macos --offline DetailParityShowcase.test.tsx`
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailParityShowcase.test.tsx`
- 退出码：`1`
- 错误：`error run cargo metadata: No such file or directory (os error 2)`
- 沙箱限制：`ls /Users/glow/.cargo/bin` 返回 `Operation not permitted`，无法在当前沙箱内执行 `cargo` 或通过 `zeron` IPC 代理执行。

### `compare_parity.py`（当前磁盘修复前截图，隔离输出目录）
运行脚本：`nsh/migration/tools/compare_parity.py`（使用内置已装 Pillow 的 Python 3）

| 模式 | 尺寸 | MAE | Match(<=12) | 原图 (Flutter / NSH) | 隔离四联图路径 |
| --- | --- | ---: | ---: | --- | --- |
| Energy Dark（修复前） | 780×1688 | `16.25` | `54.3%` | `flutter_latest/ptilo_detail_real_energy_dark.png` / `nsh_latest/ptilo_detail_real_energy_dark.png` | `nsh/migration/screenshots/r238d_hel_nsh4_detail/compare/ptilo_detail_real_energy_dark_4panel.png` |
| Energy Light（修复前） | 780×1688 | `97.12` | `46.7%` | `flutter_latest/ptilo_detail_real_energy_light.png` / `nsh_latest/ptilo_detail_real_energy_light.png` | `nsh/migration/screenshots/r238d_hel_nsh4_detail/compare/ptilo_detail_real_energy_light_4panel.png` |
| Wide Dark（修复前） | 1800×1360 | `13.73` | `48.3%` | `flutter_latest/ptilo_detail_real_wide_dark.png` / `nsh_latest/ptilo_detail_real_wide_dark.png` | `nsh/migration/screenshots/r238d_hel_nsh4_detail/compare/ptilo_detail_real_wide_dark_4panel.png` |

> 垂直偏移探测：Energy Dark 最优 `dy=+4px`（MAE `15.40` / Match `55.3%`）；Wide Dark 最优 `dy=+2px`（MAE `12.98` / Match `49.0%`）；Energy Light 最优 `dy=0px`（MAE `97.12` / Match `46.7%`，主因是卡片未跟随浅色主题）。

## 4. 剩余待办（交宿主机 / Zeron 会话执行）

1. 在可访问 `/Users/glow/.cargo/bin` 与 `zeron` IPC 的终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailParityShowcase.test.tsx
   ```
2. 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 重新生成三态四联图，输出至 `nsh/migration/screenshots/r238d_hel_nsh4_detail/compare/` 并核验是否全部达到 `Match(<=12) >= 95%`。
3. 如 `DetailParityShowcase.tsx` 使用 `fuyunjian` 后仍存在细微间距/字体偏移（约 2–4px），再针对 `VenireDetailBentoSurface.tsx` 与 `VenireDetailTagChip.tsx` 收敛像素差。
4. 在三态实测均达 `>= 95%` 前，保持 `NSH-4` 状态为 `In Progress` / `PARTIAL`。
