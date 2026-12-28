# Handoff: V28-M3E-BATCH3C-R1 — VenireControlDial & VenireNonModalSideDrawer

- **From**: `group-page-recommend`
- **To**: `coordinator`
- **Task**: `[V28-M3E-BATCH3C-R1]`
- **Date**: `2026-12-28T20:40`
- **Status**: `READY_FOR_INDEX_WIRE`（类型检查通过；未改动 `expressive/index.ts`，待总控统一导出合入）

## 1. 新增文件（严格遵守写域）
- `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx`
- `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx`
- 本交接文件：`nsh/migration/handoffs/20261228-2040_group-page-recommend-to-coordinator_v28-m3e-batch3c-r1.md`

**未改动**：`expressive/index.ts`、`App.tsx`、`pages/`、`theme.json`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
注：`nsh/migration/screenshots/group_page_recommend/tsconfig.json` 仅在执行 `nsh check --offline` 期间临时加入两个新文件路径，验证完成后已原样恢复。

## 2. Dart 真源对照与 `nsh-m3@0.3.3` / Batch 1-2 复用

### `VenireControlDial.tsx`（对照 `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial.dart`）
- **导出符号**：
  - `VenireControlDialPlacement` / `VenireControlDialBarDisplayMode` / `VENIRE_DIAL_PLACEMENT_META`
  - `resolveVenireDialPlacement`（`auto` 在手机端解析为 `dial_bottom_left`，桌面端解析为 `bar_bottom_center`）
  - `isVenireDialBarPlacement` / `isVenireDialRightAnchored`
  - `computeVenireDialInwardAngles`（`1→[45]`、`2→[15,75]`、`3→[0,45,90]`、`4→[0,45,90,115]`、`>=5→linspace(-10,120,count)`，右侧锚点镜像 `180 - deg`）
  - `VENIRE_DIAL_DEFAULTS` / `normalizeVenireDialBindings` / `encodeControlDialBindings` / `decodeControlDialBindings`（兼容旧 4 槽键：`horizontal`、`diagonal`、`up`、`extra`、`longPress`）
  - `VenireControlDialThumb`（`size=58`、`radius=size*0.35`）
  - `VenireControlDial`（双模：底部连接式工具栏 / 扇形展开转盘，支持 `expanded` / `iconOnly` / `selectedLabel`）
  - `VenireControlDialPreview`（`168px` 实时预览舞台：`实时预览 · ...` + `N 扇叶 · Rxx`）
- **复用组件**：`nsh-m3@0.3.3` `ButtonGroup`（`variant="connected"`）、`ButtonGroupItem`、`IconButton`（`filled`/`tonal`/`text`）、`Badge`、`Shape`（`cookie7Sided`/`softBurst`/`circle`）、`Icon`（使用内联 Material SVG 字符串，避免未校验的 `nsh-m3/icons/rounded` 命名导出）；Batch 1/2 `VenireSuperellipseSurface`、`VENIRE_SHAPE_TOKENS`、`useVenireExpressiveTheme`、`useVenireMotion`、`configureVenireLayoutSpring`。

### `VenireNonModalSideDrawer.tsx`（对照 `flutter/packages/venire_design_system/lib/src/ui/venire_non_modal_side_drawer.dart`）
- **导出符号**：
  - `VenireNonModalSideDrawerVariant`（`"landscapeSplit" | "desktopInspector"`）
  - `computeVenireSideDrawerWidth`（默认 `landscapeSplit=320`、`desktopInspector=340`，钳制至 `220..clamp(maxWidth * 0.52, 220, 440)`）
  - `VenireNonModalSideDrawer`（无全屏暗色 modal scrim / `ModalBarrier`；`28px` `VENIRE_SHAPE_TOKENS.extraLargeIncreased` 连续圆角容器；`landscapeSplit` 开启且动效允许时主内容右退让并轻缩放 `0.97`，`desktopInspector` 仅右退让 `scale=1.0`；支持 `dismissOnContentTap` 与 `onDismiss`）
- **复用组件**：`nsh-m3@0.3.3` `Divider`（`orientation="horizontal"`, `inset="inset"`）、`IconButton`（`variant="text"`）、`Icon`；Batch 1/2 `VenireSuperellipseSurface`、`VENIRE_SHAPE_TOKENS`、`useVenireExpressiveTheme`、`useVenireMotion`、`configureVenireLayoutSpring`。

## 3. 验证命令与退出码
- 在 `nsh/migration/screenshots/group_page_recommend/` 执行：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（首次捕获 10 处类型问题并修复：`Pressable`→`View` + `role="button"`、`signal` 写入改用 `.set(...)`、`IconButton` `variant="standard"`→`"text"`、移除 NSH JSX 不支持的 `key` 属性）
  - 复跑 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`：**`exit_code=0`**（`✓ No type errors in .`）

## 4. 阻塞与后续建议
- **环境限制（同前）**：当前沙盒下无法跑 `nsh test --offline --target macos --headless`（`Operation not permitted`）以及 `nsh/workbench` 下的 `cargo metadata`。
- **待 coordinator 合入**：请在 `nsh/packages/venire-ui/src/components/expressive/index.ts` 统一导出 `./VenireControlDial` 与 `./VenireNonModalSideDrawer`，并在无沙盒环境补跑 headless 截图与视觉验收。
