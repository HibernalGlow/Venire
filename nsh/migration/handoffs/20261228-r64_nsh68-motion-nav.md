# NSH-68 R64 · 顶栏/侧边栏切换与详情侧栏 4 形态动效过渡及 `reducedMotion` 降级交接

- **Task**: `V28-R64-NSH68-MOTION-NAV-TRANSITION`（关联 `backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`, ordinal: R64, priority: high, dependencies: `NSH-36`）
- **Status**: `PARTIAL`（代码接线、统一动效桥梁对齐、`reducedMotion` 降级与单测文件已落盘；受当前执行沙箱拦截 `/Users/glow/.nsh/bin/nsh` 与 `/Users/glow/.local/bin/nsh`（`Operation not permitted`）且 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654` 影响，未能在当前回合执行 `nsh check --offline`、`nsh test` 及四联图/filmstrip 实拍，故未标 `VERIFIED`）
- **Commit Policy**: 未执行 `git commit`

## 1. 改动清单（仅自有文件，严格避开 `App.tsx` / `vendor/` / 共享热点）

1. **`nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`（476 行）**
   - 接入 `expressive_motion.tsx` 统一动效桥梁（对齐 `nsh-m3@0.3.3` `MotionToken`）。
   - 新增导出纯函数：
     - `resolveTopBarNavMotionRole(target: "tab" | "workspace" | "overflow" | "layout")`: `tab`/`layout` → `navTab`、`workspace` → `navWorkspace`、`overflow` → `overlayPopover`。
     - `resolveTopBarNavM3Token(target)`: `tab`/`layout` → `defaultSpatial`、`workspace` → `slowSpatial`、`overflow` → `fastSpatial`。
     - `resolveTopBarNavMotionSpec(target, tier, systemReducedMotion, explicitReducedMotion)`。
     - `resolveSegmentedIndicatorIndex(rawAnimatedIndex, selectedIndex, spec)`：`isInstant` 或 `!enableSpatialTransform` 时瞬时落位至 `selectedIndex`。
   - `VenireSegmentedBarProps` 新增向后兼容可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`。
   - 移除硬编码弹簧参数 `{ stiffness: 620.0, damping: 49.85, mass: 1.0 }`，改为消费 `tabSpec().spring`；`reducedMotion`/`off`/`reduced` 时调用 `slideAnim.set(target)`。
   - 在 `onPress` 与键盘左右/回车切换中调用 `configureVenireLayoutSpring("navTab", ...)`。
   - `sampleSegmentedMotionProgress` 改用统一 `evaluateVenireSpringCurve` 并支持 `spec` 瞬时降级。

2. **`nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（701 行）**
   - 新增向后兼容可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`。
   - 接入 `useVenireMotion()`，在 `handleSelectTab`、`handleSelectWorkspaceSegment`、`handleToggleOverflow` 触发对应 `configureVenireLayoutSpring(...)`，并将 `motionTier` / `reducedMotion` 透传给桌面与移动端两处 `VenireSegmentedBar`。

3. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`（306 行）**
   - 接入 `expressive_motion.tsx`（`nsh-m3@0.3.3` `MotionToken`）。
   - 新增导出纯函数：
     - `resolveSidebarMotionRole(target: "rail" | "navItem" | "workspace")`: `navItem` → `navTab`，其余 → `navWorkspace`。
     - `resolveSidebarM3MotionToken(target)`: `navItem` → `defaultSpatial`，其余 → `slowSpatial`。
     - `resolveSidebarMotionSpec(target, tier, systemReducedMotion, explicitReducedMotion)`。
     - `resolveSidebarRailProgress(rawProgress, expanded, spec)`：`isInstant` 或 `!enableSpatialTransform` 时瞬时收敛到 `0 | 1`。
     - `computeSidebarRailWidth(rawProgress, expanded, spec, collapsedWidth=64, expandedWidth=220)`。
     - `resolveSidebarTransitionStyle(spec)`：`isInstant` 返回 `{}`，`reduced` 仅 `opacity`，`standard`/`rich` 返回 `width, opacity`。
   - 新增向后兼容可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`；在 `handleSelectNav`、`handleSelectWorkspace`、`handleToggleExpand` 触发 `configureVenireLayoutSpring(...)`。

