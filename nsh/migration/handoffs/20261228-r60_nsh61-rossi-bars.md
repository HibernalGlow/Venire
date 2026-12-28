# 【V28-R60-NSH61-ROSSI-TOPBOTTOM-TEST】Rossi 顶栏/底栏零硬编码色核查与暗/亮/Energy 契约单测

- **日期**：2026-12-28
- **关联任务卡**：`NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`）
- **前置依赖**：`NSH-60`
- **前序交接**：
  - `nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
  - `nsh/migration/handoffs/20261228-r53_neon-nsh61-reader-impl.md`
  - `nsh/migration/handoffs/20261228-r56_nsh61-reader-preload.md`
- **交接方**：`worker (r60)` → `coordinator`
- **结论状态**：`PARTIAL`（`RossiReaderTopBar.tsx` / `RossiReaderBottomBar.tsx` 已核查零硬编码纯黑/旧绿/色值字面量，暗/亮/Energy 契约单测 `15/15` + 回归 `13/13` 全部通过；因 Zeron IPC `127.0.0.1:27654` 未监听、当前沙箱环境下 `cargo` 与 `/Users/glow/.local/bin/nsh` 不可访问、且缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，未执行 `nsh check --offline` 与四联图对比，**未**标为 `VERIFIED`）
- **边界声明**：仅新增 `nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts` 与本 handoff 文件；未修改 `RossiReaderTopBar.tsx`、`RossiReaderBottomBar.tsx`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 核查结果（`RossiReaderTopBar.tsx` 与 `RossiReaderBottomBar.tsx`）

| 文件 | 行数 | 硬编码色值 (`#hex`/`rgb`/`hsl`/`0xFF`) | 纯黑/纯白/旧绿字面量 | `numberOfLines` / `<svg` | 主题绑定方式 |
| --- | ---: | ---: | ---: | ---: | --- |
| `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx` | 422 | 0 | 0 | 0 / 0 | `useVenireExpressiveTheme()` + `nsh-m3` 语义角色（`surfaceContainerHigh` / `surfaceContainerHighest` / `onSurface` / `onSurfaceVariant` / `primary`） |
| `nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx` | 252 | 0 | 0 | 0 / 0 | `useVenireExpressiveTheme()` + `nsh-m3` 语义角色（`surfaceContainerHigh` / `surfaceContainerLowest` / `primary` / `primaryContainer` / `onPrimaryContainer` / `outlineVariant` / `onSurface` / `onSurfaceVariant` / `onSecondaryContainer`） |

结论：两个组件源码均无需修改，已满足零硬编码纯黑/旧绿与 `nsh-m3 0.3.3` + `useVenireExpressiveTheme()` 复用要求，且 `RossiReaderBottomBar.tsx` 保留 `Math.max(10, props.safeAreaBottom ?? 0)` 安全区下边距。

## 2. 新增单测文件

- `nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts`（265 行，15 个用例）：
  1. **静态零硬编码色与规范审计（4 例）**：校验零 `#hex`/`rgb`/`rgba`/`hsl`/`0xFF`、零纯黑/纯白/旧绿类名或命名色/旧苔青色值、零 `numberOfLines` / `<svg`、绑定 `useVenireExpressiveTheme()` 与 `nsh-m3/icons/rounded` 及核心 `nsh-m3` 组件。
  2. **语义颜色角色契约（4 例）**：校验所有 `Card containerColor`、`<Icon color=...>`（含静态与三元分支）、`theme().colors.*` 均落在允许的 M3 语义角色集合内，并校验底栏缩略图激活/非激活态与 `safeAreaBottom` 保护。
  3. **暗 / 亮 / Energy 主题令牌对比度与分层契约（5 例）**：基于 `nsh/packages/venire-ui/src/tokens/venire_theme.ts` 校验：
     - `calm_m3e` 暗色：画布非纯黑（`#11140E`），悬浮栏 `surfaceHigh` / `surfaceHighest` 与画布严格分层，文字对比度 `>= 4.5:1`。
     - `calm_m3e` 亮色：悬浮栏 `surfaceHigh` / `surfaceHighest` 与画布分层，文字对比度 `>= 4.5:1`。
     - `Energy` 暗/亮色：画布分别为 `#000000` / `#FFFFFF`，悬浮栏与 tonal 面板保持中性灰度（通道差 `<= 12`，`neutralInk` 通道差 `<= 8`，无旧绿偏色泄漏），文字对比度 `>= 4.5:1`。
     - `VENIRE_CALM_SEEDS` 中 `ptiloSage` 与 `energyBlue` 互斥且均未硬编码泄漏进两个 TSX 文件。
  4. **响应式断点回归（2 例）**：顶栏移动双行/桌面分栏/单行阈值，底栏宽度夹紧曲线与紧凑/桌面缩略图条高度。

## 3. 实跑命令与结果

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| 静态硬编码色核查 | `grep -rnE "#[0-9a-fA-F]{3,8}\b\|rgb\(\|rgba\(\|hsl\(\|hsla\(\|bg-black\|text-black\|bg-white\|text-white\|bg-green\|text-green\|'black'\|\"black\"\|'white'\|\"white\"\|5D7A44\|3F552F\|numberOfLines\|<svg" nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx` | `0` | `ZERO_MATCHES` |
| 契约单测 + 既有回归 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`28 pass, 0 fail, 195 expect() calls`**（`26.73s`） |
| `nsh` / `cargo` 探测 | `ls -la /Users/glow/.local/bin/nsh /Users/glow/.cargo/bin/cargo /Users/glow/.nsh/bin/` | `0` | `cargo`: `No such file or directory`；`nsh` 与 `.nsh/bin`: `Operation not permitted`（沙箱限制） |

**四联图与视觉 Parity**：
- 原图 / 四联图路径：无（缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图与活跃 Zeron IPC）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

## 4. 阻塞项与剩余步骤

1. 在宿主机恢复 `cargo`、`nsh` CLI 与 Zeron IPC 后补跑：
   ```bash
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   cd nsh/workbench && nsh check --offline
   nsh test nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx
   ```
2. 采集真实 Flutter 与 NSH 桌面/移动、暗/亮/Energy 主题下 Rossi 顶栏与底栏同尺寸原图，使用 `nsh/migration/tools/compare_parity.py` 生成四联图并验证 `Match(<=12) >= 95%` 后再升级为 `VERIFIED`。
