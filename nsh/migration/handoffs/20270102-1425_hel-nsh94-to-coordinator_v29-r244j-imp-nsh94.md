# NSH-94 Handoff — `v29-r244j-imp-nsh94`

- **标记**: `[V29-R244J-HEL-IMP-NSH94]`
- **卡片**: `NSH-94`（`ordinal: 94000`, `milestone: m-2`, `dependencies: [NSH-91]`）
- **状态**: `In Progress`（未标 `VERIFIED`：详见下方真实阻塞与未达 `>=95%` 项）
- **执行环境**: `glow-air` — Paseo 独立会话 `NSH-94 Operation Binding Parity (r244j)` / 终端 `nsh94-verify`（因 Zeron runner 在独立执行上下文报 `ZERON_RUN_FILE` 缺失，按铁律切换 Paseo 终端完成全部实测）

## 1. 实际代码改动（多文件闭环）

1. **`nsh/packages/reader-kit/src/rossi/rossi_operation_binding.ts`**（732 行）
   - 在 `OperationBindingBridge` 接口补充可选 Crux 编辑器方法：`editorDispatch?`、`editorViewModel?`、`editorExportBundle?`，并新增 `CruxEditorViewSnapshot` 类型。
   - 在 `resolveOperationBindingBridge` 中打通原生 `snake_case` 导出（`editor_dispatch`、`editor_view_model`、`editor_export_bundle`）到 `camelCase` 的映射。
   - 新增纯转发薄辅助函数：`dispatchEditorEvent`、`readEditorViewModel`、`exportEditorBundle`（零平行状态，全部委托 Rust Crux 状态机）。
2. **`nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`**（319 行）
   - 当原生桥接提供 `editorDispatch` 时，将初始化 `hydrate`、预设/列表更新（`apply_preset`）、滚轮分页（`set_wheel_paging`）、运行时开关（`set_runtime_enabled`）、滚轮方向反转（`set_invert_wheel_direction`）、JSON 导入（`apply_imported_bundle`）、导出（`editorExportBundle`）以及冲突阻止保存（`mark_saved`）全部路由至 Rust Crux 状态机 `core/venire_state_core::domain::reader_bindings`。
   - 保留无原生桥接时的 fallback 兼容路径。
3. **`core/venire_state_core/src/domain/reader_bindings/tests.rs`**（237 行）
   - 清理第 3–5 行重复的 `use super::*;`。
4. **`nsh/workbench/src/rossiContract.test.ts`**（247 行）
   - 新增 `Crux editor bridge wiring (NSH-94)` 单测，验证 `snake_case` 桥接映射、`readEditorViewModel`、`dispatchEditorEvent`、`exportEditorBundle` 与冲突阻断 `mark_saved`。

未修改共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改 `vendor/`、`flutter/`。

## 2. 实测命令与退出码

- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests`
  - 退出码: `0`（`8 passed; 0 failed; 0 ignored; 75 filtered out; finished in 0.03s`）
  - 含 `bindings::tests::crux_editor_facade_computes_live_conflicts_and_blocks_save ... ok`
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline reader_bindings::tests`
  - 退出码: `101`（**跨领域既有编译错误**，非本任务文件：`src/domain/bubbles/tests.rs:436` `error[E0515]: cannot return value referencing temporary value`，按边界未越权修改 `bubbles/tests.rs`）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline reader_wheel::tests`
  - 退出码: `101`（同上既有 `bubbles/tests.rs:436` 错误）
- `bun test nsh/workbench/src/rossiContract.test.ts`
  - 基线退出码: `0`（`8 pass, 0 fail, 35 expect() calls`）
  - 改动后最终退出码: `0`（`9 pass, 0 fail, 48 expect() calls`）
- `cd nsh/migration/screenshots/nsh94_r244j && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`
  - 退出码: `0`（`2 tests: 2 passed, 0 failed (5.9s)`）

## 3. 独立截图与四联对照图（`nsh94_r244j`）

未覆盖 `r223`/`r239b`/`r242b` 历史产物。

### NSH 原图
- `nsh/migration/screenshots/nsh94_r244j/nsh/nsh94_desktop_dark.png` (213,312 bytes)
- `nsh/migration/screenshots/nsh94_r244j/nsh/nsh94_desktop_conflict_dark.png` (210,205 bytes)
- `nsh/migration/screenshots/nsh94_r244j/nsh/nsh94_desktop_radial_dark.png` (213,132 bytes)
- `nsh/migration/screenshots/nsh94_r244j/nsh/nsh94_mobile_dark.png` (188,406 bytes)

### 四联对照图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）
| 对比项 | Flutter 基线 | 四联图路径 | MAE | Match(<=12) | 退出码 |
|---|---|---|---:|---:|---:|
| Desktop vs `settings-reader` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png` | `nsh/migration/screenshots/nsh94_r244j/parity_r244j/desktop_settings_reader_4panel.png` | `20.76` | `52.5%` | `0` |
| Mobile vs `settings-reader` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png` | `nsh/migration/screenshots/nsh94_r244j/parity_r244j/mobile_settings_reader_4panel.png` | `27.21` | `48.4%` | `0` |
| Desktop vs `settings-gestureCommands` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r244j/parity_r244j/desktop_settings_gesture_4panel.png` | `16.13` | `60.7%` | `0` |
| Mobile vs `settings-gestureCommands` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png` | `nsh/migration/screenshots/nsh94_r244j/parity_r244j/mobile_settings_gesture_4panel.png` | `23.21` | `61.7%` | `0` |

## 4. 差异说明与待闭环项

1. **结构性基线差异（未达 `>=95%`）**: `flutter_latest/ptilo/{desktop,mobile}/settings-*.png` 是包含完整左侧设置导航栏与外壳的 Ptilo 全页截图，而 `nsh94_r244j` 隔离 harness 渲染的是独立操作绑定/九宫格编辑器面板，因此 MAE 在 `16.13–27.21`、Match(`<=12`) 在 `48.4%–61.7%`。若要达成全页像素一致验证，需将编辑器嵌入完整 `PtiloSettingsPage` 外壳或补采独立组件 Flutter 原图。
2. **Rust 测试阻塞**: `core/venire_state_core` 测试 crate 因 `src/domain/bubbles/tests.rs:436` 既有 `E0515` 错误无法编译；需对应 `bubbles` 任务负责人修复后复跑 `reader_bindings::tests` 与 `reader_wheel::tests`。
3. **AC #4 真机交互**: 仍缺真机物理键盘/鼠标/触屏交互采样（本轮已完成 headless NSH macos 截图与交互用例通过）。
