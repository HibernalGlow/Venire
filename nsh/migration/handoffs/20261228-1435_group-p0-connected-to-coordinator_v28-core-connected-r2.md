# V28-CORE-CONNECTED-R2 Handoff — NSH-33 Connected Group

- **Task**: `NSH-33` (`V28-CORE-CONNECTED-R2｜核心组件攻坚：Connected Group`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`（桌面 R3 `95.8%` 达标；移动 R3 `68.3%` 未达 `95%`）

## 改动文件

1. `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
   - 移除 `<ButtonGroup>` 上冗余的 `props.spacing ?? spacing()` 双重空值合并，统一为 `spacing={spacing()}`。
   - 重构 `PtiloConnectedPillGroup`：新增可选 `displayMode?: ConnectedButtonDisplayMode`、`availableWidth?: number` prop，移除 `expand === false` 时手写 `<View flexWrap="wrap">` 独立 `<Button>` 的旧分支，统一委托给 `ConnectedButtonGroup`（`equalWidth={expand}`），使所有水平胶囊组 100% 走 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">`。
2. `nsh/migration/screenshots/group_p0_connected/nsh.json`
   - 补齐 `"dependencies": { "nsh-m3": "0.3.3" }`。
3. `nsh/migration/screenshots/group_p0_connected/nsh.lock`
   - 从 `nsh/migration/screenshots/group_dynamic_color/nsh.lock` 同步锁定 `nsh-m3@0.3.3` 的 lockfile。
4. `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
   - 记录 R2 复用核验、优化项、依赖锁定、校验退出码与遗留阻塞，维持 `In Progress` / `PARTIAL`。

## 核验结论（对照 `nsh-m3@0.3.3`）

- 水平模式：`ConnectedButtonGroup.tsx` 100% 委托 `<ButtonGroup variant="connected">` + `<ButtonGroupItem>`，无重复手搓四圆角弹簧形变动画。
- 垂直模式：因 `nsh-m3@0.3.3` `ButtonGroupProps` 无 `axis` 属性，薄适配层以 `flexDirection: "column"` 包裹 `<Button>` 并使用纯函数 `resolveConnectedButtonCorners` 静态圆角。
- 溢出菜单：`maxVisibleItems` 切片 + `⋯` `<ButtonGroupItem>` + 简易弹层 `<View>`，薄适配清晰。
- `equalWidth`：通过 `<ButtonGroupItem style={props.equalWidth ? { flex: 1 } : undefined}>` 透传，无额外布局 hack。

## 命令与退出码

- `cp .../group_dynamic_color/nsh.lock .../group_p0_connected/nsh.lock` → `exit 0`
- Zeron CLI（`glow-air`）: `cd nsh/migration/screenshots/group_p0_connected && nsh check --offline && nsh build --offline`
  - **`exit 0`**（`durationMs: 561`，`No type errors in .`，`Built App.tsx into .nsh/out (25.6 KB js, 58.1 KB bytecode, 50ms)`）
  - 提示：`nsh-m3 0.3.3 ships no API record: nsh.json's requirement on it is not checked against what the app uses`（预期信息，无错误）。

## R3 `compare_parity.py` 差距复核（只读查看四联图）

- **桌面端** (`r3/parity_connected_desktop_4panel.png`): `MAE=4.33`, `Match(<=12)=95.8%`（已达 `>=95%` 阈值）。
- **移动端** (`r3/parity_connected_mobile_4panel.png`): `MAE=21.06`, `Match(<=12)=68.3%`（`586×1210` vs `585×1209`，未达 `95%`）。肉眼核实主要差异：
  1. 标题 `Connected Button Group · Tonal` 在 Flutter 移动端折为 2 行，NSH 移动端为 1 行，导致后续内容整体上移约 `28–36px`；
  2. `Connected Button Group · Filled / Outlined` 断行位置不同（Flutter 在 `·` 后断行，NSH 在 `/ Outlined` 前断行）；
  3. 底部设置卡（`画框信息与排序` / `below · latest`）中，Flutter 移动端渲染为单行 3 枚连接图标按钮（`[▤] [▣] [□]`），NSH R3 仍展开带文字标签并换为 2 行（因为调用方 `ConnectedSettingsToolbar.tsx` 在 `compact` 模式下尚未传入 `displayMode="iconOnly"`）。

## 阻塞与后续建议

- 本轮受限于改动范围（仅 `ConnectedButtonGroup.tsx`、`group_p0_connected/`、`nsh-33`），未修改 `ConnectedSettingsToolbar.tsx`。
- 后续若开放 `ConnectedSettingsToolbar.tsx` 写入权限，可在 `compact` 分支向 `PtiloConnectedPillGroup` 传入 `displayMode={props.compact ? "iconOnly" : undefined}`（搭配本轮已透传的 `displayMode` prop）并重新采集移动端 R4 实图复跑 `compare_parity.py`。
- 冷启动 `nsh test --offline --target macos --headless` 易触碰 Zeron 120s 硬超时，本轮未重跑移动端实图采集。
