---
id: 20270101-1105_hel-nsh94-to-coordinator_v29-r239o-verify
from: hel-nsh94
to: coordinator
task: NSH-94
type: readonly-verification
status: open
created: 2027-01-01T11:05:00-08:00
device: glow-air
unique_marker: "[V29-R239O-HEL-VERIFY-NSH-94]"
---

# NSH-94 只读复核交接报告（防返工）`[V29-R239O-HEL-VERIFY-NSH-94]`

- **任务卡**: `backlog/tasks/nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`（`ordinal: 94000`, `milestone: m-2`, `dependencies: [NSH-91]`, 当前状态 **`In Progress`**）
- **结论**: **真实实现已落地（非占位壳），但存在规范超限、沙箱测试/新截图缺失及少量功能缺口，维持 `In Progress`，严禁标 `VERIFIED`。**
- **变更边界**: 本轮为严格只读复核，**未修改任何源码、`vendor/`、`flutter/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）及 `backlog/` 任务卡**；仅追加本独立交接文件。

---

## 1. 真实实现 vs 占位核查

| 模块 / 文件 | 行数 | 核查结果 |
| --- | ---: | --- |
| `nsh/workbench/ext/venire-reader/src/bindings.rs` | 405 | **真实实现（薄门面）**。注册 `OperationBinding` NSHM 模块，直接委托 `wulfperl::operation_binding` + `operation_binding_core` 与 `venire_state_core::domain::{reader_bindings, reader_wheel}`（零重复逻辑），含 7 项单元测试（含右键返回/重绑、9 格边界、LTR/RTL 翻页翻转、同上下文冲突检出、JSON 包往返、轮盘几何与命中、动作目录）。 |
| `core/venire_state_core/src/domain/reader_wheel.rs` | 168 | **真实下沉 Rust Core**。纯 Rust 无 I/O 滚轮翻页手势状态机 `WheelPaging` + `ReaderWheel`（阈值累计、同/反向冷却、惯性尾流吸收、非法样本防护），含 4 项单测。 |
| `core/venire_state_core/src/domain/reader_bindings.rs` | 27 | **部分下沉 Rust Core**。定义 `BACK = "reader.back"` 与默认右键迁移规则 `reader_defaults()`（仅迁移未改动的出厂右键项，保留用户自定义）。 |
| `nsh/packages/venire-ui/src/components/settings/RossiNineGridEditor.tsx` | 227 | **真实实现**。3×3 可交互九宫格编辑器，支持鼠标/触屏、Neo 默认/右手/左手预设、选格动作指派与清空；使用 `useVenireExpressiveTheme()` + `nsh-m3` `Button`/`Chip`，无硬编码调色板。 |
| `nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx` | 331 | **真实实现**。包含上下文筛选、搜索、启停开关、移除、右键行为 `ButtonGroup`、滚轮翻页 `Slider` 调节、冲突阻断横幅与禁用保存、JSON 导入/导出面板；复用 `nsh-m3` `Button`/`ButtonGroup`/`ButtonGroupItem`/`Chip`/`Slider`/`Switch`/`TextField`。 |
| `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 208 | **真实接线**。接入原生 `OperationBinding`（`venire-reader`）与 `loadRossiPreferences`/`mutateBookshelf`，保存时同步 `publishActiveBindings`。 |
| `nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx` | 106 | **真实实现**。按 Rust `radial_layout` 返回的极坐标渲染同心环槽位，使用 JSX 细粒度响应式条件渲染 `{props.open ? ... : null}`，复用 `nsh-m3` `Card`/`Button`。 |
| `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` | **1002** | **真实接线（但行数超红线）**。已接入 `OperationBinding`、九宫格点击与预览叠加层、`onKeyDown`、`onWheel`（经 `createWheelDispatcher` 调 Rust `acceptWheelPage`）、`onAuxClick`（右键）与 `RossiRadialMenuOverlay`。 |

## 2. `AGENTS.md` 合规性与防返工风险

1. **硬红线超标：`RossiNativeReader.tsx` 为 `1002` 行**，已突破 `AGENTS.md` 自有源码硬上限 `<= 1000` 行（建议拆出九宫格预览叠加层或绑定派发辅助模块）。
2. **收敛目标超标：`nsh/workbench/App.tsx` 为 `697` 行**，高于 `<= 600` 行目标（未超 1000 行硬上限）。
3. **`nsh-m3` 版本漂移**：`AGENTS.md` 声明锁定 `nsh-m3 0.3.3`，但 `nsh/workbench/nsh.lock` 实际锁定为 **`0.4.3`**（`commit: 7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`）。
4. **前序外部编译阻塞已解除**：已核实 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 为 `let next_gen = match next_generation { ... };`，不再触发 Rust 2024 `gen` 保留字错误。

