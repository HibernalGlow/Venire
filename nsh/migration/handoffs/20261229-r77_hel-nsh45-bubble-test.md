# 【V29-R77-HEL-NSH45-BUBBLE-TEST】`VenireBubbleInlineEntry` 动效独立单测补齐

- **Task**: `NSH-45`（承接 `20261229-r75_hel-nsh45-bubbles.md` §3）
- **From**: `worker (r77-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（独立单测文件已写入并通过静态契约核对；因沙箱未连接 `/Users/glow/.nsh` 拦截 `nsh` 执行，单测待宿主复跑，**不标为 `VERIFIED`**）
- **Constraints Check**:
  - 只读 `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx` 与 `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`，**未修改任何组件源码**。
  - **未执行 `git commit`**。
  - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - `nsh/workbench/App.tsx` 实测 `437` 行（满足 `<= 600` 行约束）。

## 1. 新增文件与覆盖范围

- **新增文件**: `nsh/workbench/VenireBubbleInlineEntryMotion.test.tsx`（4 条 `nsh/test` 独立用例）
  1. `resolveInlineBubbleMotionSpec`：校验 `resolveInlineBubbleM3Token() === "fastEffects"`、`role === "microEffect"`、`snappyPress` 临界阻尼（`isCriticallyDamped`）、`rich`/`standard`（`160ms`）、`reduced`（`80ms <= 150ms`）、以及 `tier="off"` / `systemReducedMotion=true` / `explicitReducedMotion=true` 全部返回 `isInstant=true` 与 `durationMs=0`。
  2. `resolveInlineBubbleProgress`：校验动画模式下 `[0, 1]` clamp（含越界 `-0.35` / `1.45` 与边界 `0` / `1`），以及 `reducedMotion=true`（系统或显式）与 `tier="off"` 下直接 snap 至 `selected ? 1 : 0`。
  3. `resolveInlineBubbleTransitionStyle`：
     - 核对 `expressive_motion.tsx` 真实行为：`"microEffect"` 固定 `enableSpatialTransform: false`，因此 `rich`/`standard` 返回 `{ transitionProperty: "opacity", transitionDuration: "160ms", transitionTimingFunction: "cubic-bezier(0.2, 0, 0, 1)" }`，`reduced` 返回 `80ms`。
     - `off` / `systemReducedMotion=true` / `explicitReducedMotion=true` 返回 `{}`。
     - 额外传入 `enableSpatialTransform: true` 的 spec 校验返回 `"background-color, border-radius, opacity"`。
  4. `VenireBubbleInlineEntry` 的 `onPress` / `onKeyDown` 触发契约只读审计：
     - 校验展开态与折叠态两套按钮均绑定 `onPress` / `onKeyDown` 并以 `surfaceState().interactive` 门控。
     - 校验 `Enter` 与方向键（`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`）分支存在。
     - 如实记录 R75 §2 P2 既有差异：`onPress` 走 `triggerSelect()`（调用 `configureVenireLayoutSpring`），而 `onKeyDown` 的 `Enter`/`Space` 当前直接调用 `onSelect(item.workspaceId)`（未改源码，待后续修复收敛）。

## 2. 本轮实跑结果（命令、退出码、结果）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/App.tsx` | `0` | `437 nsh/workbench/App.tsx`（满足 `<= 600` 行） |
| `git status --short nsh/packages/venire-ui/src/components/bubbles/ nsh/workbench/VenireBubbleInlineEntryMotion.test.tsx` | `0` | `M nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（既有未提交改动，本轮只读未改）；`?? nsh/workbench/VenireBubbleInlineEntryMotion.test.tsx`（本轮新增） |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test VenireBubbleInlineEntryMotion.test.tsx`（cwd: `nsh/workbench`） | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未关联 `/Users/glow/.nsh/bin`） |

## 3. 待宿主复跑清单

- [ ] `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test VenireBubbleInlineEntryMotion.test.tsx`
- [ ] （可选）连带复跑现有气泡单测：`cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test BubblesShowcase.test.tsx src/appBubblesController.test.ts ../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.test.tsx`
- [ ] 后续修复 R75 §2 P2（将 `VenireBubbleInlineEntry.tsx` 的 `onKeyDown` `Enter`/`Space` 统一改为 `triggerSelect()`，并为折叠态容器补挂 `transition`）后，将第 4 条测试中的 `expect(keyDownEnterCallsTriggerSelect).toBe(false)` 翻转为 `true`。
