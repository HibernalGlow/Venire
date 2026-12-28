# V28-R61-NSH45-BUBBLES-THEME-TEST Handoff

- **日期**：2026-12-28
- **任务**：`V28-R61-NSH45-BUBBLES-THEME-TEST`（对应任务卡 `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`，ordinal `NSH-45`，状态 `To Do`，依赖 `NSH-43` / `NSH-44`）
- **提交策略**：按要求未执行 `git commit`，未改动 `vendor/`，未改动 `nsh/workbench/App.tsx`（实测 `421` 行，低于 `600` 行目标线）
- **结论状态**：**代码审计与测试扩充已完成；因环境内未找到 `cargo` 导致 `nsh test` 运行阻塞，且现有旧版截图对比度 `Match(<=12)` 低于 `95%`，故暂不标记为 `VERIFIED`**

## 1. 源码审计：`useVenireExpressiveTheme()` 接入与纯黑回退核查

已通过 `grep` 与逐文件审阅核实 `nsh/packages/venire-ui/src/components/bubbles/`、`nsh/packages/venire-ui/src/components/sidebar/`、`nsh/workbench/BubblesShowcase.tsx`、`nsh/workbench/SidebarShowcase.tsx` 与 `nsh/workbench/App.tsx`：

1. **完全接入 `useVenireExpressiveTheme()`**：
   - `VenireSidebarWorkspaceBubbles.tsx:23,94`：调用 `useVenireExpressiveTheme()` 并将 `expressive().colors` 传入 `getBubbleScheme(...)`。
   - `VenireBubbleInlineEntry.tsx:14,66`：调用 `useVenireExpressiveTheme()` 并传入 `getBubbleScheme(...)`。
   - `VenireWorkspaceBubbleAvatar.tsx:13,116`：调用 `useVenireExpressiveTheme()` 并传入 `getBubbleScheme(...)`。
   - `VenireWorkspaceSwitcherPopover.tsx:16,140,370`：在弹窗内容与遮罩层两处均调用 `useVenireExpressiveTheme()`。
   - `sidebar/` 全部 8 个组件（`VenireSidebar.tsx`、`VenireSidebarFooterRow.tsx`、`VenireSidebarGroupHeader.tsx`、`VenireSidebarNavItem.tsx`、`VenireSidebarWorkspaceHeader.tsx`、`VenireSidebarWorkspaceQuickStrip.tsx`、`VenireWorkspaceEmblem.tsx`、`VenireNavigationMark.tsx`）均调用 `useVenireExpressiveTheme()`。
   - `nsh/workbench/App.tsx:307`：在桌面壳层 `<VenireExpressiveThemeProvider>` 内挂载 `<VenireSidebarWorkspaceBubbles>`。
2. **侧边栏底部气泡无纯黑回退（`#000000` / `#000`）**：
   - `grep` 核查 `bubbles/`、`sidebar/`、`BubblesShowcase.tsx`、`SidebarShowcase.tsx` 中硬编码 `#000000` / `#000` 命中 **0 处**。
   - `expressive_theme.tsx` 在 `amoledBlack: true` 时仅将 `surface` / `background` / `surfaceContainerLowest` 设为 `#000000`，而 `surfaceContainerLow` 设为 `#0A0C0E`；`VenireSidebarWorkspaceBubbles` 容器背景直接使用 `scheme().surfaceContainerLow`（非纯黑）。
   - `types.ts` 中 `getBubbleScheme()` 只要传入 `expressiveColors` 即优先调用 `createBubbleSchemeFromExpressiveColors(expressiveColors, isDark)`，不回退到静态表。

## 2. 已扩充的对比度测试

1. **`nsh/workbench/BubblesShowcase.test.tsx`**（新增 `V28-R61` 用例）：
   - 覆盖 5 套主题矩阵：`calm_light`、`calm_dark`、`amoled_dark`、`energy_dark`、`energy_light`。
   - 经 `buildVenireM3ThemeOptions` → `resolveVenireM3ThemeSafe` → `resolveVenireThemeColors` → `getBubbleScheme` 校验：
     - 表达色角色优先于静态回退；
     - `surfaceContainerLow` 与 `surfaceContainerHigh` 均非纯黑（`!== "#000000"` 且 `!== "#000"`）；
     - `amoled_dark` 下 `surface === "#000000"` 且 `surfaceContainerLow === "#0A0C0E"`；
     - `onSurface/surface`、`onSurface/surfaceContainerLow`、`onPrimaryContainer/primaryContainer`、`onSecondaryContainer/secondaryContainer`、`onTertiaryContainer/tertiaryContainer` 全部满足 WCAG AA `>= 4.5:1`。