## 3. 本轮实测命令与退出码

| 检查项 | 命令 | 退出码 | 结果 / 阻塞说明 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654`（未翻阅私密数据） |
| Zeron tool 调用 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| TS / Bun 契约测试 | `bun test nsh/workbench/src/rossiContract.test.ts` | `0` | **`8 pass, 0 fail, 35 expect() calls`**（39.22s）；含 NSH-94 九宫格更新/方向解析及默认回退 2 项 |
| Rust `venire_state_core` 单测（默认环境） | `CARGO_TARGET_DIR=... cargo test --manifest-path core/venire_state_core/Cargo.toml --offline reader_wheel::tests` | `1` | 沙箱重定向 `HOME` 且无外网，rustup 尝试同步 `channel-rust-stable.toml.sha256` 报 DNS 错误 |
| Rust `venire_state_core` 单测（显式 `RUSTUP_HOME`） | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo ...` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| Rust `venire-reader` `bindings::tests` | 同上命令（显式 `RUSTUP_HOME`） | `1` | 同上沙箱限制：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| NSH macOS 无头测试与新截图 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`（cwd: `nsh/migration/screenshots/nsh94_r239b`） | `1` | 2 tests failed：`cannot start a dev server: Operation not permitted (os error 1)`；本轮**未产生新实时截图** |

## 4. 缺失的真实落地证据、回退路径与功能缺口

### A. 缺失的真实落地证据（阻止标 `VERIFIED`）
- 缺非沙箱宿主终端重跑 `venire-reader` `bindings::tests`（7 项）与 `venire_state_core` `reader_wheel::tests`（4 项）的实时通过日志。
- 缺新版（含 `ButtonGroup` 右键切换与 `Slider` 滚轮翻页控件）的 macOS NSH 桌面 `1920×1209` / 移动端 `585×1209` 实时截图及四联图复测；现有最新四联图位于 `nsh/migration/screenshots/nsh94_r239b/parity/`（`desktop_settings_reader_4panel.png`, `mobile_settings_reader_4panel.png`, `desktop_settings_gesture_4panel.png`, `mobile_settings_gesture_4panel.png`），仍为 r223 复用原图且与 Flutter 基线存在结构性差异（桌面 `Match<=12: 52.3% / 62.8%`，移动 `50.2% / 67.4%`，未达 `>=95%` 门限）。
- 缺实体键鼠、触控板惯性手感与触屏手势验收记录。

### B. 代码内回退路径清单（防静默降级）
1. `RossiSettingsPanels.tsx`：若 `OperationBinding` 原生桥不可用，回退至 `FALLBACK_NINE_GRID_BINDINGS`（仅 3 格：`middle-left`/`middle-center`/`middle-right`），且 `importJson` 退化为无冲突校验的简易 `JSON.parse`。
2. `RossiNativeReader.tsx`：`handleNineGridTap` 在原生桥缺失、绑定表为空或未命中格位时回退 `toggle()`；`onAuxClick` 右键在绑定未命中时回退翻转 `radialOpen`。
3. `RossiNativeReader.tsx:619-623`：仍保留 5 处硬编码 `keymap.bind(...)`（`escape`、`pagedown`、`pageup`、`mod+g`、`mod+0`），绕过 `OperationBinding.resolveInput`。

### C. 对照 Flutter 原版的功能缺口
1. `RossiOperationBindingEditor.tsx` 缺少 `bindingsRuntime` 总开关与 `invertWheelDirection` 开关（但 `RossiNativeReader.tsx:172` 与 `:714` 已读取这两个偏好）。
2. 缺少独立 `RadialBindingEditor`（径向菜单槽位/形状/图标编辑）及 Shortcuts/Radial 双页签分栏布局。
3. 缺少通用输入录制器（`binding_input_recorder.dart` 等价物）、220ms 防抖自动保存及离开未保存确认。

## 5. 建议后续步骤（供调度者派发非沙箱 Runner）

1. 在非沙箱宿主终端执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path core/venire_state_core/Cargo.toml --offline reader_wheel::tests
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests
   ```
2. 在隔离图形会话（非用户桌面）重跑 `nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`，采集含滚轮滑块与右键按钮组的最新截图并重跑 `compare_parity.py`。
3. 另开整改任务拆分 `RossiNativeReader.tsx`（当前 1002 行 → `< 950` 行）并补齐 `bindingsRuntime` / `invertWheelDirection` 设置开关与确认 `nsh-m3` 锁版本（`0.3.3` vs `0.4.3`）。

**Unique Marker**: `[V29-R239O-HEL-VERIFY-NSH-94]`
