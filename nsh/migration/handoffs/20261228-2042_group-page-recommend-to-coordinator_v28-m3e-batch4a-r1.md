# Handoff: V28-M3E-BATCH4A-R1 — VenireActionGlowLayer

- **From**: `group-page-recommend`
- **To**: `coordinator`
- **Task**: `[V28-M3E-BATCH4A-R1]`
- **Date**: `2026-12-28T20:42`
- **Status**: `READY_FOR_INDEX_WIRE`（类型检查通过；未改动 `expressive/index.ts`，待总控统一导出合入）

## 1. 新增文件（严格遵守写域）
- `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowLayer.tsx`
- 本交接文件：`nsh/migration/handoffs/20261228-2042_group-page-recommend-to-coordinator_v28-m3e-batch4a-r1.md`

**未改动**：`expressive/index.ts`、`App.tsx`、`pages/`、`theme.json`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
注：`nsh/migration/screenshots/group_page_recommend/tsconfig.json` 仅在执行 `nsh check --offline` 期间临时加入新文件路径，验证完成后已原样恢复。

## 2. Dart 真源对照与实现摘要
对照：
- `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_models.dart`
- `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_painter.dart`
- `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_layer.dart`

### 已落地导出
- `VENIRE_ACTION_GLOW_METRICS`（对齐 Dart 常量：`playBurstMs=1900`、`pauseBurstMs=2200`、`tapDotsMs=1050`、`lineBandMs=1400`、`sideFlowMs=900`、`flowLightMs=1100`、`playModeOnMs=800`、`playModeOffMs=550`、`translationWaveMs=1900`、`tapPitch=4.6`、`tapReach=72`、`tapDotRadius=1.7` 等）
- 全部 19 种 `VenireActionGlowKind` 及 `getVenireActionGlowDurationMs`（`ratingCommit >= 9.5` 时为 `1700ms`）
- `createVenireGlowPalette`（1:1 HSL 衍生 `p`/`s`/`t`/`playTint`/`pauseTint`/`tapDotColor`/`cap`/`pulseCap`）
- Canvas 2D 绘制函数：`paintVenireActionGlow`（19 种完整覆盖）、`paintVenireTapDots`（stadium-SDF 六角点阵波纹）、`paintVenireTransportBurst`（播放双上升环 / 暂停收缩光晕），以及 `paintLineBand`/`paintSideFlow`/`paintFlowLight`/`paintGlowWait`
- `VenireActionGlowController`、`VenireActionGlowContext`、`useVenireActionGlow`
- `VenireActionGlowLayer`（支持 `background` / `foreground`、`enabled`、`paletteOverride`、`neutralFocalFraction`）与透明触发包装 `VenireActionGlowTrigger`

### 四档动效降级（复用 `expressive_motion`）
- **`tier === "off" | "reduced"`**：`capabilities.enableActionGlow === false`，**零 `<Canvas>` 挂载、零定时器**，仅透传子节点并将 scope 屏蔽为 `null`。
- **`tier === "standard"`**：仅渲染径向光晕 / 爆发 / 行带（`enableActionGlowParticles=false`、`enableActionGlowAmbient=false`）。
- **`tier === "rich"`**：开启完整点阵波纹、半调点行、播放按压聚合、等待扫描与方向扫光。
- 动画仅在 `hasActive()` 为真时按 `16ms` 调度，全部结束后自动停表并在 `cleanup()` 清理。

## 3. 验证命令与退出码
- 在 `nsh/migration/screenshots/group_page_recommend/` 执行 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`：
  - **`exit_code=0`**（`✓ No type errors in .`）

## 4. 后续建议
- 请总控在 `nsh/packages/venire-ui/src/components/expressive/index.ts` 统一导出 `./VenireActionGlowLayer`。
- 当前沙盒仍受限无法跑 `nsh test --offline --target macos --headless`，需在无沙盒环境补跑可视化/动效截图验收。
