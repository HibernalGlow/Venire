---
id: 20261228-1239_group-page-discover-to-coordinator_v28-m3e-batch4b-r1
from: group-page-discover
to: coordinator
task: V28-M3E-BATCH4B-R1
type: handoff
status: open
created: 2026-12-28 12:39
---

## 摘要

已完成 M3E Batch 4b 共享起点跨栏飞行与自动布局弹簧容器的独立实现：新增 `nsh/packages/venire-ui/src/components/expressive/VenireAutoMotion.tsx`，复用 `expressive_motion` 的临界阻尼弹簧与 `buildVenireLayoutSpring`。经 `nsh check --offline` 校验零类型错误（`EXIT_CODE=0`），未修改 `expressive/index.ts`、`App.tsx`、`pages/`、`theme.json`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：
  - 对照 `flutter/packages/venire_design_system/lib/src/motion/venire_shared_origin.dart`：
    - 落地 `VenireSharedOriginRegistry`（支持 `register` / `unregister` / 同步 `peek` / 异步 `measure`、最新可见锚点优先、最小尺寸 `12dp`、排除重叠矩形 `24dp` 阈值）。
    - 落地 `VenireSharedOriginContext` / `VenireSharedOriginScope` / `useVenireSharedOriginRegistry` / `VenireSharedOriginAnchor`（支持按需 `ViewRef.measure()` 与可选 NSH 原生 `sharedElement` + `sharedTransition`）。
    - 落地纯函数 `resolveSharedFlightFrame` 与 `shouldLaunchSharedFlight`（对齐 Dart 弧线抬升 `-14dp * 4t(1-t)`、末尾 `0.82` 淡出、`18dp` 最小起飞阈值与阴影渐变）及 `VenireSharedFlightOverlay`（基于 NSH `<Overlay>` 与 `evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.sharedFlight, ...)`，仅 `rich` 档位启用）。
  - 对照 `flutter/packages/venire_design_system/lib/src/motion/venire_auto_layout.dart`：
    - 落地 `VenireAutoLayout`（垂直/水平 FLIP 弹簧容器，复用 `buildVenireLayoutSpring` 的临界阻尼 `update` 相位触发 `ref.animateLayout` / `LayoutAnimation.configureNext`）。
    - 落地 `VenireAutoSize`（语义角色驱动尺寸平滑形变容器，`off`/`reduced` 档位直接零开销透传 `children`）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：N/A（本轮为独立动效容器新建）
- Motion Keyframe Filmstrip（路径或 `N/A`）：N/A
- 测试命令与结果：
  - 在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_batch4b_check.tsx` re-export `VenireAutoMotion.tsx` 并执行 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（执行后立即删除临时文件）：
    - 退出码：`0`
    - 输出：`✓ No type errors in .`

## 涉及改动文件

- 新增：`nsh/packages/venire-ui/src/components/expressive/VenireAutoMotion.tsx`
- 新增（本交接单）：`nsh/migration/handoffs/20261228-1239_group-page-discover-to-coordinator_v28-m3e-batch4b-r1.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 合入并在 `nsh/packages/venire-ui/src/components/expressive/index.ts` 中导出 `VenireAutoMotion` 相关组件与纯函数。
- [ ] 在具备 `cargo` 的本机环境运行完整 `nsh test --offline --target macos` 及跨栏飞行/自动布局运行态动画验证。