4. **`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`（900 行）**
   - 在既有 R58 接线基础上补齐：
     - `resolveDetailSidebarM3Token(mode)`：`dockedLeft`/`dockedRight` → `slowSpatial`、`floatingCenter` → `fastSpatial`、`fullFloating` → `defaultSpatial`。
     - `resolveDetailSidebarProgress(rawProgress, targetExpanded, spec)`：使用统一 `evaluateVenireSpringCurve`（零过冲），`isInstant` 时瞬时收敛至 `0 | 1`。
     - `resolveDetailSidebarTransitionStyle(spec)`：`isInstant` 返回 `{}`，`reduced` 仅 `opacity`，`standard`/`rich` 返回 `opacity, transform, width, left, top`。
     - `resolveDetailSidebarPanelStyle(mode, rawProgress, targetExpanded, spec)`：合并 `opacity`、`transform`（`floatingCenter` 缩放、其余水平滑入）与过渡属性；`reducedMotion`/`off` 下零变换、无过渡。
   - 在 `renderDockedSlot` 与悬浮面板样式中应用 `...resolveDetailSidebarTransitionStyle(activeMotionSpec())`。

5. **`nsh/workbench/Nsh68NavMotion.test.tsx`（213 行，新增）**
   - 覆盖顶栏/分段条、侧边栏与详情侧栏 4 形态全部 `MotionToken` 映射、临界阻尼断言（`isCriticallyDamped` / `dampingRatioOf >= 0.999`）、曲线单调零过冲与 `reducedMotion` / `systemReducedMotion` / `tier: "off"` / `tier: "reduced"` 完整降级。

## 2. 已执行命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `nsh` CLI 探测 | `which nsh \|\| ls -la /Users/glow/.nsh/bin/nsh /Users/glow/.local/bin/nsh` | `0` | 沙箱拦截：`/Users/glow/.local/bin/nsh: Operation not permitted`、`/Users/glow/.nsh/bin/nsh: Operation not permitted` |
| 静态审计（行数/禁项） | `python3` 检查 5 个文件 | `0` | `STATIC_AUDIT_PASS`（均 `<= 1000` 行，无 `numberOfLines`、无 `<svg`） |
| 临界阻尼数学校验 | `python3` 验算 `defaultSpatial`/`fastSpatial`/`sheetSettle` | `0` | `zeta=1.000329 / 1.001012 / 1.000298`（零过冲） |
| Git 状态检查 | `git status --short ...` | `0` | 仅 4 个 `M` + 1 个 `??`，未触及 `App.tsx`、`vendor/`、`flutter/` 及共享热点 |

## 3. 弹簧关键帧采样参考值（纯数学核验）

- `NAV_TAB_240ms`（`defaultSpatial`, `k=380, c=39, m=1`）：`[0.0, 0.5332, 0.8717, 0.9702, 0.9989, 1.0]`（`t=0,40,80,120,200,240ms`）
- `DETAIL_SHEET_300ms`（`sheetSettle`, `k=420, c=41, m=1`）：`[0.0, 0.2003, 0.4917, 0.7102, 0.9255, 1.0]`（`t=0,40,80,120,200,300ms`）
- `DETAIL_DIALOG_240ms`（`fastSpatial`, `k=620, c=49.85, m=1`）：`[0.0, 0.2656, 0.5974, 0.8075, 0.9735, 1.0]`（`t=0,40,80,120,200,240ms`）

## 4. 阻塞与剩余待宿主补跑步骤（达标后标 `VERIFIED`）

1. `cd nsh/workbench && nsh check --offline`
2. `cd nsh/workbench && nsh test Nsh68NavMotion.test.tsx Nsh68M3Motion.test.tsx Nsh68DrawerPopoverMotion.test.tsx ../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx`
3. 在具备 Zeron IPC / 实机渲染权的宿主环境采集真实 Flutter 与 NSH 的桌面与移动端截图及 `t = 0/40/80/120/200/300ms` keyframe filmstrip，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 输出四联图（核验 `MAE` 与 `Match(<=12)`）后再更新账本为 `VERIFIED`。
