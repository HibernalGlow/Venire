# Handoff: `[V29-R238D-HEL-NSH-2]` — Group B `SidebarWorkspaceBubbles` 真实基线复核与验收

- **日期**: 2026-12-31
- **任务标记**: `[V29-R238D-HEL-NSH-2]`
- **Backlog 卡片**: `NSH-2`（`ordinal: 2000`, `dependencies: []`, `assignee: @group-b`, `milestone: m-0`, `priority: high`）
- **状态**: **`PARTIAL` / `In Progress`（不得标 `VERIFIED`）**
- **阻塞原因**:
  1. `client:run_command` 沙盒无法访问 `/Users/glow/.rustup` 与 `/Users/glow/.cargo`（`Operation not permitted` / `cargo metadata: No such file or directory`），导致 `nsh test --target macos --offline` 无法在当前沙盒内执行。
  2. `zeron status` 显示 `Engine: running (pid 695)` 但 `IPC: not listening on 127.0.0.1:27654`；非 Zeron 会话下 `zeron tool list` 报错缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL`。
  3. 隔离基线 Dark 四联图 `Match(<=12)=94.5%`（低于 `95%` 阈值）；Flutter 原图 `flutter/sidebar_bubbles_real_{dark,light}.png` 为 `de9ee5c9`（修复 `VenireInteractiveSurface` 双层边框叠加）之前的旧基线。
  4. `nsh/migration/screenshots/group_b_bubbles_real/nsh/real_bubbles_popover_light.png` 尚不存在（仅存在 `real_bubbles_popover_dark.png`，2026-12-30）。

## 1. 主题接入审计（未改源码）

- 核对范围：`nsh/packages/venire-ui/src/components/bubbles/`、`nsh/workbench/BubblesShowcase.tsx`、`flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart`。
- `nsh/workbench/nsh.json` 已锁定 `"nsh-m3": "0.3.3"`。
- `nsh/packages/venire-ui/src/components/bubbles/` 内零 `#000000` / `black` 硬编码背景字面量。
- `VenireSidebarWorkspaceBubbles.tsx` 通过 `getBubbleScheme(props.isDark(), props.themeMode?.() ?? "calm_m3e", expressive().colors)` 与 `backgroundColor: props.translucent ? "transparent" : scheme().surfaceContainerLow` 接入动态主题。
- `VenireBubbleInlineEntry.tsx` 使用 `lerpHex(s.surfaceContainerHigh, s.primaryContainer, t)`（非半透明）或 `hexWithAlpha(s.onSurface / s.primary, ...)`（半透明），选中态单层边框 `VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`。
- `BubblesShowcase.tsx` 根节点已包裹 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`。
- 因此本轮未对 `bubbles/` 或 `BubblesShowcase.tsx` 做冗余源码改动，也未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。

## 2. 命令与退出码

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`, `Mode: synced` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | 非 `0` | 缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx` | `1` | 沙盒拒访 `/Users/glow/.rustup`（`Operation not permitted`）且找不到 `/Users/glow/.cargo/bin/cargo` |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（5 组） | `0` | 全部生成成功（见下表） |

## 3. 四联图产物与 MAE / Match(<=12)

根目录：`nsh/migration/screenshots/group_b_bubbles_real/`

| 场景 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) | 达标(>=95%) |
| --- | --- | --- | --- | ---: | ---: | --- |
| Sidebar Bubbles Dark | `flutter/sidebar_bubbles_real_dark.png` | `nsh/sidebar_bubbles_isolated_dark.png` | `compare/r238d_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` | 否（差 0.5pp） |
| Sidebar Bubbles Light | `flutter/sidebar_bubbles_real_light.png` | `nsh/sidebar_bubbles_isolated_light.png` | `compare/r238d_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` | 是 |
| Floating Island Rail Dark | `flutter/floating_island_rail_dark.png` | `nsh/floating_island_rail_dark.png` | `compare/r238d_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` | 是 |
| Sidebar Bottom Sage Dark | `flutter/sidebar_bottom_sage_dark.png` | `nsh/sidebar_bottom_sage_dark.png` | `compare/r238d_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` | 是 |
| Ptilo Real Left Rail | `flutter/ptilo_real_left_rail.png` | `nsh/ptilo_real_left_rail.png` | `compare/r238d_ptilo_real_left_rail_4panel.png` | `2.25` | `95.6%` | 是 |

## 4. 差异根因与宿主机待补步骤

- **Dark 隔离基线 `94.5%` 根因**：`r205` 交接已记录 `flutter/sidebar_bubbles_real_{dark,light}.png` 采自 `de9ee5c9`（2026-12-27 22:17）之前，当时 Flutter `VenireInteractiveSurface` 双层叠加 `side (alpha=0.35)`（等效 `alpha_eff=0.5775`），而 NSH 侧为单层 `0.35`。
- **宿主机补跑命令（用于关闭 AC #2 并复核能否升 `VERIFIED`）**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx
  ```
  - 补跑 `RealBubblesPopover.test.tsx`（如有对应 Light 场景）产出 `real_bubbles_popover_light.png`。
  - 基于 `de9ee5c9` 之后的 Flutter 重采 `flutter/sidebar_bubbles_real_{dark,light}.png`，再用 `compare_parity.py` 重新生成 Dark/Light 四联图并确认双端均 `>=95%`。
  - 仅在测试通过且 Dark/Light 均 `>=95%` 后，再由 coordinator 合入 ledger 并更新 `NSH-2` 为 `VERIFIED`。

任务唯一标记：`[V29-R238D-HEL-NSH-2]`
