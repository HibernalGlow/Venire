---
id: 20261229-r89_hel-nsh68-motion-gap
from: hel-r89
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 07:56
---

## 摘要

承接 `20261229-r85_hel-nsh68-extra-test.md` 与 `20261229-r76_hel-nsh68-motion.md`，在**零源码改动、零 git commit** 的前提下，复核了 3 处优先级最高、改动最小的硬编码 tween/时长/曲线残留的精确行号与调用面，并给出直接对接 `expressive_motion.tsx` → `nsh-m3@0.3.3` Expressive Spring / `MotionToken` 的最小替换方案与纯 `nsh/test` 测试点。

## 环境与约束核验

- **目录关联与规范读取**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`20261229-r85_hel-nsh68-extra-test.md`、`20261229-r76_hel-nsh68-motion.md`，并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` 返回 `exit_code=0`，`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`（按要求未重试卡死）。
- **沙箱边界**：`ls -la /Users/glow/.nsh/bin/nsh` → `Operation not permitted`（沙箱拦截 `~/.nsh`），待宿主复跑 `nsh test` / `nsh check --offline`。
- **红线检查**：`nsh/workbench/App.tsx` 实测 `437` 行（`<= 600`）；零改动 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及任何源码文件。

## Top 3 最高优先级 / 最小改动替换方案

> 说明：如 `r76` 扫描确认，业务源码中无字面量 `"linear"` / `"tween"` 字符串；以下 3 处为**真正脱离 `VenireMotionScope` / `expressive_motion.tsx` 的硬编码 `timing` / cubic-bezier / 缓动函数残留**，每处仅需改 1 个文件、约 10–12 行。

### 1. `VenireEnergyHaloDecorator.tsx`（P0，搜索栏光晕显隐）

- **文件**：`nsh/packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx`
- **精确行号**：
  - `L9`：`import { Canvas, createAnimatedValue, effect, View } from "nsh";`
  - `L41`：`const haloOpacity = createAnimatedValue(isActive() ? 1 : 0);`
  - `L43–L49`：
    ```ts
    effect(() => {
      if (props.opacityOverride) return;
      haloOpacity.timing(isActive() ? 1 : 0, {
        duration: 240,
        easing: [0.05, 0.7, 0.1, 1.0],
      });
    });
    ```
- **问题**：硬编码 `duration: 240` 与 cubic-bezier `[0.05, 0.7, 0.1, 1.0]`，且**未接入 `VenireMotionScope` / `reduceMotion`**（系统减动效或 `tier === "off"` 下仍会执行 240ms 渐变）。
- **最小替换方案（~10 行）**：
  - 引入 `resolveVenireMotionSpec`、`useVenireMotion`、`VENIRE_CRITICAL_SPRINGS`（来自 `../expressive/expressive_motion`），将角色锚定为 `"contentState"`（映射到 `nsh-m3@0.3.3` `MotionToken: "defaultEffects"`，临界阻尼零超调）。
  - 在 `effect` 内计算 `const spec = resolveVenireMotionSpec("contentState", scope.tier, scope.systemReducedMotion);` 与 `const target = isActive() ? 1 : 0;`：
    - 若 `spec.isInstant`（`off` 或 `systemReducedMotion`）：直接 `haloOpacity.set(target)`（0ms 瞬时落位）。
    - 若非瞬时：优先调用 `haloOpacity.spring(target, VENIRE_CRITICAL_SPRINGS.defaultSpatial)`（需宿主在 `nsh check` 下确认 `createAnimatedValue` 的 `spring` 方法签名；若仅支持 `timing`，则改用 `duration: spec.durationMs` 消除硬编码 `240`，并在 `reduced` 档位自动收敛至 `<= 120ms`）。
- **影响面**：`PtiloSearchBar.tsx:157`、`SearchWorkspaceShowcase.tsx`。
- **测试点（纯 `nsh/test`，零 `node:*`）**：
  1. `tier = "off"` 或 `systemDisableAnimations = true` 时，`resolveVenireMotionSpec("contentState", ...)` 返回 `isInstant: true`、`durationMs: 0`，目标透明度立即落位。
  2. `tier = "reduced"` 时，`durationMs <= 150` 且 `enableSpatialTransform === false`。
  3. `tier = "rich"` 时，映射到 `nsh-m3` `MotionToken === "defaultEffects"`，且 `opacityOverride` 确定性覆盖逻辑不受影响。

### 2. `VenireEnergyHeaderHorizon.tsx`（P0，顶栏与搜索加载光带）

- **文件**：`nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`
- **精确行号**：
  - `L6`：`import { Canvas, createAnimatedValue, effect, View } from "nsh";`
  - `L38`：`const opacity = createAnimatedValue(isActive() ? 1 : 0);`
  - `L40–L46`：
    ```ts
    effect(() => {
      const target = isActive() ? 1 : 0;
      opacity.timing(target, {
        duration: 240,
        easing: [0.05, 0.7, 0.1, 1.0],
      });
    });
    ```
- **问题**：与 #1 相同，硬编码 `240` 与 `[0.05, 0.7, 0.1, 1.0]`，未接入 `VenireMotionScope` / `reduceMotion`。
- **最小替换方案（~10 行）**：
  - 与 #1 复用同一套 `useVenireMotion()` + `resolveVenireMotionSpec("contentState", scope.tier, scope.systemReducedMotion)`（`nsh-m3@0.3.3` `"defaultEffects"`）。
  - `spec.isInstant` 时直接 `opacity.set(target)`；非瞬时时使用临界阻尼弹簧参数或 `spec.durationMs` 替换字面量 `240`。
  - 注：若后续想进一步消除重复，`#1` 与 `#2` 可抽一个私有 helper（本轮按最小改动原则不新增文件）。
