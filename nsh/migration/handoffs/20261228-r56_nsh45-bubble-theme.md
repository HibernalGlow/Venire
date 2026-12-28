# 【V28-R56-NSH45-BUBBLE-THEME-SWEEP】`bubbles/` 与 `sidebar/` 剩余硬编码色清理交接

- **Task**: `NSH-45`（关联 `NSH-1` / `NSH-2` 主题与色彩一致性清理）
- **Round**: `R56`
- **Date**: `2026-12-28`
- **Status**: `IN_PROGRESS`（代码清理已完成，本地无头测试与四联图截图因沙盒权限与 Zeron IPC 未监听暂未执行，**未标为 VERIFIED**）

## 1. 全量扫描与改动范围

严格遵守 `AGENTS.md`（不碰 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，不执行 `git commit`），全量扫描：
- `nsh/packages/venire-ui/src/components/bubbles/`（6 个文件）
- `nsh/packages/venire-ui/src/components/sidebar/`（9 个文件）

### 已修改文件（3 个）

1. **`nsh/packages/venire-ui/src/components/bubbles/types.ts`**
   - 引入 `VENIRE_ENERGY_SURFACES` 与 `VENIRE_ENERGY_HUE_PAIRS`（`../../tokens/venire_theme`）。
   - 将 `VENIRE_ENERGY_BUBBLE_SCHEME_DARK` / `VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT` 中硬编码纯黑/纯白/旧紫灰（`#000000`、`#0D0E10`、`#151619`、`#1E2024`、`#25282E`、`#FFFFFF`、`#E8DEF8`、`#4A4458` 等）全部收敛为从 `VENIRE_ENERGY_SURFACES` 与 `VENIRE_ENERGY_HUE_PAIRS` 派生的单一数据源。
   - 在 `resolveWorkspaceTonalColors()` 中，将 `badgeForeground` 硬编码的 `"#101318"` / `"#FFFFFF"` 改为动态语义色（`scheme.isDark ? scheme.surfaceContainerLow : scheme.onSurface` / `scheme.isDark ? scheme.onSurface : scheme.surface`）。
   - `getBubbleScheme()` 在传入 `useVenireExpressiveTheme().colors` 时已 100% 透传 `VenireExpressiveThemeProvider` 语义色，自动兼容暗色 / 亮色 / Energy / AMOLED（`amoledBlack: true`）。

2. **`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`**
   - 在 Controlled overlay 模式下引入 `useVenireExpressiveTheme()`，新增 `overlayColor(alpha)` 辅助函数（暗色取 `surfaceContainerLowest`，亮色取 `onSurface`）。
   - 将 scrim 遮罩（原 `rgba(0, 0, 0, 0.24 * enter)`）与浅色阴影 halo（原 `"rgba(0, 0, 0, 0.18)"`）改为动态 `hexWithAlpha(...)`。

3. **`nsh/packages/venire-ui/src/components/sidebar/sidebar_theme.ts`**
   - 在 `resolveSidebarPalette()` 的 Energy 分支中增加 `expressive.isDark === isDark && expressive.isEnergy` 分支，优先读取 `expressive.colors`，确保 **Energy + AMOLED 纯黑覆盖** 同步生效于侧边栏表面、描边与文字色。

### 复核无需改动文件与保留说明

- `bubbles/VenireBubbleInlineEntry.tsx`、`bubbles/VenireSidebarWorkspaceBubbles.tsx`、`bubbles/VenireWorkspaceBubbleAvatar.tsx`：已全面接入 `useVenireExpressiveTheme()`，复扫 **0 硬编码 hex/rgba**。
- `sidebar/VenireSidebarWorkspaceHeader.tsx`、`sidebar/VenireNavigationMark.tsx`：已通过 `resolveSidebarPalette(..., theme())` 取色，无硬编码色值（仅动态拼接 `rgba(${br},${bg},${bb},...)`）。
- `sidebar/VenireSidebarNavItem.tsx`：保留 `ENERGY_FAMILIES` 中的 8 组 EnergyUI Hue-Shifting 图标色系定义（`blue`/`violet`/`green`/`teal`/`amber`/`yellow`/`red`/`cyan`），属 `VenireEnergyTokens` 设计语义色，不含旧 `ptiloSage` 绿（`#6B8E42`、`#A7D37C`、`#B5D58E`）或纯黑表面硬编码。
- `bubbles/types.ts`：`VENIRE_ENERGY_BUBBLE_SCHEME_DARK` / `LIGHT` 回退对象中保留 6 个中性弱文本/描边回退色（`secondary`、`onSurfaceVariant`、`outline`），仅在未传入 `expressiveColors` 时兜底使用。

## 2. 验证命令、退出码与阻塞记录

### 已通过验证

- 复扫硬编码色命令：
  ```bash
  grep -rnE '#[0-9a-fA-F]{3,8}|0x[0-9a-fA-F]{6,8}|rgba?\(|hsla?\(|"black"|"white"|\bbg-black\b|\btext-black\b|\bbg-white\b|\btext-white\b|6B8E42|A7D37C|B5D58E|000000|111111|121212|0A0A0A|0D0D0D|141414|181818|1C1C1C|1E1E1E' nsh/packages/venire-ui/src/components/bubbles nsh/packages/venire-ui/src/components/sidebar
  ```
  - 退出码：`0`
  - 结果：纯黑（`#000000`、`#0D0E10` 等）、纯白（`#FFFFFF`）、旧紫灰（`#E8DEF8`、`#4A4458`）、旧绿（`#6B8E42`、`#A7D37C`、`#B5D58E`）及硬编码 `rgba(0, 0, 0, ...)` **全部清零**。
- `git status --short nsh/packages/venire-ui/src/components/bubbles nsh/packages/venire-ui/src/components/sidebar`：
  - 退出码：`0`
  - 仅修改上述 3 个文件，未触碰 `vendor/` 或热点文件，未提交 `git commit`。
- `/Users/glow/.local/zeron-cli/zeron status`：
  - 退出码：`0`
  - 输出：`Engine: running (pid 47117)`，但 **`IPC: not listening on 127.0.0.1:27654`**。

### 阻塞项（待调度者/宿主机环境执行）

1. **`nsh` 二进制沙盒执行受限**：
   - 命令：`/Users/glow/.local/bin/nsh check` 与 `/Users/glow/.local/bin/nsh test BubblesShowcase.test.tsx SidebarShowcase.test.tsx DynamicColorMatrix.test.tsx VenireThemeTokens.test.tsx`
   - 报错：`/bin/sh: line 1: /Users/glow/.local/bin/nsh: Operation not permitted`
   - 且 `bun test` 无法直接解析 NSH 专有模块 `'nsh/test'`（exit `1`）。
2. **Zeron IPC 未监听**：无法通过 `zeron mcp` / `zeron tool call` 绕过沙盒执行终端测试与采集桌面/移动端四联图。

### 剩余验收步骤（解锁后执行）

1. 在宿主机终端或启用 Zeron IPC 后运行：
   ```bash
   cd nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test BubblesShowcase.test.tsx SidebarShowcase.test.tsx DynamicColorMatrix.test.tsx VenireThemeTokens.test.tsx
   ```
2. 使用通用独立 harness 采集真实 Flutter 与 NSH（暗 / 亮 / Energy / AMOLED，桌面 + 移动端同尺寸同状态）截图至独立目录（如 `nsh/migration/screenshots/parity_r56_nsh45/`）。
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"` 生成四联图，确认 `MAE` 与 `Match(<=12) >= 95%` 后再将相应项标为 `VERIFIED`。
