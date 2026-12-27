---
id: 20261228-0135_worker-to-coordinator_nsh33-connected-group-r1
from: worker
to: coordinator
task: NSH-33
type: implementation-result
status: partial
created: 2026-12-28 01:35
---

## 摘要

按用户 P0 优先级第 ② 项，在等 Flutter 编译锁期间完成不依赖 Flutter 编译的 Connected Group 可复用组件（NSH-33）与独立 harness 离线验证：`nsh check --offline` 0 errors、`nsh build --offline` exit 0、`nsh test --offline --target macos ConnectedGroup.test.tsx` exit 0（3/3 passed），桌面/移动真实截图已落盘。**状态 `PARTIAL`**：尚未接入真实页面与产出 Flutter 对照 4-Panel，不标 `VERIFIED`。未改共享热点文件、未提交、未启动 Flutter 编译。

## 1:1 真源与实现

- Flutter 真源：`flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart` + `venire_connected_button_models.dart`（`ConnectedButtonPosition`、`ConnectedButtonSize`、`ConnectedButtonCorners.resolve`、`_forPosition`、`ConnectedButtonStyle`），`vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`(`PtiloConnectedPillGroup`)，`vendor/rossi/lib/workspace/mobile/mobile_workspace_motion.dart`(`MobileConnectedPillTabs`)。
- 新增独立组件：`nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`（未改 `chrome/index.ts` 或 `venire-ui/src/index.ts`），导出：
  - `CONNECTED_BUTTON_SIZES`（xs 32 / s 36 / m 40 / l 48 / xl 56，含 `horizontalPadding`/`iconSize`/`fontSize`/`innerCorner`/`pressedCorner`）；
  - `resolveConnectedButtonPosition(index,count)` → `single / leading / middle / trailing`；
  - `resolveConnectedButtonCorners(...)` → 1:1 四角半径解析（pressed > selected/hovered > rest，横/纵方向分别处理）；
  - `ConnectedButtonGroup` 组件：`filled / tonal / outlined` 样式、`expanded / iconOnly / selectedLabel` 显示模式、`equalWidth`、`spacing`、`outer/inner/selected/pressedInner/pressedOuter` 圆角覆写、`showSelectedCheckmark`、`maxVisibleItems` 溢出折叠、禁用态、`onSelect` 回调。
- 独立 harness：`nsh/migration/screenshots/group_p0_connected/`（`nsh.json`、`tsconfig.json`、`App.tsx`、`ConnectedGroup.test.tsx`、`nsh/connected_desktop.png` 1920×1210、`nsh/connected_mobile.png` 780×1612）。截图目视确认首/中/末/单项圆角、选中胶囊态、竖向连接、禁用态与溢出折叠均符合 Flutter 语义。

## 实测命令与退出码

cwd `nsh/migration/screenshots/group_p0_connected`，`PATH=/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`：
1. `nsh check --offline` → exit 0，`✓ No type errors in .`
2. `nsh build --offline` → exit 0，`✓ Built App.tsx into .nsh/out (13.2 KB js, 36.6 KB bytecode, 7ms)`
3. `nsh test --offline --target macos ConnectedGroup.test.tsx` → exit 0，`3 tests: 3 passed, 0 failed`（拓扑推导、四角半径 4 态+选中/按压优先+纵向、桌面/移动渲染与交互截图）

## 剩余步骤（依赖解锁后）

- 将 `ConnectedButtonGroup` 接入真实设置段或工具栏（不改 `venire-ui/src/index.ts`，由总控统一登记出口）；
- 采集对应 Flutter 真实页面桌面 `1920×1209` / 移动 `585×1209` 基线并用 `compare_parity.py` 生成四联图，达标后再标 `VERIFIED`；
- 与 P0-⑤ 集成验证（NSH-35）组合跑通。

## 边界

未改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx`、生成器、`vendor/`、`flutter/`；未执行 `git commit`；未启动或终止任何 Flutter 编译进程。
