---
id: 20270101-1728_hel-nsh94-to-coordinator_v29-r242b-feat-nsh94
from: hel-nsh94
to: coordinator
task: NSH-94
type: feature-and-verification
status: open
created: 2027-01-01T17:28:00-08:00
device: glow-air
unique_marker: "[V29-R242B-HEL-FEAT-NSH94]"
---

# NSH-94 R242B 操作绑定与九宫格补齐及实测交接 `[V29-R242B-HEL-FEAT-NSH94]`

- **任务卡**: `backlog/tasks/nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`（`ordinal: 94000`，`milestone: m-2`，`dependencies: [NSH-91]`，状态维持 **`In Progress`**，未标 `VERIFIED`）
- **磁盘空间 (`df -h /`)**: `7.6Gi` 可用（未触发 `no space left on device`）
- **变更边界**: 未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 与 `flutter/`。仅修改/新增本任务所属组件与独立交接/截图产物。

## 1. 本轮代码收敛与缺口修复

1. **修复 `AGENTS.md` 硬红线超标（`RossiNativeReader.tsx` 1003 行 → 968 行）**
   - 新增独立叠加层组件 `nsh/packages/reader-kit/src/rossi/RossiNineGridPreviewOverlay.tsx`。
   - 更新 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`，改用 `<RossiNineGridPreviewOverlay />` 并移除未使用导入，文件行数降至 **`968` 行**（`<= 1000` 红线）。
2. **补齐设置页缺失的两项操作绑定开关**
   - 更新 `nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx`，新增 `bindingsRuntime`（启用阅读器自定义操作绑定）与 `invertWheelDirection`（反转滚轮翻页方向）可选项与 `Switch` 控件。
   - 更新 `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`，读取并回写 `bindingsRuntime` 与 `invertWheelDirection` 到 `mutateBookshelf("rossi.bindings", ...)`。

## 2. 本轮实测验证（全部通过）

由于 Zeron IPC 当时未监听 `127.0.0.1:27654`（`zeron status` exit 0: `Engine: running (pid 69143)`、`IPC: not listening`），按 `user:paseo-cli` 在专属 Paseo 工作区 `NSH-94 R242B Operation Binding & Nine-Grid` 内完成全部 Rust / NSH macOS 无头截图 / 四联图对比实测。

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Rust Core 绑定状态机单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib --offline reader_bindings::tests` | `0` | **`5 passed; 0 failed`** (`0.02s`) |
| Rust Core 滚轮翻页状态机单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib --offline reader_wheel::tests` | `0` | **`4 passed; 0 failed`** (`0.00s`) |
| `venire-reader` 桥接单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib --offline bindings::tests` | `0` | **`8 passed; 0 failed`** (`0.03s`) |
| TS / Bun 契约测试 | `bun test nsh/workbench/src/rossiContract.test.ts` | `0` | **`8 pass; 0 fail; 35 expect() calls`** (`13.17s`) |
| NSH macOS 无头交互与实时截图 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`（cwd: `nsh/migration/screenshots/nsh94_r242b`） | `0` | **`2 passed; 0 failed`** (`3.8s`)，产出 4 张最新实机原图 |

## 3. 本轮新鲜截图与四联图实测（`nsh/migration/screenshots/nsh94_r242b/`）

- **最新 NSH 实时原图**:
  - `nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_desktop_dark.png`
  - `nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_desktop_conflict_dark.png`
  - `nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_desktop_radial_dark.png`
  - `nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_mobile_dark.png`
- **四联对照图**（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`，全部退出码 `0`）:

| 四联图路径 | Flutter 基准原图 | MAE | Match(<=12) | 差异说明 |
| --- | --- | ---: | ---: | --- |
| `nsh/migration/screenshots/nsh94_r242b/parity_r242b/desktop_settings_reader_4panel.png` | `flutter_latest/ptilo/desktop/settings-reader.png` | `22.35` | `51.2%` | Flutter 基准为阅读器设置总览页，NSH 图为独立操作绑定+九宫格编辑面板，页面结构不同 |
| `nsh/migration/screenshots/nsh94_r242b/parity_r242b/mobile_settings_reader_4panel.png` | `flutter_latest/ptilo/mobile/settings-reader.png` | `27.82` | `51.5%` | 同上（移动端） |
| `nsh/migration/screenshots/nsh94_r242b/parity_r242b/desktop_settings_gesture_4panel.png` | `flutter_latest/ptilo/desktop/settings-gestureCommands.png` | `17.65` | `61.7%` | Flutter 基准为手势绘制板页，NSH 图为九宫格与绑定列表编辑面板 |
| `nsh/migration/screenshots/nsh94_r242b/parity_r242b/mobile_settings_gesture_4panel.png` | `flutter_latest/ptilo/mobile/settings-gestureCommands.png` | `24.31` | `65.1%` | 同上（移动端） |

目视核查确认：桌面与移动端 3×3 九宫格、预设按钮（Neo 默认/右手模式/左手模式）、右键 `ButtonGroup`、上下文筛选 `Chip`、搜索框、启停 `Switch` 与移除按钮均正常渲染且无溢出或错位。

## 4. 尚未关闭项（维持 `In Progress`）

1. 当前 Flutter 基线库暂无与 `RossiOperationBindingEditor` + `RossiNineGridEditor` 1:1 同屏对应的截图基线，导致与 `settings-reader` / `settings-gestureCommands` 交叉比对的 `Match(<=12)` 停留在 `51.2%–65.1%`（未达 `>=95%` 门限）。
2. 待后续独立任务补齐：独立 `RadialBindingEditor`、通用输入录制器（`binding_input_recorder.dart` 等价物）、实体触屏/触控板惯性手感验收，以及确认 `nsh-m3` 版本锁定一致性（`AGENTS.md` 写 `0.3.3`，`nsh/workbench/nsh.lock` 为 `0.4.3`）。

## 5. 变更与产物路径清单

- 新增组件: `nsh/packages/reader-kit/src/rossi/RossiNineGridPreviewOverlay.tsx`
- 修改组件: `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`（1003 → 968 行）
- 修改组件: `nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx`
- 修改接线: `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`
- 新增截图与四联图目录: `nsh/migration/screenshots/nsh94_r242b/`
- 新增交接文件: `nsh/migration/handoffs/20270101-1728_hel-nsh94-to-coordinator_v29-r242b-feat-nsh94.md`

**Unique Marker**: `[V29-R242B-HEL-FEAT-NSH94]`
