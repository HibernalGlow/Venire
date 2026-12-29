---
id: 20261230-r93_hel-nsh42-mobile-test
from: r93_hel
to: coordinator
task: NSH-42
type: handoff
status: open
created: 2026-12-29 08:15
---

## 摘要

按 `[V29-R93-HEL-NSH42-MOBILE-TEST]` 要求，新增纯 `nsh/test` 单测 `nsh/workbench/Nsh42MobileParity.test.ts`（448 行，零 `node:*` 导入，未修改任何源码、`App.tsx`、`vendor/` 或共享热点文件），锁定移动端 Skwir（`wulfperl`）Tab 默认隐藏、安全区回退边界与预测性返回契约。未执行 `git commit`。

## 实测与验收证据

- 目标源码只读核对：
  - `nsh/workbench/src/freyaSharedStore.ts`：`resolveMobileDockTabs(ws = activeWorkspace(), includeWulfperl = false)` 默认隐藏 `"wulfperl"`；桌面端 `resolveDesktopDestinations()` 默认 `includeWulfperl = true`。
  - `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.ts`：`MOBILE_DOCK_OUTER_HEIGHT_PX = 64`、`MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX = 14`、`MOBILE_DOCK_MAX_CLEARANCE_PX = 104`，`normalizeSafeAreaBottom` / `resolveMobileDockBottomOffset` / `resolveMobileBottomPadding`。
  - `nsh/workbench/src/appMobileShell.ts`：`normalizeSafeAreaEdge` / `normalizeSafeAreaEdges` / `createAppMobileSafeArea` / `toPredictiveBackNavId` / `createAppRootBackHandler` / `bindAppRootBackHandler`。
  - `nsh/workbench/src/predictiveBackPolicy.ts`：`resolvePredictiveBackStep`（8 级消费顺序 + `yield_to_system`）与 `createPredictiveBackDispatcher`（冷却防抖守卫）。
- 新增单测 `nsh/workbench/Nsh42MobileParity.test.ts` 覆盖 8 组用例：
  1. `NSH-42 #1`：默认空 KV、遗留 `navigation.mobileDockTabOrder`、遗留 `ptiloExtensions.mobileDockProfile`、空数组回退均默认隐藏 `wulfperl`。
  2. `NSH-42 #2`：站点级 `navigation.siteDockLayouts` 默认隐藏 `wulfperl`，显式 `includeWulfperl = true` 时按序放行。
  3. `NSH-42 #3`：显式 `includeWulfperl = true`、`mobileDockHiddenTabs` 覆盖抑制、5 槽位上限不追加 `wulfperl`，以及桌面端默认保留 `wulfperl` 对照。
  4. `NSH-42 #4`：`mobileDockLayout` 非法值（`undefined`/`0`/负数/`NaN`/`±Infinity`）、小数取整、函数式 getter、`fallback`/`base` 覆盖边界。
  5. `NSH-42 #5`：`createAppMobileSafeArea` 零/null 安全区保持 `0`（不回退硬编码 32/20）、横屏切口、IME 弹出隐藏 dock 与收起恢复。
  6. `NSH-42 #6`：`resolvePredictiveBackStep` 完整 8 级优先级（`close_search_overlay` → `close_modal` → `close_drawer` → `close_popover` → `close_detail_submodule` → `close_detail` → `close_settings_subpage` → `return_recommend` → `yield_to_system`）及输入快照不可变性。
  7. `NSH-42 #7`：`createPredictiveBackDispatcher` 防抖窗口（`< cooldownMs` 吞并、`=== cooldownMs` 放行）及负数/`NaN` 冷却安全降级。
  8. `NSH-42 #8`：`toPredictiveBackNavId` 映射、`bindAppRootBackHandler` 4 级回调链 + 根节点返回 `false` + 幂等清理 `dispose()`，以及缺省 `BackHandler` 时 `createAppRootBackHandler` 降级。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：N/A（本轮仅补纯单测）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：N/A。
- 测试命令与结果：
  - 静态检查：`wc -l /Users/glow/Base/Code/Freya/Venire/nsh/workbench/Nsh42MobileParity.test.ts` → `448` 行（<=1000）；`grep -n "from \"node:" ...` → `ZERO_NODE_IMPORTS`（exit 0）。
  - 单测运行：`/Users/glow/.nsh/bin/nsh test Nsh42MobileParity.test.ts` → exit `126`，`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未挂载 `/Users/glow/.nsh/bin`，待宿主复跑）。

## 涉及改动文件

- `nsh/workbench/Nsh42MobileParity.test.ts`（新增，448 行，纯 `nsh/test`）
- `nsh/migration/handoffs/20261230-r93_hel-nsh42-mobile-test.md`（本文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑：`cd nsh/workbench && nsh test Nsh42MobileParity.test.ts` 确认 8/8 通过。
