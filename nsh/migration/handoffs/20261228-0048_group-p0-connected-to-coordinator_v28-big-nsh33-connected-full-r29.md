# Handoff: [V28-BIG-NSH33-CONNECTED-FULL-R29] Connected Group 全状态深化与无障碍/三主题闭环

- **Task**: `NSH-33`（`backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`）
- **From**: `@group-p0-connected`
- **To**: Coordinator
- **Date**: 2026-12-28T00:48:00-08:00
- **Status**: `In Progress` / `PARTIAL`（桌面 R3 `95.8%` 达标；移动 R3 `68.3%` 未达 95%）

## 审计与改动文件

1. `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
   - **复用确认**：水平分支 100% 委托 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` 与 `<ButtonGroupItem>`；`PtiloConnectedPillGroup` 无条件委托 `ConnectedButtonGroup`。
   - **合规确认**：`hex=0`、`numberOfLines=0`、零内联 `<svg>` 元素（唯一正则命中 `startsWith("<svg")` 为入参格式判别）。
   - **无障碍补齐**：水平 `<ButtonGroupItem>` 与垂直 `<Button>` 分支均补齐 `accessibilityLabel={item.tooltip ?? item.label}`（`a11y: 1 → 3`）。
2. `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.test.tsx`
   - ES import `resolveChromePalette`。
   - 新增 `"Connected Group R29 extraSmall/small/medium sizing, multi-select, RTL symmetry & 3-theme tokens"`（覆盖 `xs=32`/`s=36`/`m=40`/`l=48`、RTL 水平左右圆角镜像对称、多选独立全圆角拓扑与单项全圆角）。
   - 新增 `"Connected Group R29 Dark/Light/Energy three-theme palette separation"`（校验 `calm_m3e` 暗/亮与 `energy` 暗/亮表面及主色区分度）。
3. `nsh/migration/handoffs/20261228-0048_group-p0-connected-to-coordinator_v28-big-nsh33-connected-full-r29.md`（本文件）

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 初始扫描（4 文件） | repo root | `0` | 全部 `hex=0, nol=0`；无内联 `<svg>` 元素 |
| `python3` 补齐 `accessibilityLabel` + ES import 转换与复核 | repo root | `0` | `ConnectedButtonGroup.tsx` 与 `ConnectedGroup.test.tsx` 均 `hex=0, nol=0, braces=0 parens=0 brackets=0` |

## 阻塞与遗留

- 当前沙箱 `PATH` 无 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 `nsh test --offline ConnectedGroup.test.tsx`（需宿主机 / Zeron 复跑确认）。
- 移动端 R3 四联图仍为 `MAE=21.06 / Match(<=12)=68.3%`（标题折行与 `compact` 态未折叠为 `iconOnly`），整体继续维持 `In Progress` / `PARTIAL`。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
