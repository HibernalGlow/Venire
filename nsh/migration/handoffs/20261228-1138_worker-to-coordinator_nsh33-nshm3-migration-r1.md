---
id: 20261228-1138_worker-to-coordinator_nsh33-nshm3-migration-r1
from: worker
to: coordinator
task: NSH-33
type: migration-result
status: partial
created: 2026-12-28 11:38
---

## 摘要

`[V28-M3-NSH33-R1]` 已按 `nsh-m3@0.3.3` 真实导出类型（`nsh/workbench/.nsh/types/nsh-m3.d.ts`）完成 `ConnectedButtonGroup.tsx` 底层切换：水平模式改为原生 `<ButtonGroup variant="connected">` + `<ButtonGroupItem>` + `<Icon>`，垂直回退与 `PtiloConnectedPillGroup` 非展开态改为包裹 `nsh-m3` `<Button>`。既有 R1–R3 截图与对比证据完整保留（桌面 R3 `MAE=4.33 / Match(<=12)=95.8%`，移动 R3 `MAE=21.06 / Match(<=12)=68.3%`）。

## 改动文件（严格在写域内）

- `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
  - **已切至 `nsh-m3@0.3.3` 原生组件**：
    - 水平连接组：`<ButtonGroup variant="connected" size={props.height ?? M3_SIZE_MAP[sizeKey()]} spacing={props.spacing ?? spacing()}>` + `<ButtonGroupItem>`，四圆角拓扑、邻接挤压与 M3E 弹簧形变交由 `nsh-m3` 原生处理。
    - 图标渲染：`<Icon source={svg} size={spec().iconSize} />`，内置 10 个常用旧版符号（`⌂ ◇ ⌕ ☺ ⚙ ⋯ ✓ ▤ ▣ □`）的最小 Material SVG 映射（同时兼容直接传 `<svg...>` 字符串）。
    - `PtiloConnectedPillGroup` 非展开态（`expand={false}`）：改用 `nsh-m3` `<Button variant={selected ? "tonal" : "outlined"} shape={selected ? "round" : "square"}>`。
    - `direction="vertical"` 回退（`nsh-m3@0.3.3` `ButtonGroup` 暂未暴露 `axis`/`direction` prop）：改用纵向容器包裹 `nsh-m3` `<Button>` 并复用 `resolveConnectedButtonCorners`。
  - **仅保留领域薄适配层**：
    - `maxVisibleItems` 溢出切片 + 纯图标 `⋯` `<ButtonGroupItem>` + 溢出菜单弹层。
    - `equalWidth`（`style={{ flex: 1 }}`）与 `collapseLabelsOnOverflow` + `availableWidth` 窄屏降级。
    - `showSelectedCheckmark`（选中无图标时注入 `✓` SVG `<Icon>`）。
    - 全部对外导出类型与函数签名保持 100% 向后兼容。

## 真实 `nsh-m3@0.3.3` API 核对发现

基于 `nsh/workbench/.nsh/types/nsh-m3.d.ts`：
- `ButtonGroupProps`：`variant?: "standard" | "connected"`、`size?: "extraSmall" | "small" | "medium" | "large" | "extraLarge" | number`、`spacing?: number | null`、`children?: JSX.Element`。**无 `axis`/`direction` prop**（因此垂直组暂用 `<Button>` 纵向薄回退）。
- `ButtonGroupItemProps`：`label: string`、`leadingIcon?: JSX.Element`、`selected?: boolean`、`disabled?: boolean`、`onPress?: () => void`。
- `IconProps`：`source: string`（SVG 字符串）、`size?: number | null`、`color?: IconColor | null`。
- `nsh-m3` `ButtonSize` 映射：`xs → "extraSmall"`, `s → 36`, `m → "small"`, `l → "medium"`, `xl → "large"`。

## 实测命令与结果

1. Zeron MCP `run_command`：`cd nsh/workbench && nsh check --offline`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）
   - `venire-ptilo-native`：✓ Checked (`2.2s`)
   - `venire-skwir-native`：✓ Checked (`6.9s`)
   - `venire-wulfperl-native`：✓ Checked (`1.4s`)
   - `Building 4 Rust crates…` 在 `120s` 超时（首次全量编译 `nsh-m3@0.3.3` 及其依赖 crate 未在 120s 内完成）。
   - 直接在默认沙箱 shell 运行 `nsh check --offline` 因缺少 `cargo` 报 `os error 2`，需经 Zeron MCP 带 `~/.cargo/bin` 执行。
2. 独立 harness `nsh/migration/screenshots/group_p0_connected/nsh.json` 尚未声明 `"nsh-m3": "0.3.3"`（为遵守写域与锁文件边界本轮未擅自改动）。待 coordinator 在 `workbench` 首编完成或同步独立 harness 依赖后，即可复跑 R4 `nsh check/build/test` 与新四联图验收。

## 边界确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 保留全部 R1–R3 源码与截图验证证据，未执行 `git commit`。
