# Handoff: [V28-R61-NSH67-DETAIL-DYNAMIC-COLOR] 详情页全子模块动态取色与 AMOLED 纯黑分支审计收口

- **Task**: `NSH-67` (`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`)
- **Round**: `R61`
- **From**: `worker (gemini-nsh-dispatch)`
- **To**: `coordinator`
- **Commit**: 未执行 `git commit`（遵守任务约束）
- **Status**: `CODE_READY / CHECK_IN_PROGRESS`（源码清理、AMOLED 补齐与快照单测已完成；`nsh check --offline` 与 `nsh test --offline` 后台编译 Rust crate 尚未返回最终退出码，未标为 `VERIFIED`）

## 1. 审计结论（核心 5 子模块 + `detail_real/`）

### 1.1 `nsh/packages/venire-ui/src/components/detail/`（目标 5 子模块）
- **IdentityCard** (`VenireDetailIdentityActionCard.tsx`): 已接入 `useVenireExpressiveTheme()` + `detailSchemeFromExpressiveColors()`，硬编码 hex/rgb = `0`。
- **TagGroups** (`PtiloDetailTagGroups.tsx`): 已接入 `useVenireExpressiveTheme()`，硬编码 hex/rgb = `0`。
- **Comments** (`PtiloDetailCommentsAndSwipe.tsx`, `ptilo_detail_comments_pane.tsx`): 已接入 `useVenireExpressiveTheme()`，硬编码 hex/rgb = `0`。
- **ThumbnailDockPill** (`VenireDetailThumbnailDockPill.tsx`): 已接入 `useVenireExpressiveTheme()` + `detailSchemeFromExpressiveColors()` + `getDetailThumbnailFallbackTints()`，硬编码 hex/rgb = `0`。
- **ActionBar** (`ptilo_action_controls.tsx`, `PtiloImageDetailPage.tsx`): 已接入 `useVenireExpressiveTheme()` + `detailSchemeFromExpressiveColors()`，硬编码 hex/rgb = `0`。

### 1.2 发现并修复的真实缺口
1. **`detail/detail_tokens.ts`**:
   - 新增 `applyDetailAmoledOverride(scheme, isDark, amoledBlack)`，在 `isDark && amoledBlack` 时统一覆写 `surface` / `surfaceContainerLowest` -> `#000000`、`surfaceContainerLow` -> `#0A0C0E`，保留其他语义色不变。
   - `detailSchemeFromExpressiveColors(colors, isDark, amoledBlack = false)` 复用该函数。
2. **`detail/PtiloImageDetailPage.tsx`**:
   - 在 `PtiloImageDetailPageProps` 新增可选 `amoledBlack?: boolean`，在隔离 `VenireExpressiveThemeProvider` 分支中透传。
3. **`detail/VenireDetailBentoSurface.tsx` & `detail/VenireDetailTagChip.tsx`**:
   - 即使调用方显式传入 `palette="ptilo_sage"`，也统一通过 `applyDetailAmoledOverride()` 保留 AMOLED 纯黑表面覆写，且组件内零硬编码 `#000000` / `#0A0C0E`。
4. **`detail_real/*.tsx` 全部 6 个文件**（原全部缺失 `useVenireExpressiveTheme()` 并回退静态 `getDetailScheme(isDark, "calm_m3e", "ptilo_sage")`）:
   - `PtiloRealDetailCommentsAndStats.tsx`（2 处 scheme 解析）
   - `PtiloRealDetailIdentityCard.tsx`（1 处）
   - `PtiloRealDetailPreviewCards.tsx`（3 处 + 清理 10 个硬编码 hex：`fallbackPalette` 8 色 + 2× `#FFFFFF`，及 2 处 `rgba(17, 20, 14, 0.72)`，全部改为 `scheme()` 动态语义 token）
   - `PtiloRealDetailTagsCard.tsx`（1 处）
   - `PtiloRealDetailTopToolbar.tsx`（1 处）
   - `PtiloRealDetailWorkspace.tsx`（1 处）

## 2. 新增主题快照单元测试
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailDynamicColor.test.tsx`（覆盖）：
  - `ptiloSage` dark vs light 表面与主色区分
  - `energy` dark vs light 中性灰度表面与 `primary === onSurface`
  - `amoledBlack: true` 在 dark 模式下强制 `#000000` / `#0A0C0E`，在 light 模式下不误触纯黑
  - `customSeedColor: "#3E5BA9"` 动态种子透传到 `detailSchemeFromExpressiveColors`
  - `applyDetailAmoledOverride` 保留非表面语义色、`getDetailThumbnailFallbackTints` 纯 token 派生
  - 5 大核心子模块与 `detail_real` 预览卡导出函数体不含 6 位硬编码 hex

## 3. 验证状态与命令记录
- `/Users/glow/.local/zeron-cli/zeron status` -> exit `0`（`Engine: running (pid 47117)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654`）。
- 复核扫描 `detail/` + `detail_real/`：除 `detail/detail_tokens.ts` 集中调色板定义外，所有 `.tsx` 业务组件硬编码 hex/rgba 清零（注：`detail/PtiloDetailDynamicColor.test.tsx` 为断言测试文件）。
- `nsh check --offline`（`cwd: nsh/workbench`，`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target`）：已通过 `venire-novel-nshm` (3m 47s)、`venire-ptilo-native` (1.6s)、`venire-skwir-native` (4.4s)、`venire-state-nshm` (33.9s)，当前仍在检查 `venire-wulfperl-native`。
- `nsh test --offline DetailParityShowcase.test.tsx DetailRealShowcase.test.tsx DetailShowcase.test.tsx`（`cwd: nsh/workbench`）：后台排队构建 6 个 Rust crate 中。
- `nsh test` 对 `../packages/venire-ui/src/components/detail/PtiloDetailDynamicColor.test.tsx` 直接调用报 `no app around it (an App.tsx or nsh.json)`，需从 `nsh/workbench` 引入或待 `packages/venire-ui` 挂载 `nsh` test harness 后独立执行。
- 本轮未执行新的四联图截图对比（未跑 `compare_parity.py`），故 `NSH-67` 不可标为 `VERIFIED`。

## 4. 未决与后续建议
- 等待 `nsh check --offline` 与 `Detail*Showcase.test.tsx` 完成并确认 exit `0`。
- 如需让 `PtiloDetailDynamicColor.test.tsx` 被 `nsh test` 直接发现运行，建议由 `coordinator` 在 `nsh/workbench` 增加薄转发测试入口或在 `venire-ui` 运行测试配置中统一挂载。
- 本轮修改未触碰 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`。