2. **`nsh/workbench/SidebarShowcase.test.tsx`**（新增 `V28-R61` 用例）：
   - 同 5 套主题矩阵经 `resolveSidebarPalette` 校验：
     - `paneBg`、`surfaceContainer`、`surfaceHigh` 均非纯黑；
     - `onSurface/paneBg`、`onSurface/surfaceContainer`、`onSecondaryContainer/secondaryContainer` 全部满足 WCAG AA `>= 4.5:1`。

## 3. 五套主题 WCAG AA 对比度实测（Python 计算核验）

| 主题 | `onSurface / surface` | `onSurface / surfaceContainerLow` | `onPrimaryContainer / primaryContainer` | `surfaceContainerLow` |
| --- | ---: | ---: | ---: | --- |
| `calm_light` | 16.24:1 | 15.51:1 | 13.31:1 | `#F3F5EA` |
| `calm_dark` | 14.34:1 | 13.17:1 | 7.28:1 | `#1A1D16` |
| `amoled_dark` | 16.21:1 | 15.13:1 | 7.28:1 | `#0A0C0E` |
| `energy_dark` | 18.91:1 | 17.39:1 | 13.66:1 | `#0D0E10` |
| `energy_light` | 17.41:1 | 16.38:1 | 14.34:1 | `#F7F8FA` |

## 4. 命令、退出码与阻塞说明

| 命令 | 退出码 | 结果 / 说明 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 47117`)，mode `synced`，IPC not listening on `127.0.0.1:27654` |
| `nsh test BubblesShowcase.test.tsx SidebarShowcase.test.tsx` | `1` | 阻塞：`error run cargo metadata: No such file or directory (os error 2)`；已排查 `/Users/glow/.cargo/bin/cargo` 与 `/opt/homebrew/bin/cargo` 在当前执行环境均不存在 |
| `python3 nsh/migration/tools/compare_parity.py`（4 组） | `0` | 全部生成成功，见下节 |
| `wc -l nsh/workbench/App.tsx` | `0` | `421` 行（满足 `<= 600` 行目标） |

## 5. 四联图对比产物（`nsh/migration/screenshots/parity_r61_bubbles/`）

独立目录输出，未覆盖并行产物。基于现有 `flutter_latest/` 与 `nsh_latest/` 截图生成：

| 对比项 | 原图路径（Flutter / NSH） | 四联图路径 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| Bubbles Energy Dark | `nsh/migration/screenshots/{flutter_latest,nsh_latest}/venire_bubbles_energy_dark.png` | `nsh/migration/screenshots/parity_r61_bubbles/bubbles_energy_dark_4panel.png` | `4.94` | `91.4%` | `0` |
| Bubbles Energy Light | `nsh/migration/screenshots/{flutter_latest,nsh_latest}/venire_bubbles_energy_light.png` | `nsh/migration/screenshots/parity_r61_bubbles/bubbles_energy_light_4panel.png` | `4.47` | `92.8%` | `0` |
| Sidebar Energy Dark | `nsh/migration/screenshots/{flutter_latest,nsh_latest}/venire_sidebar_energy_dark.png` | `nsh/migration/screenshots/parity_r61_bubbles/sidebar_energy_dark_4panel.png` | `7.20` | `90.2%` | `0` |
| Sidebar Energy Light | `nsh/migration/screenshots/{flutter_latest,nsh_latest}/venire_sidebar_energy_light.png` | `nsh/migration/screenshots/parity_r61_bubbles/sidebar_energy_light_4panel.png` | `6.77` | `92.5%` | `0` |

## 6. 剩余步骤

1. 在具备完整 `cargo` / `rustc` 工具链（`mise` 或系统 Rust）的终端执行：
   `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test BubblesShowcase.test.tsx SidebarShowcase.test.tsx`
2. 若需达到 `VERIFIED`（`>= 95%`）：需在最新同尺寸同主题下重新采集 Bubbles / Sidebar 的 `flutter_latest` 与 `nsh_latest`（并补齐 `amoled_dark` 实机截图），排查现有 `7%–10%` 像素差异（主要集中在抗锯齿/字形渲染与历史基线时间差）。
3. 本任务未执行 `git commit`，待调度者复核合入。
