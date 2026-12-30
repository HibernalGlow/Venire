---
id: 20261231-0745_hel-nsh94-to-coordinator_r237g-readonly-audit
from: hel-nsh94
to: coordinator
task: NSH-94
type: handoff
status: open
created: 2026-12-31 07:45
---

# Handoff: [V29-R237G-HEL-NSH-94] 只读盘点与独立交接

## 摘要

因前置依赖 `NSH-91`（`ordinal: 91000`）仍为 `In Progress`，本轮按规范仅执行 `NSH-94`（`ordinal: 94000`，`milestone: m-2`）的**只读盘点与独立交接**，未改动任何源码、配置、共享热点文件、`vendor/` 或 `flutter/`。本轮核对了 `AGENTS.md` 合规性、Flutter 原版与 NSH 差异清单、硬编码键位残留、前期外部编译阻塞解除状态，并在独立目录 `nsh/migration/screenshots/nsh94_r237g/parity/` 重新生成四联对比图。**因本轮缺少可连接的 `nsh-macos-host` 新截图及沙箱内缺失 `cargo` 执行复验，不标 `VERIFIED`。**

## 1. 任务与合规核对

- 任务卡：`backlog/tasks/nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`（`ordinal: 94000`，`status: In Progress`，`dependencies: [NSH-91]`）
- 前置依赖：`backlog/tasks/nsh-91 - 总控-Rossi-作为-Ptilo-唯一总聚合漫画站点整合-取代泳道并退役独立版.md`（`ordinal: 91000`，`status: In Progress`，AC #2/#3 未完成）
- `nsh-m3` 版本锁定：`nsh/workbench/nsh.json:31` → `"nsh-m3": "0.3.3"`
- 行数检查（符合 `AGENTS.md`：`App.tsx <= 600` 目标，自有源码 `<= 1000`）：
  - `nsh/workbench/App.tsx`：**555 行**
  - `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`：501 行
  - `nsh/packages/reader-kit/src/rossi/rossi_operation_binding.ts`：569 行
  - `nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx`：106 行
  - `nsh/packages/venire-ui/src/components/settings/RossiNineGridEditor.tsx`：227 行
  - `nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx`：268 行
  - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`：176 行
  - `nsh/workbench/ext/venire-reader/src/bindings.rs`：353 行
- 挂载点：`nsh/workbench/pages/PtiloSettingsPage.tsx:298`（`case "reader":` 内同时渲染 `PtiloSettingsReaderLiveStage` 与 `RossiOperationBindingSettingsPanel`）。
- 历史阻塞更新：`vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 的 Rust 2024 `gen` 保留字冲突**已修复**（现为 `let next_gen = match next_generation { ... }`）。

## 2. Flutter 原版 vs NSH 差异清单

对照源：
- Flutter 原版：`vendor/rossi/lib/page/setting/operation_binding/`（含 `operation_binding_setting_page.dart`、`input_bindings_editor.dart`、`binding_input_editor.dart`、`binding_input_recorder.dart`、`radial_binding_editor.dart`、`radial_icon_picker.dart` 等 9 个文件）
- NSH 现状：`bindings.rs`、`rossi_operation_binding.ts`、`RossiNativeReader.tsx`、`RossiRadialMenuOverlay.tsx`、`RossiSettingsPanels.tsx`、`RossiNineGridEditor.tsx`、`RossiOperationBindingEditor.tsx`

| 维度 | Flutter 原版 | NSH 现状 | 差异 / 待补项 |
| --- | --- | --- | --- |
| 原生门面 / Rust 核心 | `wulfperl::operation_binding` + `operation_binding_core` | `nsh/workbench/ext/venire-reader/src/bindings.rs` 暴露 9 个 RPC 并含 6 项单测 | 契约已对齐；`tile_plan.rs:511` 已修复，待在具备 `cargo` 的宿主环境重跑 `bindings::tests` |
| 设置页开关 | `bindingsRuntime` 总开关 + `invertWheelDirection`（滚轮跟随手指/内容） | `RossiOperationBindingEditor.tsx` 无此两项开关 | 缺失 `bindingsRuntime` 与 `invertWheelDirection` 切换 |
| 编辑视图结构 | `ConnectedButtonGroup` 双页签：`Shortcuts`（左清单右编辑）与 `Radial`（`RadialBindingEditor` + `radial_icon_picker.dart`） | 九宫格 + 扁平可搜索/筛选绑定列表同页堆叠 | 缺失独立轮盘形状/槽位/图标编辑器（`RadialBindingEditor`）及左右分栏布局 |
| 输入录制 | `binding_input_recorder.dart` 实时捕获任意键鼠/滚轮/手柄组合 | 仅支持九宫格选格点选动作、切换启用开关与移除 | 缺失通用按键/组合键/滚轮/手柄录制器 |
| 保存与迁移 | 220ms 防抖自动保存、`PopScope` 未保存确认、`bindingsMigrationBackupJson` 备份 | 手动点击「保存绑定」按钮，冲突时阻断保存；导入/导出 JSON 内联面板 | 缺失防抖自动保存、离开未保存提示与旧版迁移备份字段 |
| Reader 硬编码键位 | 全走 `OperationBinding` 解析 | `RossiNativeReader.tsx:299-303` 仍硬编码 `keymap.bind("escape")`, `pagedown`, `pageup`, `mod+g`, `mod+0` | 这 5 个快捷键绕过 `onKeyDown` → `OperationBinding.resolveInput` 派发；需确认哪些保留为宿主兜底、哪些迁入绑定表 |
| 右键 / 未命中兜底 | 严格走绑定表 | `RossiNativeReader.tsx` 中 `onAuxClick` 右键未命中兜底翻转 `radialOpen`；`handleNineGridTap` 未命中兜底 `toggle()` | 需与 Flutter 语义核对并在文档/设置页明确说明 |
| 路由挂载 | 独立 `OperationBindingSettingPage` | 嵌在 `PtiloSettingsPage.tsx:298` `case "reader":` 下 | 设置页基线图（`settings-reader.png` / `settings-gestureCommands.png`）含完整侧栏与实时预览舞台，与独立 harness 面板存在结构差异 |

