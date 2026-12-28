# Handoff: [V28-NSH40-FOLLOWCOLOR-R10] 清理 PtiloFollowingPage.tsx 硬编码颜色与绿色色值

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-FOLLOWCOLOR-R10`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（9 处硬编码背景/边框/绿色标签色已全部替换为主题语义角色并校验字段存在于 `VenireResolvedColors` / `VENIRE_EXPRESSIVE_SURFACES`；本机沙箱仍受离线 `crates.io` 索引缺少 `libc` 阻塞，请在宿主环境复跑 `nsh check --offline`）

## 1. 修改文件（严格遵守写域）
- 仅修改：`nsh/workbench/pages/PtiloFollowingPage.tsx`（共 10 处精确变更：1 处新增 hook + 9 处色值替换）
  1. `FollowingArtworkCard` 内（位于 `<VenireExpressiveThemeProvider>` 子树中）：
     - 新增 `const theme = useVenireExpressiveTheme();`
     - L401：`fillColor={props.isDark ? "#232820" : "#DFE5D8"}` → `fillColor={theme().colors.surfaceContainerHigh}`
     - L465（tag pill 背景）：`rgba(49,78,25,0.82)` → `theme().colors.primaryContainer`
     - L467（tag pill 文字）：`#C9EEA7` → `theme().colors.onPrimaryContainer`
     - L480（artist pill 背景）：`rgba(49,78,25,0.78)` → `theme().colors.primaryContainer`
     - L485（artist pill 文字）：`#E8F5DA` → `theme().colors.onPrimaryContainer`
  2. 推荐画师卡片（与 `<VenireExpressiveThemeProvider>` 同作用域，使用已校验的 `pal()` 字段避免跨 Provider 读取父上下文或类型错误）：
     - L1419：`fillColor={isDark() ? "#191C16" : pal().surfaceContainer}` → `fillColor={pal().surfaceContainer}`
     - L1420：`borderColor={isDark() ? "#2A2F26" : pal().outlineHairline}` → `borderColor={pal().outlineHairline}`
     - L1456：`fillColor={isDark() ? "#262C22" : "#D6DDD0"}` → `fillColor={pal().surfaceHigh}`
     - L1470：`fillColor={isDark() ? "#2E3529" : "#CBD3C4"}` → `fillColor={pal().surfaceHighest}`
  3. 保留项（有意设计的暗色封面 scrim 叠加层，仅剩 5 行）：
     - L450–L451：`rgba(17,20,14,0.82)` / `rgba(25,29,22,0.78)`（底部渐变遮罩）
     - L456：`#F2F3EE`（暗底遮罩上的作品标题）
     - L493：`#FFB4AB`（暗底遮罩上的收藏数）
     - L506：`props.bookmarked ? "#FF6B8A" : "#E2E3D8"`（暗底遮罩上的心形图标）
- 新增只追加 handoff：
  - `nsh/migration/handoffs/20261228-2152_group-polish-audit-to-coordinator_nsh40-followcolor-r10.md`
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证与退出码
1. 核对 `VenireResolvedColors` / `VENIRE_EXPRESSIVE_SURFACES` 字段 + 扫描硬编码色：`exit_code = 0`（确认 `pal()` 表面容器字段为 `surfaceHigh` / `surfaceHighest` 而非 `surfaceContainerHigh` / `surfaceContainerHighest`，`theme().colors` 含 `surfaceContainerHigh` / `primaryContainer` / `onPrimaryContainer`）
2. 精准替换并复核剩余硬编码颜色（Python）：`exit_code = 0`（`REPLACED_OK total=10`，仅剩 5 行暗色 scrim 叠加层）

## 3. 剩余步骤
- 请在宿主环境复跑 `cd nsh/workbench && nsh check --offline` 确认保持 **0 errors, 0 warnings**，并按需复核亮/暗双主题截图对比度。
