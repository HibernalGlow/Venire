---
id: 20261231-0432_group-p0-connected-to-coordinator_v29-r227-hel-nsh33
from: group-p0-connected
to: coordinator
task: NSH-33
marker: V29-R227-HEL-NSH33
type: verification-and-fix
status: partial
created: 2026-12-31 04:32
---

# V29-R227-HEL-NSH33 Handoff — NSH-33 Connected Group

## 核对结论（任务卡与 Flutter 原版源码对照）

- **任务卡**: `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`（`ordinal: 33000`, `dependencies: []`, `status: In Progress`）
- **Flutter 原版源码核对**:
  - `flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_models.dart`
  - `flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart`
  - 确认 5 档尺寸（`xs=32`, `s=36`, `m=40`, `l=48`, `xl=56`）、4 种拓扑（`single/leading/middle/trailing`）、3 样式（`filled/tonal/outlined`）、3 显示模式（`expanded/iconOnly/selectedLabel`）、圆角优先级（`pressed > selected/hovered > resting`）。
- **NSH 复用与薄适配核对** (`nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`):
  - 水平模式与 `PtiloConnectedPillGroup` 100% 委托 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` + `<ButtonGroupItem>`。
  - 垂直模式因 `nsh-m3@0.3.3` `ButtonGroupProps` 无 `axis` 属性，保留纵向薄回退并已含尾部溢出触发按钮与静态圆角计算。

## 改动文件（严格在写域内，未触碰共享热点文件）

1. `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`
   - **修复移动端设置卡分组未折叠为图标态的差异根因**：向 `<PtiloConnectedPillGroup>` 显式传入 `displayMode={props.compact ? "iconOnly" : "expanded"}`。
   - 对比 `r3/parity_connected_mobile_4panel.png` 可见：Flutter 移动端基线将 `图下信息 / 叠层标题 / 纯净画框` 折叠为单行纯图标按钮组，而修复前 NSH 移动端因未传 `displayMode="iconOnly"` 折成两行。
2. `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.r227.test.tsx`（本轮隔离副本，不覆盖 `r3/`）
   - 将截图输出目录隔离为 `r227/`。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → **`exit 0`**（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
2. `custom_local_mcp__zeron:run_command` / `list_devices` → **`client.mcp_failed`**（`ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)`）
3. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → **`exit 1`**（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）
4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh build --offline`
   - **构建成功**：`✓ Built App.tsx into .nsh/out (27.1 KB js, 68.9 KB bytecode, 81ms)`（跳过 online type-check 因沙箱无 DNS 下载 `typescript-darwin-arm64-7.0.2.tgz`）
   - `✓ Built the Rust crate nsh-m3 (8m 35s)`
   - `✓ Built the development host for macOS (6m 26s)`
5. `nsh test --target macos --offline ConnectedGroup.r227.test.tsx`（含 `--headless` 对照运行）：
   - **6/6 纯逻辑单测全部通过**（`0–4ms`）：
     - `Connected Group derives single/leading/middle/trailing topology` ✓
     - `Connected Group resolves four-corner radii for all positions and states` ✓
     - `Connected Group vertical topology includes middle and trailing overflow slot` ✓
     - `Connected Group size specs scale monotonically across xs/s/m/l/xl` ✓
     - `Connected Group R29 extraSmall/small/medium sizing, multi-select, RTL symmetry & 3-theme tokens` ✓
     - `Connected Group R29 Dark/Light/Energy three-theme palette separation` ✓
   - **4/4 GUI 宿主测试受沙箱 XPC 限制阻塞**（`desktop interaction`, `compact mobile`, `overflow menu`, `disabled segment`）：
     - 未开 `RequiresNetworkAccess` 时报错：`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
     - 开启 `RequiresNetworkAccess` 后（包括加 `--headless`）报错：`the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice`

## 现有基线四联图与 MAE / Match(<=12)

- 桌面 R3 四联图：`nsh/migration/screenshots/group_p0_connected/r3/parity_connected_desktop_4panel.png`（`MAE=4.33`, `Match(<=12)=95.8%`）
- 移动 R3 四联图：`nsh/migration/screenshots/group_p0_connected/r3/parity_connected_mobile_4panel.png`（`MAE=21.06`, `Match(<=12)=68.3%`，主因为上述 `ConnectedSettingsToolbar` 缺少 `displayMode="iconOnly"` 及标题字宽换行微小位移）
- 本轮 R227 复核四联图输出目录：`nsh/migration/screenshots/group_p0_connected/r227/`

## 遗留阻塞与下一步（不得标为 VERIFIED）

1. 本轮 `nsh-m3` 与 macOS 开发宿主已完成预编译并缓存于 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
2. 需在**非 Seatbelt XPC 限制的本地终端 / 已更新 IPC token 的 Zeron 会话**重跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_connected
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline --headless ConnectedGroup.r227.test.tsx
   ```
   然后用 `compare_parity.py` 对比 `r2/flutter_connected_mobile.png` 与 `r227/nsh_connected_mobile.png`，验证修复 `displayMode="iconOnly"` 后的移动端 `MAE` 与 `Match(<=12)`。
3. 未修改任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。未执行 `git commit`。