## 3. 本轮验证命令、退出码与产物

| 验证项 | 命令 | 退出码 | 结果 / 说明 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| Zeron tool 调用 | `/Users/glow/.local/zeron-cli/zeron tool list` | `0` | 提示 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| TS 契约测试 | `PATH="/Users/glow/.bun/bin:/opt/homebrew/bin:$PATH" bun test nsh/workbench/src/rossiContract.test.ts` | `0` | `7 pass, 0 fail (25 expect)`（20.08s） |
| Rust `venire-reader` 单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests` | `127` | 沙箱 shell 中 `cargo: command not found`（`/Users/glow/.cargo/bin/cargo` 与 `/opt/homebrew/bin/cargo` 均不存在/不可见） |
| NSH macOS 无头测试（常规） | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`（cwd: `nsh/migration/screenshots/nsh94_r223`） | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| NSH macOS 无头测试（放开网络权限） | 同上（`RequiresNetworkAccess: true`） | `1` | `the host did not connect in 60 s`（2 tests failed: `IORegisterForSystemPower failed`, `Connection Invalid error for service com.apple.hiservices-xpcservice`） |
| 四联图生成（独立目录） | `python3 nsh/migration/tools/compare_parity.py ...`（`uv` 沙箱 `Operation not permitted`，改用托管 `python3` Pillow） | `0` | 4 张四联图全部成功写入 `nsh/migration/screenshots/nsh94_r237g/parity/` |

### 四联图与原图路径（隔离于 `nsh/migration/screenshots/nsh94_r237g/parity/`）

| 对比组 | Flutter 原图 | NSH 原图（复用 R223 实测产物） | 四联图 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop vs `settings-reader` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png` | `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_desktop_dark.png` | `nsh/migration/screenshots/nsh94_r237g/parity/desktop_settings_reader_4panel.png` | `22.00` | `52.3%` |
| Mobile vs `settings-reader` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png` | `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_mobile_dark.png` | `nsh/migration/screenshots/nsh94_r237g/parity/mobile_settings_reader_4panel.png` | `27.64` | `50.2%` |
| Desktop vs `settings-gestureCommands` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_desktop_dark.png` | `nsh/migration/screenshots/nsh94_r237g/parity/desktop_settings_gesture_4panel.png` | `17.59` | `62.8%` |
| Mobile vs `settings-gestureCommands` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_mobile_dark.png` | `nsh/migration/screenshots/nsh94_r237g/parity/mobile_settings_gesture_4panel.png` | `24.30` | `67.4%` |

## 4. 验收步骤（待 `NSH-91` 解除及宿主可执行环境就绪后）

- [ ] 1. 在具备 `cargo` 的宿主环境（`glow-air` 非受限终端或 Zeron agent session）运行：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests
  ```
  验证 `tile_plan.rs:511` 修复后 6 项单测全部通过。
- [ ] 2. 在具备 XPC / WindowServer 会话的终端重跑：
  ```bash
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx
  ```
  确认桌面 `1920×1209` 与移动端 `585×1209` 交互测试全绿并采集新鲜截图。
- [ ] 3. 补齐差异清单中的 `bindingsRuntime`、`invertWheelDirection`、`RadialBindingEditor`、输入录制器，并清理/确认 `RossiNativeReader.tsx:299-303` 硬编码 `keymap.bind`。
- [ ] 4. 用同构完整设置页壳层（含左侧导航）与 Flutter `settings-reader.png` / `settings-gestureCommands.png` 复测四联图，确保关键视觉区域 `Match(<=12) >= 95%`；完成真机键鼠/触屏手势实测后方可标为 `VERIFIED`。

**Unique Marker**: `[V29-R237G-HEL-NSH-94]`
