# Handoff: V28-R59-NSH68-MOTION-CARDS-CAROUSEL

- **From**: gemini-r59
- **To**: coordinator
- **Task / Card**: `NSH-68` (`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`, ordinal: R59)
- **Status**: `PARTIAL`（代码改造、统一动效桥梁对齐与 `reducedMotion` 单测已落盘；受当前执行沙箱拦截 `/Users/glow/.nsh/bin/nsh` 与 Zeron IPC 未监听影响，未执行 `nsh check --offline`、`nsh test` 及 keyframe filmstrip/四联图，故未标 `VERIFIED`）
- **Date**: 2026-12-28
- **Commit Policy**: 未执行 `git commit`

## 1. 边界与冲突规避核对

- **仅修改** `nsh/packages/venire-ui/src/components/cards/` 自有文件并新增本 handoff：
  - `PtiloCardMotion.ts`（307 行）
  - `PtiloBookmarkHeartButton.tsx`（145 行）
  - `PtiloTrendingTagCard.tsx`（252 行）
  - `PtiloOverlayArtworkCard.tsx`（692 行）
  - `PtiloCardMotion.test.tsx`（152 行，新增）
- **严格避开** `VenireGlobalCarousel.tsx`（避免与 FIX-84 冲突）。
- **未修改** `nsh/workbench/App.tsx`、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## 2. 变更摘要（对齐 `nsh-m3 0.3.3` + `expressive_motion.tsx`）

1. **`PtiloCardMotion.ts`**
   - 移除重复的独立弹簧常量与手写求解器，改为直接复用 `expressive_motion.tsx` 中的 `VENIRE_CRITICAL_SPRINGS`、`evaluateVenireSpringCurve`、`resolveM3MotionToken`、`resolveVenireMotionSpec`（全部保持临界阻尼零过冲 `damping >= 2 * sqrt(stiffness * mass)`）。
   - 新增统一角色与降级辅助函数（兼容全部既有导出）：
     - `resolvePtiloCardMotionRole(target)`：
       - `"enter"` / `"bookmarkPulse"` → `"surfaceCard"`（`nsh-m3` `defaultSpatial`，临界阻尼 `k=380, c=39.0, m=1.0`）
       - `"hover"` → `"overlayPopover"`（`nsh-m3` `fastSpatial`，临界阻尼 `k=620, c=49.85, m=1.0`）
       - `"press"` → `"microEffect"`（`nsh-m3` `fastEffects` / `snappyPress`，临界阻尼 `k=780, c=55.9, m=1.0`）
     - `resolvePtiloCardMotionSpec(target, tier, systemReducedMotion, explicitReducedMotion)`
     - `resolvePtiloCardProgress(rawProgress, targetState, spec)`：`isInstant` 时瞬时落位到 `0 | 1`
     - `resolvePtiloCardEnterStyle(rawProgress, index, spec)`：`rich`/`standard` 输出 `opacity` + `translateY` + `scale` + 封顶交错 `delayMs`（最多 8×28ms）；`reduced` 档仅淡入无位移/缩放/交错；`off`/`reducedMotion` 直接落位 `{ opacity: 1, translateY: 0, scale: 1, delayMs: 0 }`
     - `resolvePtiloCardTransform(hoverProgress, pressed, spec, options)`：合并悬浮抬升与按压缩放（`0.985`）；在 `isInstant` 或 `!enableSpatialTransform` 时返回 `undefined`
     - `evalBookmarkHeartScale(elapsedMs, spec?)`、`evalHoverLiftProgress(elapsedMs, durationMs, spec?)`、`evalCardPressProgress(pressed, elapsedMs, durationMs, spec?)` 支持 `spec` 瞬时降级。
   - 更新 `PTILO_FEED_CARDS_MOTION_INVENTORY`，补齐 `artwork-card-enter-stagger` 与 `card-press-settle`（对应 `nsh-m3` token）。

2. **`PtiloBookmarkHeartButton.tsx`**
   - 接入 `useVenireMotion()`、`resolvePtiloCardMotionSpec("bookmarkPulse", ...)`、`configureVenireLayoutSpring`。
   - 新增向后兼容可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`。
   - 在 `reducedMotion` / `systemReducedMotion` / `off` / `reduced` 下跳过 `setInterval` 弹簧脉冲，保持 `scale: 1.0` 且 `transitionProperty: "none"`。

3. **`PtiloTrendingTagCard.tsx` & `PtiloOverlayArtworkCard.tsx`**
   - 接入 `useVenireMotion()`、`resolvePtiloCardMotionSpec("hover" | "press" | "enter", ...)`、`resolvePtiloCardProgress`、`resolvePtiloCardEnterStyle`、`resolvePtiloCardTransform`、`configureVenireLayoutSpring`。
   - 新增向后兼容可选 props：`enterProgress?: () => number`、`cardIndex?: number`、`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`。
   - 接入 `onPressIn` / `onPressOut` 按压反馈（`0.985`）与 `onMouseLeave` 按压复位；`PtiloOverlayArtworkCard` 向内部 `PtiloBookmarkHeartButton` 透传 `motionTier` 与 `reducedMotion`。
   - 在 `reducedMotion` / `off` / `reduced` 下移除 `transform` 空间过渡，仅保留 `opacity`（及边框色）降级。

4. **`PtiloCardMotion.test.tsx`（新增）**
   - 覆盖 `enter`/`press`/`hover`/`bookmarkPulse` 到 `nsh-m3 0.3.3` `MotionToken` 映射与临界阻尼断言。
   - 覆盖 `reducedMotion`、`systemReducedMotion`、`tier === "off"` 全量瞬时降级（含 `buildVenireLayoutSpring` / `resolveBridgedM3LayoutSpring` 返回 `null`）。
   - 覆盖 `reduced` 档仅淡入（无位移/缩放/交错/心形脉冲）。
   - 覆盖 `rich` 档瀑布流入场交错、悬浮抬升、按压缩放与组件导出检查。

## 3. 验证命令、退出码与阻塞

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| 静态审计（行数/规范） | `python3` 检查 5 个文件 | `0` | `STATIC_AUDIT_PASS`（均 `<= 1000` 行，无 `numberOfLines`、无 `<svg`） |
| 临界阻尼数学校验 | `python3` 验算 `defaultSpatial`/`fastSpatial`/`snappyPress` | `0` | `zeta=1.000329 / 1.001012 / 1.000771`（零过冲） |
| Git 状态检查 | `git status --short nsh/packages/venire-ui/src/components/cards/` | `0` | 仅 4 个 `M` + 1 个 `??`，未触及 `VenireGlobalCarousel.tsx` |
| `nsh check --offline` / `nsh test` | `/Users/glow/.nsh/bin/nsh --version` | `0` (stderr) | 阻塞：`/Users/glow/.nsh/bin: Operation not permitted`、`/Users/glow/.local/bin/nsh: Operation not permitted` |

## 4. 剩余待宿主补跑步骤

1. 在具备 `nsh` 运行权限的宿主环境执行：
   - `cd nsh/workbench && nsh check --offline`
   - `cd nsh/workbench && nsh test ../packages/venire-ui/src/components/cards/PtiloCardMotion.test.tsx FeedCardsShowcase.test.tsx TagArticleCardsShowcase.test.tsx`
2. 采集瀑布流卡片按压/入场/收藏心形 `t = 0/40/80/120/200/300ms` keyframe filmstrip，使用 `nsh/migration/tools/compare_parity.py` 输出 Flutter vs NSH 四联图（`MAE` 与 `Match(<=12)`），达标后再更新 `nsh/migration/ledger/` 为 `VERIFIED`。
