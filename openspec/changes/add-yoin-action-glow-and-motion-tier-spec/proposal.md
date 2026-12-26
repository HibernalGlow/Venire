# Proposal

## Why

Venire 已经在 `venire_design_system` 中落地了四级动效等级系统（`VenireMotionTier`：`off` / `reduced` / `standard` / `rich`），但一直缺少正式的 OpenSpec capability、`venire.DESIGN` token/pattern 记录以及统一的交互光效反馈机制。

另一方面，用户在 Yoin 播放界面与各类操作控件（播放/暂停、上一首/下一首、收藏、评分、加歌单、拖动进度条松手、笔记保存/删除、设备切换、保持亮屏等）上的「点击响应光效」具有极高的触感辨识度与克制美感：静止时零开销零闪烁，仅在用户操作提交或长按蓄力时从对应控件位置发出与主题/封面同源的柔和径向光晕与六角点阵波纹，并在 0.55–2.2 s 内自动收束归零。

本变更完成两件事：
1. 将 Yoin 的响应光效与播放/暂停脉冲系统 1:1 复刻至 `venire_design_system`（全部 19 种 `ActionGlowKind` + 播放蓄力 Gather / 双圈扩散与暂停收沉 Burst + 体育场 SDF 六角点阵 `TapDots` + `GlowHold` / `GlowWait` / `LineBand` / `SideFlow` / `FlowLight` + `PlaySettle` 缓冲吸收状态机），并接入共享播放器 `venire_media_player`（`VenireMediaPlayerShell`、`VideoPageSurface`、`VideoControlOverlay`）。
2. 将 `VenireMotionTier` 四级动效等级系统与响应光效系统正式沉淀为 OpenSpec 规格、`venire.DESIGN` 增量契约、`openspec/ids.yaml` 稳定 ID 与 ADR-0022 §10 修订。

## What Changes

- **变更分类**：`FEATURE` | `BEHAVIOR` | `VISUAL` | `ARCHITECTURE`
- **增量扩展 `venire.DESIGN`（`0.2.0` → `0.3.0`）**：严格不修改任何 `locked` 路径，新增 `tokens.motion.tiers`、`tokens.action_glow`、`components.action_glow_layer`、`patterns.reactive_action_light` 及对应 `sources` 引用。
- **新增能力 `motion-tier-system`**，注册稳定 ID `system.design_system.motion_tier`：定义 `off` / `reduced` / `standard` / `rich` 四级能力矩阵、真不挂载（zero-mount / zero-ticker）原则、系统 `disableAnimations` 强制钳制与 `appearance.motionTier` / `appearance.reducedMotion` 持久化契约。
- **新增能力 `reactive-action-glow`**，注册稳定 ID `component.design_system.reactive_action_glow`：定义 Yoin 1:1 响应光效与播放脉冲系统的行为、零重建信号总线、19 种动作光效、队列与交接规约、缓冲吸收状态机、共享播放器接线以及对 `VenireMotionTier` 的分层门控。

## Capabilities

### New Capabilities
- `motion-tier-system`：Venire 共享设计系统四级动效等级与零开销按需加载契约。
- `reactive-action-glow`：Yoin 1:1 响应光效、播放/暂停脉冲、六角点阵波纹与共享播放器接线契约。

### Modified Capabilities
- None（不修改既有 capability 行为，也不触碰 `venire.DESIGN` 的任何 `locked` 路径）。

## Impact

- **受影响范围**：`flutter/packages/venire_design_system`、`flutter/packages/venire_media_player`、`venire.DESIGN`、`openspec/ids.yaml`、`openspec/specs/motion-tier-system/spec.md`、`openspec/specs/reactive-action-glow/spec.md`、`docs/adr/0022-prism-rossi-base-and-multi-style-dock.md`、`docs/design/gpo-yoin-pilipaw-design-language.md`。
- **Out of Scope**：
  - 不修改 `ref/Yoin/` 上游参考仓库（仅临时提取逐帧参考图后已清除）；
  - 不修改 `venire.DESIGN` 中任何 `locked` 路径；
  - 不在本变更中批量改写 `module_ptilo` / `module_rossi` / `module_fushi` 全部业务页面（共享播放器已内置生效，业务侧可后续按需挂载 `VenireActionGlowLayer` / `VenireActionGlowTrigger`）；
  - 不批量生成其他无关 capability 的 OpenSpec 规格或迁移账本。
