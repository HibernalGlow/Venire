---
id: 20261229-r77_hel-nsh59-dragdelta
from: group-audit-r77-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

## 摘要

已核查 `r76_hel-nsh59-recheck` 标出的 `nsh/workbench/src/DesktopDetailSidebarHost.tsx:227` `onDragDelta={() => {}}`：确认上游契约与组件均已具备完整位移与停靠吸附接口（`FloatingPoint`、`clampFloatingPosition`、`computeSidebarLayoutMetrics`、`PtiloFloatingDragHeaderProps.onDragDelta/onDragEnd`），同时发现 `PtiloFloatingDragHeader` 内部尚未绑定手势事件。已完成两层最小闭环接线：为 `DesktopDetailSidebarHost` 补齐 `floatingPosition` 状态/受控回调/绝对定位/吸附切换，并在 `PtiloFloatingDragHeader` 左侧拖拽握把区域接线 surface 坐标（`e.pageX`/`e.pageY`）`onTouchStart`/`onTouchMove`/`onTouchEnd`/`onTouchCancel` 位移派发。未执行 `git commit`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`nsh/migration/handoffs/20261229-r76_hel-nsh59-recheck.md`、`nsh/packages/venire-ui/src/components/detail/detail_sidebar_modes_contract.ts`、`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` 及 `nsh/workbench/src/DesktopDetailSidebarHost.tsx`。
- 4-Panel Parity：N/A（本轮为 `fullFloating` 拖拽位移闭环接线，未改动视觉样式或采集四联图）。
- Motion Keyframe Filmstrip：N/A。
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/.nsh/bin/nsh test PtiloDetailSidebarModes.test.tsx`（exit `126`）：沙箱拦截 `/Users/glow/.nsh/bin/nsh: Operation not permitted`（待宿主环境复跑）。
  - `wc -l nsh/workbench/App.tsx`（exit `0`）：`437` 行（符合 `AGENTS.md` `<= 600` 行红线）。
  - `wc -l` 改动文件：`PtiloDetailSidebarModes.tsx` `933` 行、`DesktopDetailSidebarHost.tsx` `434` 行（均 `<= 1000` 行）。
- 验收状态：因沙箱拦截 `~/.nsh` 无法在本次运行执行 `nsh test`，**不标为 `VERIFIED`**，待宿主复跑通过后更新。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
  - 在 `PtiloFloatingDragHeader` 中新增 `dragging` signal 与 `lastPageX`/`lastPageY`（使用 surface 坐标 `e.pageX`/`e.pageY`，避免面板随 `left`/`top` 移动时产生坐标反馈抖动）。
  - 仅在左侧 `testID="ptilo_floating_drag_handle"` 区域绑定 `onTouchStart`/`onTouchMove`/`onTouchEnd`/`onTouchCancel` 并调用 `e.stopPropagation()`，右侧 4 个快捷按钮（停靠左/居中/停靠右/关闭）保持独立不受影响。
  - 拖拽进行中派发 `props.onDragDelta(dx, dy)`，结束/取消时派发 `props.onDragEnd?.()`。
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
  - 导入 `clampFloatingPosition` 与 `type FloatingPoint`。
  - 新增可选受控属性 `floatingPosition?: () => FloatingPoint | undefined` 与 `onChangeFloatingPosition?: (pos: FloatingPoint) => void`，及本地兜底 `localFloatingPos` signal。
  - 将 `floatingPosition: currentFloatingPos()` 传入 `computeSidebarLayoutMetrics(...)`。
  - 新增 `handleFloatingDragDelta`（使用 `clampFloatingPosition` 限制在视口边距内并同步本地与受控回调）与 `handleFloatingDragEnd`（命中 `metrics().snapHint` 时调用 `props.onChangeMode(snap)`）。
  - `mode === "fullFloating"` 时为面板应用 `{ position: "absolute", left: m.left, top: m.top }`（`floatingCenter` 维持居中）。
  - 将 `onDragDelta={() => {}}` 替换为 `onDragDelta={handleFloatingDragDelta}` 与 `onDragEnd={handleFloatingDragEnd}`。
- 注：`DesktopDetailSidebarHost.tsx` 第 128 行 `art.imageUrl` → `art.previewUrl` 为工作区既有改动，非本轮修改。未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主环境复跑：`/Users/glow/.nsh/bin/nsh test PtiloDetailSidebarModes.test.tsx`（在 `nsh/packages/venire-ui/src/components/detail` 下）。
- [ ] 如需跨会话持久化 `fullFloating` 坐标，在上层调用 `DesktopDetailSidebarHost` 时传入 `floatingPosition` / `onChangeFloatingPosition`。
- [ ] 后续可在桌面端验证真实鼠标拖拽手感，并视需要补充 `PtiloFloatingDragHeader` 拖拽单测用例。