- **影响面**：`PtiloTopBar.tsx:691`、`VenireEnergyHaloDecorator.tsx:143`、`TopBarShowcase.tsx`。
- **测试点（纯 `nsh/test`，零 `node:*`）**：
  1. `tier = "off"` / 系统 `reduceMotion` 下瞬时切换 `active`（`0ms`）。
  2. `tier = "reduced"` 下 `durationMs <= 150`。
  3. 与 `VenireEnergyHaloDecorator` 共用 `"contentState"` → `"defaultEffects"` 映射，避免顶栏光带与搜索光晕切换节奏分叉。

### 3. `PtiloTagArticleMotion.ts`（P1，标签簇与文章卡片悬停抬升）

- **文件**：`nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`
- **精确行号**：
  - `L6–L12`：`PTILO_TAG_ARTICLE_MOTION.hoverLift` 中硬编码 `durationMs: 180`（L8）与 `curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)"`（L9）。
  - `L18–L21`：
    ```ts
    export function evalArticleHoverLift(elapsedMs: number, durationMs = 180): number {
      const t = Math.max(0, Math.min(1, elapsedMs / durationMs));
      return 1 - Math.pow(1 - t, 3);
    }
    ```
- **问题**：完全独立于 `expressive_motion.tsx`，手写 `easeOutCubic` (`1 - (1 - t)^3`) 与字面量 `180`，且未被 `Nsh68GlobalMotionSuite.test.tsx` / `Nsh68MotionTokensGuard.test.ts` 覆盖。
- **最小替换方案（~12 行，向后兼容零破坏）**：
  - 引入 `evaluateVenireSpringCurve`、`resolveM3MotionToken`、`VENIRE_CRITICAL_SPRINGS`、`VENIRE_MOTION_DURATIONS`（来自 `../expressive/expressive_motion`）。
  - 将 `hoverLift.durationMs` 替换为 `VENIRE_MOTION_DURATIONS.themeEffects`（同为 `180`，零回归），新增 `spring: VENIRE_CRITICAL_SPRINGS.fastSpatial`（`mass: 1, stiffness: 620, damping: 49.85`，临界阻尼零超调）与 `m3Token: resolveM3MotionToken("surfaceCard")`（`"defaultSpatial"`）。
  - `evalArticleHoverLift(elapsedMs, durationMs = PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs)` 内部改为调用 `evaluateVenireSpringCurve(PTILO_TAG_ARTICLE_MOTION.hoverLift.spring, t)`，保留函数签名与 `[0, 1]` 返回值契约。
- **影响面**：`PtiloSpotlightArticleCard.tsx:47`（仅消费 `maxLiftPx`）、`TagArticleCardsShowcase.tsx:60`（直接调用 `evalArticleHoverLift`）。
- **测试点（纯 `nsh/test`，零 `node:*`）**：
  1. `evalArticleHoverLift(0) === 0`、`evalArticleHoverLift(durationMs) === 1`、`evalArticleHoverLift(-10) === 0`、`evalArticleHoverLift(9999) === 1`。
  2. 在 `t = 0, 30, 60, 90, 120, 150, 180` 上单调非递减且无超调（值恒在 `[0, 1]`）。
  3. `PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs === VENIRE_MOTION_DURATIONS.themeEffects` 且弹簧满足 `isCriticallyDamped`。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r89_hel-nsh68-motion-gap.md`（本文件，append-only）
- 未改动任何源码、`vendor/`、`App.tsx` 或共享热点文件；未执行 `git commit`；未写 `done_queue.jsonl`。

## 需要对方处理的事项 / 下一步建议

- [ ] 宿主或下一轮派单按 Top 1 → 2 → 3 顺序落地替换（仅需 3 个小 PR/改动块，零共享热点冲突），并在可访问 `~/.nsh` 的宿主执行 `nsh check --offline` 与 `nsh test --target unit` 复跑验证。
- [ ] 待 #3 落地后，在 `Nsh68MotionTokensGuard.test.ts` 中追加对 `PtiloTagArticleMotion` 的零超调与单调性断言。
