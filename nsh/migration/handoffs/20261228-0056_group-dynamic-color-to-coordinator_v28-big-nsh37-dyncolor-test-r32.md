# `[V28-BIG-NSH37-DYNCOLOR-TEST-R32]` — `NSH-37` 动态色全矩阵自动化单测

- **时间**：2026-12-28T00:56:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：测试文件与任务卡已落盘；受沙盒环境缺少 `nsh` 可执行文件限制，`nsh test --offline DynamicColorMatrix.test.tsx` 待宿主机或 Zeron 执行。

## 1. 新增文件

- `nsh/workbench/DynamicColorMatrix.test.tsx`（共 7 组测试）：
  1. `chrome_tokens` / `settings_tokens` / `detail_tokens` 在 `calm_m3e`、`energy`、`ptiloSage` 深/浅色下全部 `#` 色值满足合法 `#RRGGBB` 格式。
  2. 三模块在 `calm_m3e` / `energy` 深/浅色下满足 WCAG 2.1 对比度护栏：`onSurface/surface >= 4.5`、`onPrimary/primary >= 4.5`、`error/surface >= 3.0`，并覆盖 `onSurfaceVariant` 与 container 前景/背景对比度。
  3. `energy` 模式深/浅色在三模块内无硬编码苔青绿（`#5D7A44`/`#47672E`/`#ACD28B`/`#314E19`/`#C9EEA7`）泄漏，且校验 R30 统一的 `error` token（暗色 `#FF443B` / 亮色 `#BA1A1A`）与 Settings 面板/卡片底色。
  4. `ptiloSage` / `calm_m3e` 在 `chrome` / `settings` / `detail` 与 `detail(ptilo_sage)` 上与 `VENIRE_EXPRESSIVE_SURFACES` 保持一致，并验证 `resolveDetailBentoStyle("hero", ...)` 输出。
  5. `expressive_theme.tsx` 8 预设注册与种子优先级：`customSeedColor > preset (non-system) > systemAccent > ptiloSage`，含非法 hex 兜底。
  6. `amoledBlack: true` 对 `ptiloSage` / `fuyunjian` / `rossiCrimson` / `energy` / 自定义种子 `#7B5EA7` 的暗色纯黑覆写（`surface === "#000000"`、`surfaceContainerLowest === "#000000"`、`surfaceContainerLow === "#0A0C0E"`），且不影响浅色 `surface`。
  7. `expressive_theme.tsx` 在 `calm_m3e`、`fuyunjian`、`rossiCrimson`、`indigoNight`、`energy`、`energy + AMOLED`、`#7B5EA7`、`#C87A19 + AMOLED` 下合法 hex、WCAG 对比度及非苔青绿 `primary` 零泄漏校验。

## 2. 已更新文件

- `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`（追加 R32 进展，维持 `In Progress`）。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
