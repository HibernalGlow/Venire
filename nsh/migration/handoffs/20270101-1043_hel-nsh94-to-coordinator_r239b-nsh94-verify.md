# NSH-94 r239b 自主验证与阻塞交接 (`[V29-R239B-HEL-NSH-94]`)

- **From**: `hel-nsh94`
- **To**: `coordinator`
- **Task**: `nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`（ordinal: `94000`，milestone: `m-2`，依赖: `NSH-91`，状态维持 **`In Progress`**，**未标 `VERIFIED`**）
- **Timestamp**: `2027-01-01T10:43:00-08:00`
- **Device**: `glow-air`
- **Unique Marker**: `[V29-R239B-HEL-NSH-94]`

## 1. 环境与红线核查

- `zeron status` → `exit 0`：`Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`、`Auth: signed in`（未翻阅私密数据）。
- `nsh/workbench/App.tsx`：**684 行**（已有外部变更超过 `<= 600` 行红线，本轮**未修改** `App.tsx`）。
- 共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）：本轮**未修改**。
- `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511`：已核实修复为 `let next_gen = match next_generation { ... };`。

## 2. 本轮可执行验证与退出码

### A. TS / Bun 契约测试（通过）
- **命令**:
  ```bash
  export PATH="/Users/glow/.bun/bin:/opt/homebrew/bin:/Users/glow/.local/bin:$PATH"
  bun test nsh/workbench/src/rossiContract.test.ts
  ```
- **退出码**: `0`
- **结果**: `8 pass, 0 fail, 35 expect() calls`（`19.90s`），其中 NSH-94 相关 2 项全部通过：
  - `Operation binding & nine-grid helpers (NSH-94) > updates nine-grid cells and dispatches direction-resolved actions`
  - `reader grid keeps global defaults and ignores video, modal and secondary clicks`

### B. Rust `venire-reader` `bindings::tests`（受沙箱阻塞）
- **命令 1**:
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests
  ```
- **退出码**: `1`
- **错误**: 沙箱将 `HOME` 重定向至 `/Users/glow/.gemini/users/user1` 且无外网，rustup 尝试同步 `channel-rust-stable.toml.sha256` 失败（DNS 错误）。
- **命令 2**: 显式传 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 后再次运行
- **退出码**: `1`
- **错误**: `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`；随后 `ls -la /Users/glow/.rustup/toolchains` 返回 `Operation not permitted`。

### C. NSH macOS 无头测试与截图（独立隔离目录 `nsh94_r239b`，先修复 shim 后受沙箱阻塞）
- 独立复制 `nsh/migration/screenshots/nsh94_r223/` → `nsh/migration/screenshots/nsh94_r239b/`（不覆盖 `r223` 产物）。
- **命令 1**:
  ```bash
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx
  ```
- **退出码**: `1`
- **错误**: `nsh-m3.shim.tsx` 缺少 `r223` 之后新增到 `RossiOperationBindingEditor.tsx` 的 3 个导出：`ButtonGroup`、`ButtonGroupItem`、`Slider`。
- **修复**: 仅在 `nsh/migration/screenshots/nsh94_r239b/nsh-m3.shim.tsx` 补齐 `ButtonGroup`、`ButtonGroupItem`、`Slider` 最小渲染 shim（未动任何生产组件与热点文件）。
- **命令 2**: 重新执行同一 `nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`
- **退出码**: `1`
- **结果**: 已通过全部 TSX/shim 编译，随后在启动 dev server 时被沙箱拦截：
  - `open("./Nsh94OperationBindingParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
  - `open("./Nsh94OperationBindingMobileParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
- **结论**: 本轮未产出新的实机 NSH 截图，**不得标为 `VERIFIED`**。

## 3. 四联图对比复核（`nsh/migration/tools/compare_parity.py`）

因本轮沙箱无法启动 NSH dev server 采集新图，以下四联图在独立目录 `nsh/migration/screenshots/nsh94_r239b/parity/` 生成，**明确标注为 `r223-reused`**（仅用于复核对比管线与当前指标，不代表 r239b 新截图验收）：

| 输出四联图路径 | Flutter 基准原图 | NSH 原图（r223 复用） | 退出码 | MAE | Match(<=12) | 差异说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `nsh/migration/screenshots/nsh94_r239b/parity/desktop_settings_reader_4panel.png` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png` | `nsh/migration/screenshots/nsh94_r239b/nsh/nsh94_desktop_dark.png` | `0` | `22.00` | `52.3%` | 布局结构与组件形态差异（未达 `>=95%` 门限） |
| `nsh/migration/screenshots/nsh94_r239b/parity/mobile_settings_reader_4panel.png` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png` | `nsh/migration/screenshots/nsh94_r239b/nsh/nsh94_mobile_dark.png` | `0` | `27.64` | `50.2%` | 移动端单栏结构差异 |
| `nsh/migration/screenshots/nsh94_r239b/parity/desktop_settings_gesture_4panel.png` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r239b/nsh/nsh94_desktop_dark.png` | `0` | `17.59` | `62.8%` | 与手势命令页存在布局/密度差异 |
| `nsh/migration/screenshots/nsh94_r239b/parity/mobile_settings_gesture_4panel.png` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r239b/nsh/nsh94_mobile_dark.png` | `0` | `24.30` | `67.4%` | 移动端手势命令页差异 |

## 4. 已知功能缺口（待非沙箱或后续轮次补齐）

1. `RossiOperationBindingEditor.tsx` 仍缺 `bindingsRuntime` 总开关与 `invertWheelDirection` 开关（`RossiNativeReader.tsx` 已读取对应偏好）。
2. 缺独立 `RadialBindingEditor`（径向菜单槽位/形状/图标编辑）及 Shortcuts/Radial 分栏布局。
3. 缺通用输入录制器（`binding_input_recorder.dart` 等价物）、220ms 防抖自动保存与离开未保存确认。
4. `RossiNativeReader.tsx` 仍保留 5 处硬编码 `keymap.bind(...)`（`escape`、`pagedown`、`pageup`、`mod+g`、`mod+0`）。

## 5. 剩余步骤（供具备宿主机/IPC 权限的 Runner 继续）

1. 在宿主机非沙箱终端执行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests`，确认 7 个单元测试通过并更新任务卡 AC #1。
2. 在 `nsh/migration/screenshots/nsh94_r239b/`（已补齐 `ButtonGroup`/`ButtonGroupItem`/`Slider` shim）重跑 `nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`，采集含滚轮滑块与右键 `ButtonGroup` 的最新桌面/移动端截图。
3. 用新截图重跑 `compare_parity.py`，并在非受限环境完成 AC #4 真实交互验证后再评审是否更新为 `VERIFIED`。

## 6. 本轮变更 / 新增文件清单

- 修改（仅限隔离测试目录）: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh94_r239b/nsh-m3.shim.tsx`
- 新增（隔离测试与四联图产物）: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh94_r239b/`
- 新增（独立交接）: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1043_hel-nsh94-to-coordinator_r239b-nsh94-verify.md`
