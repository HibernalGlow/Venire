# V28-CORE-NSH33-CONN-R21 Handoff — NSH-33 Connected Group

- **Task**: `NSH-33` (`V28-CORE-NSH33-CONN-R21`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`（桌面 R3 `95.8%`；移动 R3 `68.3%`）

## 审计结论

范围：`ConnectedButtonGroup.tsx`、`ConnectedSettingsToolbar.tsx`、`ConnectedScene.tsx`、`ConnectedGroup.test.tsx`

- `numberOfLines`：**0**
- `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` 复用：水平模式与 `PtiloConnectedPillGroup` 均 100% 委托原生 `<ButtonGroup variant="connected">` + `<ButtonGroupItem>`。
- `ConnectedButtonGroup.tsx` 硬编码 hex 色值：**0**。

## 改动文件

1. `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`
   - L49 硬编码 `isDark() ? "#1A1D16" : "#F3F5EA"` 替换为 `palette().surfaceContainer`。
2. `nsh/migration/screenshots/group_p0_connected/ConnectedScene.tsx`
   - 接入 `VENIRE_EXPRESSIVE_SURFACES`，将硬编码 `#E2E3D8` / `#191D16` / `#11140E` / `#F9FAEF` 替换为 `palette().onSurface` 与 `palette().canvas`。
3. `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.test.tsx`
   - 新增 `Connected Group size specs scale monotonically across xs/s/m/l/xl`（5 档尺寸单调递增与基准高度断言）。
   - 新增 `Connected Group R21 disabled segment ignores press while selected state updates`（选中态更新与禁用项忽略点击断言）。
4. `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
   - 追加 `V28-CORE-NSH33-CONN-R21` 记录，维持 `In Progress` / `PARTIAL`。

## 命令与退出码

- `python3` 审计扫描脚本 → **`exit 0`**
- `python3` 批量补丁（3 文件）→ **`exit 0`**
- Zeron CLI（`glow-air`）`cd nsh/migration/screenshots/group_p0_connected && nsh check --offline && nsh build --offline` → **`exit 0`**（`durationMs: 533`，`✓ No type errors in .`，`Built App.tsx into .nsh/out (27.1 KB js, 65.2 KB bytecode, 32ms)`）。

## 阻塞

- 移动端 R3 四联图仍为 `MAE=21.06 / Match(<=12)=68.3%`，且本轮未在宿主重跑 `nsh test --offline --target macos --headless` 实图采集（冷启动易触碰 Zeron 120s 硬超时），整体维持 `PARTIAL`。
