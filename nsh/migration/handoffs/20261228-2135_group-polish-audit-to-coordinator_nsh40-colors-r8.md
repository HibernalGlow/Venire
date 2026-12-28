# Handoff: [V28-NSH40-COLORS-R8] 清理 PtiloLibraryPage 与 PtiloMePage 硬编码对比度颜色

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-COLORS-R8`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（2 个目标页面中影响亮/暗主题对比度的硬编码文字/背景/边框色已全部替换为 `theme().colors.*` / `scheme.outlineVariant`；本机沙箱仍受离线 `crates.io` 缺少 `libc` 阻塞，请在宿主环境复跑 `nsh check --offline`）

## 1. 修改文件（严格遵守写域）
仅修改以下 2 个页面文件：
1. `nsh/workbench/pages/PtiloLibraryPage.tsx`（共替换 **27** 处，保持全部 props 与暗色 scrim 叠加层兼容）
   - 卡片边框（L394–L395）：`#5CD6C8` / `#2B2E26` → `theme().colors.tertiary` / `theme().colors.outlineVariant`
   - 左侧导航栏（L838, L840）：`#11140E/#F3F5EA`、`#20241C/#DFE2D6` → `theme().colors.surfaceContainerLow`、`theme().colors.outlineVariant`
   - 页面根背景（L1614）：`#11140E/#F9FAEF` → `theme().colors.background`
   - 标题与主文字（L901, L919, L943, L1350, L1380, L1471, L1534）：`#E2E3D8/#1A1C16` → `theme().colors.onSurface`
   - 次级文字与图标（L949, L993, L1033, L1037）：→ `theme().colors.onSurfaceVariant`
   - 浅色模式下低对比/不可读的恒定浅灰文字与图标（L1237, L1238, L1353, L1390, L1455, L1474, L1478, L1531, L1537, L1590）：`#6D7364`/`#C4C8BA`/`#A4AA9A`/`#9EA494`/`#9BA192`/`#7F8776`/`#9AA090` → `theme().colors.onSurfaceVariant`
   - `secondaryContainer` 提示条文字（L1197, L1629）：`#DDEAC9/#1A290D` → `theme().colors.onSecondaryContainer`
   - 保留项（有意设计的暗色遮罩/暗底占位）：`CARD_FALLBACK_TONES`（L305–L310）、暗色渐变 scrim 上的媒体卡片叠加文字/图标（L501–L556）、暗底文件夹占位图标（L1347）及暗底历史网格卡片（L1496, L1499）。
2. `nsh/workbench/pages/PtiloMePage.tsx`（共替换 **5** 处）
   - 删除硬编码常量 `FLUTTER_HAIRLINE_DARK = "#262921"`（原 L213）
   - 将 L236、L348、L994、L1368 的 `isDark() ? FLUTTER_HAIRLINE_DARK : s().outlineVariant` / `dark ? FLUTTER_HAIRLINE_DARK : scheme.outlineVariant` 统一改为 `scheme.outlineVariant` / `s().outlineVariant`
   - 保留项：`ME_FALLBACK_GRADIENTS` 装饰渐变底色（L206–L209）。

新增只追加 handoff：
- `nsh/migration/handoffs/20261228-2135_group-polish-audit-to-coordinator_nsh40-colors-r8.md`

未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证命令与退出码
1. 硬编码 hex/rgba 扫描（Python）：`exit_code = 0`（`PtiloLibraryPage.tsx` 49 行、`PtiloMePage.tsx` 5 行）
2. 精确替换与断言校验（Python）：`exit_code = 0`
   - `PtiloLibraryPage.tsx`: `replaced 27 occurrences`
   - `PtiloMePage.tsx`: `replaced 5 occurrences (removed constant + 4 usages)`，`FLUTTER_HAIRLINE_DARK` 断言剩余 0
3. 替换后 `theme()` 引用与剩余 hex 核对：`exit_code = 0`
4. `git diff --stat -- nsh/workbench/pages/PtiloLibraryPage.tsx nsh/workbench/pages/PtiloMePage.tsx`：`exit_code = 0`（两文件均为工作区新增/未跟踪或无 HEAD 基准 diff 输出）

## 3. 剩余步骤
- 请在宿主环境复跑 `cd nsh/workbench && nsh check --offline` 确认本轮替换保持 **0 errors, 0 warnings**，并按需复核亮/暗双主题截图对比度。
