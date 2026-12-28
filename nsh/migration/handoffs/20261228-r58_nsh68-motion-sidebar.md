# Handoff: V28-R58-NSH68-MOTION-SIDEBAR-BUBBLE

- **From**: gemini-r58
- **To**: coordinator
- **Task / Card**: `NSH-68` (`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`, status: `To Do`, ordinal: R58)
- **Date**: 2026-12-28
- **Commit Policy**: 未执行 `git commit`

## 1. 变更摘要

围绕 `expressive_motion.tsx`（对齐 `nsh-m3@0.3.3` Motion 曲线/弹簧并强制临界阻尼零过冲 `damping >= 2 * sqrt(stiffness * mass)`）为两处侧栏/气泡核心组件补齐统一动效 token 接线与 `reducedMotion` 无障碍降级单测：

1. **`nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`**（289 行，<= 1000）：
   - 接入 `useVenireMotion()`、`resolveVenireMotionSpec()`、`configureVenireLayoutSpring()`。
   - 新增可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`（100% 兼容既有调用方）。
   - 导出纯函数：
     - `resolveSidebarBubbleMotionSpec(target: "bar" | "item", tier, systemReducedMotion, explicitReducedMotion)`：气泡栏展开/收起映射 `"navWorkspace"`（`300ms`，`defaultSpatial` 临界阻尼弹簧），单项选中/关闭映射 `"microEffect"`（`160ms`，`snappyPress` 弹簧）。
     - `resolveSidebarBubbleProgress(rawProgress, targetState, spec)`：在 `reducedMotion` / `systemReducedMotion` / `tier === "off"` 时强制瞬时落位（`0` 或 `1`），消除中间空间插值。
   - 在 `onToggleExpandedBar`、`onSelectWorkspace`、`onDismissWorkspace` 触发统一 `configureVenireLayoutSpring(...)`；将 `barT` 与 `selectionProgress` 经过 `resolveSidebarBubbleProgress(...)` 收口。

2. **`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`**（815 行，<= 1000）：
   - 接入 `useVenireMotion()`、`resolveVenireMotionSpec()`、`configureVenireLayoutSpring()`。
   - 在 `PtiloSidebarModeSwitcher`、`PtiloSidebarResizeHandle`、`PtiloFloatingDragHeader`、`PtiloDetailSidebarModes` 补齐可选 props `motionTier?: VenireMotionTier`、`reducedMotion?: boolean`（100% 兼容既有调用方）。
   - 导出纯函数：
     - `resolveDetailSidebarMotionRole(mode)`：`dockedLeft`/`dockedRight` → `"navWorkspace"`，`floatingCenter` → `"overlayDialog"`，`fullFloating` → `"overlaySheet"`。
     - `resolveDetailSidebarMotionSpec(mode, tier, systemReducedMotion, explicitReducedMotion)`：对齐临界阻尼零过冲弹簧并在 `reducedMotion` / `off` 时返回 `isInstant: true`、`durationMs: 0`、`enableSpatialTransform: false`、`enterScale: 1`、`exitScale: 1`、`slideDistance: 0`。
     - `computeDetailSidebarPanelTransform(mode, spec)`：仅在允许空间变换时为 `floatingCenter` 输出轻柔 `scale(enterScale)`；在 `reducedMotion` / `reduced` / `off` 下严格返回 `undefined`。
   - 在 4 形态切换、展开/收起、握把轻点收起、悬浮窗停靠/居中/关闭与边缘吸附结束回调中统一触发 `configureVenireLayoutSpring(...)`。

3. **新增与扩展单元测试**：
   - 新增 `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.test.tsx`（75 行）：覆盖语义角色映射、临界阻尼断言、`reducedMotion`/`systemReducedMotion`/`off` 瞬时降级、`reduced` 档仅淡入无空间变换、`resolveSidebarBubbleProgress` 夹紧与瞬时落位、组件导出无 `<svg`/`numberOfLines`。
   - 扩展 `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx`（286 行）：覆盖 4 形态角色映射、临界阻尼断言、`computeDetailSidebarPanelTransform`、`reducedMotion`/`systemReducedMotion`/`off` 全量降级与 `buildVenireLayoutSpring` 返回 `null`、`reduced` 档 `durationMs <= 150` 且 `easeOut/opacity`。

## 2. 验证结果与命令记录

- **Zeron CLI 状态**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出摘要：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
- **行数与静态审计**：
  - 命令：`python3` 静态审计（行数上限 <= 1000、无 `numberOfLines`、无 `<svg`、括号平衡）
  - 退出码：`0`
  - 输出：`STATIC_AUDIT_PASS`
    - `VenireSidebarWorkspaceBubbles.tsx`: `289` lines
    - `VenireSidebarWorkspaceBubbles.test.tsx`: `75` lines
    - `PtiloDetailSidebarModes.tsx`: `815` lines
    - `PtiloDetailSidebarModes.test.tsx`: `286` lines
- **边界核查**：
  - 未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - 未执行 `git commit`。

## 3. 阻塞与剩余验证项（未标 `VERIFIED`）

因当前对话沙盒未连接 `/Users/glow/.nsh`、`/Users/glow/.local/bin`，且 Zeron IPC 未监听 `127.0.0.1:27654`：
- 未能在本回合直接执行 `nsh test` 与 `nsh check --offline`。
- 未能在本回合采集新的 NSH 实机截图、Flutter vs NSH 四联图（`compare_parity.py`）与 keyframe filmstrip。

**剩余待执行步骤（由具备 `nsh` 运行环境的总控/调度方补跑）**：
1. `cd nsh && nsh check --offline`
2. `cd nsh && nsh test packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.test.tsx packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx`
3. 补采 `VenireSidebarWorkspaceBubbles` 与 `PtiloDetailSidebarModes` 桌面/移动端与 keyframe filmstrip，使用 `nsh/migration/tools/compare_parity.py` 生成四联图，达标 `Match(<=12) >= 95%` 后再由 `coordinator` 更新账本为 `VERIFIED`。
