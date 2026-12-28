# V28-CORE-CONNECTED-R3 Handoff — NSH-33 Connected Group

- **Task**: `NSH-33` (`V28-CORE-CONNECTED-R3｜核心组件：Connected Group 垂直/溢出核验`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`（桌面 R3 `95.8%`；移动 R3 `68.3%`）

## 改动文件

1. `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
   - **垂直分支溢出触发器修复**：此前 `direction="vertical"` 且 `hasOverflow()` 为真时，`renderedCount()` 已计入 `+1` 溢出位但未渲染触发按钮，导致垂直溢出菜单无法展开且最后一项错误保持 `innerCorner`。已补齐尾部 `<Button testID="connected-segment-__overflow__">`（按 `trailing` 槽位计算静态圆角，`selected: overflowOpen()`，点击切换 `overflowOpen`）。
   - **溢出菜单锚定优化**：`renderOverflowMenu()` 增加 `alignSelf: direction() === "horizontal" ? "flex-end" : "stretch"`、`minWidth: 120`、`rowGap: 4`，水平模式锚定尾部 `⋯` 槽位而非拉满整行。
2. `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.test.tsx`
   - 新增单测：`Connected Group vertical topology includes middle and trailing overflow slot`（覆盖垂直 2 可见 + 1 溢出位 `leading`/`middle`/`trailing` 与展开态圆角）。
   - 新增交互测试：`Connected Group R3 overflow menu toggles hidden items and preserves equalWidth toolbar`（验证 `connected-tonal` 点击 `⋯` 后显示/收起 `我的` 与 `设置`，且设置栏保持可见）。
3. `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
   - 追加 `V28-CORE-CONNECTED-R3` 核验与测试记录，维持 `In Progress` / `PARTIAL`。

## 复用与薄适配边界复核（对照 `nsh-m3@0.3.3`）

- **水平模式**：100% 复用 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` 与 `<ButtonGroupItem>`，无重复手搓四圆角弹簧形变动画。
- **垂直模式**：因 `nsh-m3@0.3.3` `ButtonGroupProps` 无 `axis` 属性，薄适配包裹 `<Button>` 并通过纯函数计算静态圆角，现已对齐 `hasOverflow()` 触发按钮与 `renderedCount()`。
- **溢出菜单**：薄适配以 `maxVisibleItems` 切片 + `⋯` 触发器 + 尾部锚定 `<View>` 弹层实现。
- **`equalWidth`**：仅透传 `style={props.equalWidth ? { flex: 1 } : undefined}` 到 `<ButtonGroupItem>`。

## 命令与退出码

- `python3` 补丁 `ConnectedButtonGroup.tsx` → **`exit 0`**（`CONNECTED_PATCH_OK`）
- `python3` 补丁 `ConnectedGroup.test.tsx` → **`exit 0`**（`TEST_PATCH_OK`）
- Zeron CLI（`glow-air`）: `cd nsh/migration/screenshots/group_p0_connected && nsh check --offline && nsh build --offline`
  - **`exit 0`**（`durationMs: 678`，`No type errors in .`，`Built App.tsx into .nsh/out (27.0 KB js, 65.1 KB bytecode, 61ms)`）
  - 提示：`nsh-m3 0.3.3 ships no API record: nsh.json's requirement on it is not checked against what the app uses`（预期提示）。

## 阻塞

- 冷启动 `nsh test --offline --target macos --headless` 易触碰 Zeron 120s 硬超时，新增交互测试已完成类型检查与构建但**尚未在宿主实跑断言**。
- 移动端 R3 四联图仍为 `MAE=21.06 / Match(<=12)=68.3%`，且调用方 `ConnectedSettingsToolbar.tsx` 仍超出本轮改动白名单。
