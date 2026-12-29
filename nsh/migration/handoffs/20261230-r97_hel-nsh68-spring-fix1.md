---
id: 20261230-r97_hel-nsh68-spring-fix1
from: hel-r97
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 08:30
---

## 摘要

承接 `20261229-r89_hel-nsh68-motion-gap.md`，已落地清单中优先级最高（P0 #1）、改动最小的 1 处硬编码 `timing(240, [0.05, 0.7, 0.1, 1.0])` → `nsh-m3` Expressive Spring 替换，目标文件为 `nsh/packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx`（176 行）。未执行 `git commit`，未写 `done_queue.jsonl`。

## 变更明细

- **文件**：`nsh/packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx`（`+27 / -3` 行，总行数 `176`）
- **改动内容**：
  1. 引入 `resolveVenireMotionSpec` 与 `useVenireMotion`（来自 `../expressive/expressive_motion`）。
  2. 将搜索栏光晕透明度动画从硬编码 `haloOpacity.timing(isActive() ? 1 : 0, { duration: 240, easing: [0.05, 0.7, 0.1, 1.0] })` 替换为读取 `useVenireMotion()` 并通过 `resolveVenireMotionSpec("contentState", scope.tier, scope.systemReducedMotion)` 解析（映射到 `nsh-m3@0.3.3` `MotionToken: "defaultEffects"`，临界阻尼零超调 `mass: 1.0, stiffness: 380.0, damping: 39.0`）：
     - `spec.isInstant`（`tier === "off"` 或系统 `reduceMotion`）：直接 `haloOpacity.set(target)`（`0ms` 瞬时落位）。
     - `!spec.enableSpatialTransform`（`tier === "reduced"`）：`haloOpacity.timing(target, { duration: spec.durationMs, easing: "easeOut" })`（收敛至 `120ms` 轻渐变，无弹簧弹性）。
     - `standard` / `rich`：`haloOpacity.spring(target, { stiffness: spec.spring.stiffness, damping: spec.spring.damping, mass: spec.spring.mass })`。
  3. 保留 `props.opacityOverride` 确定性覆盖短路逻辑，用于关键帧胶片（keyframe filmstrip）采样。
- **API 签名核验**：已核对 `nsh/packages/venire-ui/src/components/detail/.nsh/types/nsh/index.d.ts` 中 `AnimatedValue.spring(to: number, options?: Omit<SpringConfig, "toValue">)` 签名，并对照现有 `VenireSegmentedBar.tsx:175` 调用约定一致。

## 环境与红线核验

- **规范与目录**：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`20261229-r89_hel-nsh68-motion-gap.md`、`expressive_motion.tsx`，并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **避让检查**：
  - 未触碰 `expressive_motion.tsx`。
  - 已检索 `backlog/tasks/nsh-76*`、`nsh-77*`、`nsh-79*`、`nsh-80*`，确认零引用/零冲突 `VenireEnergyHaloDecorator`。
  - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - `nsh/workbench/App.tsx` 实测 `437` 行（`<= 600`）。
- **单测约束**：未新增或修改任何含 `node:*` 的测试文件（严格仅用 `nsh/test`）。
- **运行器与沙箱边界**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`。
  - `ls -la /Users/glow/.nsh/bin/nsh` → `Operation not permitted`（沙箱拦截 `~/.nsh`），未在沙箱内执行 `nsh check` / `nsh test`。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx`（已修改，未提交）
- `nsh/migration/handoffs/20261230-r97_hel-nsh68-spring-fix1.md`（本文件，append-only）

## 待宿主复跑项

- [ ] 在可访问 `~/.nsh` 的宿主执行 `nsh check --offline` 与 `nsh test --target unit` 验证本次改动编译与单元测试通过。
- [ ] 后续可按 `r89` 清单继续推进 P0 #2 `VenireEnergyHeaderHorizon.tsx` 与 P1 #3 `PtiloTagArticleMotion.ts`。
