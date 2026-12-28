# Handoff: `[V28-BIG-NSH42-SAFEAREA-IMPL-R26]` Safe Area 共享辅助函数、5 页重构与独立单测

- **任务 ID**: `NSH-42`（AC #4 推进）
- **承接**: `20261228-0022_group-mobile-to-coordinator_nsh42-safearea-r25.md`
- **日期**: 2026-12-28T00:30-08:00
- **提交状态**: 未执行 `git commit`

## 改动文件清单

1. `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`（234 行）
   - 新增并导出类型 `SafeAreaBottomInput`、`ResolveMobileBottomPaddingOptions`。
   - 新增并导出共享纯函数：
     - `normalizeSafeAreaBottom(safeAreaBottom?: SafeAreaBottomInput): number`
     - `resolveMobileDockBottomOffset(safeAreaBottom?: SafeAreaBottomInput, fallbackBottomInset = MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX): number`
     - `resolveMobileBottomPadding(safeAreaBottom?: SafeAreaBottomInput, options?: ResolveMobileBottomPaddingOptions): number`
   - 组件内 `bottomPad()` 改用 `resolveMobileDockBottomOffset(props.safeAreaBottom, props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX)`。
2. `nsh/packages/venire-ui/src/components/mobile/index.ts`（16 行）
   - 重新导出上述常量、类型与 3 个安全区辅助函数（未触碰 `venire-ui/src/index.ts`）。
3. `nsh/packages/venire-ui/src/components/expressive/VenireFloatingDock.tsx`（147 行）
   - 引入并复用 `normalizeSafeAreaBottom(props.safeAreaBottom)`。
4. `nsh/workbench/pages/PtiloRecommendPage.tsx`（1721 行）
   - 引入 `resolveMobileBottomPadding`，替换内联 `sa` 计算为 `isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
5. `nsh/workbench/pages/PtiloDiscoverPage.tsx`（1856 行）
   - 引入 `resolveMobileBottomPadding`，替换内联 `sa` 计算为 `isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
6. `nsh/workbench/pages/PtiloFollowingPage.tsx`（1814 行）
   - 引入 `resolveMobileBottomPadding`，移除局部 `safeBottom`，改为 `isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 108 }) : 88`。
7. `nsh/workbench/pages/PtiloLibraryPage.tsx`（1691 行）
   - 引入 `resolveMobileBottomPadding`，移除局部 `safeBottom`，改为 `const contentPadBottom = () => isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 40 }) : 40;`（覆盖 4 处 section `paddingBottom`）。
8. `nsh/workbench/pages/PtiloMePage.tsx`（1474 行）
   - 引入 `resolveMobileBottomPadding`，移除局部 `safeBottom`，改为 `isPhone() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 12`。
9. `nsh/workbench/Nsh42SafeArea.test.tsx`（新增，87 行）
   - 覆盖 `normalizeSafeAreaBottom`、`resolveMobileDockBottomOffset`、`resolveMobileBottomPadding` 在 `0`/`24`/`34`/`undefined`/`-5`/`NaN`/小数/响应式 `signal` getter 下的边界。
   - 覆盖 `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })` 下的 `VenireEnergyFloatingDock` 渲染。
10. `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
    - 追加 R26 记录；AC #4 暂保持未勾选（待宿主机 `nsh check` / `nsh test` 与 `App.tsx` 联调）。

## 禁改边界检查

- `theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`：**未修改**。
- `nsh/workbench/App.tsx`：**本轮未修改**（`git diff --name-only` 显示其包含工作区既有未提交改动，未在本轮触碰）。
- `git commit`：**未执行**。

## 命令与退出码

- Python 3 静态检查 + 括号配平 + 契约断言（全部 9 个源码/测试文件）：`exit 0`（9/9 `OK`, `balance=(0, 0, 0)`, `missing=[]`）。
- `which nsh`：`nsh_not_on_path`；`ls -la /Users/glow/.local/bin/nsh`：`Operation not permitted`。
- `zeron run --cwd ... "nsh check --offline"`：本地 `zeron` 包装器指向 `zeron-engine 0.3.39`，不支持 `run --cwd` 子命令。

## 阻塞与后续步骤

- **阻塞**：本沙箱无法直接调用 `/Users/glow/.local/bin/nsh`（权限受限），因此未运行 `nsh check --offline` 与 `nsh test --offline Nsh42SafeArea.test.tsx`（未伪造 `VERIFIED`）。
- **建议宿主机下一步**：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`
  2. `nsh test --offline Nsh42SafeArea.test.tsx`
  3. 协调者在 `App.tsx` 将原生 `safe_area().bottom` 透传给 5 个移动端页面与 `VenireEnergyFloatingDock` 后，勾选 `NSH-42` AC #4。
