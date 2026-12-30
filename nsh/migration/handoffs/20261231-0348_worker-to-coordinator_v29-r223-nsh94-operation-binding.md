# Handoff: [V29-R223-NEON-NSH94] NSH-94 操作绑定自定义与九宫格完整移植

- **From**: `worker-v29-r223-neon-nsh94`
- **To**: `coordinator`
- **Task**: `NSH-94` (`backlog/tasks/nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`, `ordinal: 94000`, `milestone: m-2`, `dependencies: [NSH-91]`)
- **Status**: `In Progress`（未标 `VERIFIED`，存在外部 `vendor/` 编译阻塞）
- **Date**: `2026-12-31 03:48`
- **Device**: `glow-air` (via Zeron CLI / MCP)

## 1. 核对与修复清单

### Rust 核心门面 (`nsh/workbench/ext/venire-reader/src/bindings.rs`)
1. **修复真实缺陷 (`direction_flips_spatial_page_turn_semantics` 失败)**：`wulfperl::operation_binding::vocabulary::ReadingDirection::parse` 仅接受 `"left-to-right"` / `"right-to-left"`，原 `bindings.rs:77` 传入 `"rtl"` 时回退为 `LeftToRight`。新增 `parse_reading_direction()` 同时兼容 `"ltr" | "left-to-right" | "left_to_right"` 与 `"rtl" | "right-to-left" | "right_to_left"`。
2. **修复轮盘激活菜单查询**：`radial_layout` 与 `radial_hit_test` 改为使用 `cfg.active_menu()`（优先 `activeMenuId`，回退首项）。
3. **补全 6 项 Rust 单元测试**：
   - `nine_grid_maps_all_nine_cells_accurately`（含 9 格 + 越界/NaN 返回 `null`）
   - `direction_flips_spatial_page_turn_semantics`（覆盖 `ltr`/`left-to-right` 与 `rtl`/`right-to-left`）
   - `check_conflicts_detects_same_context_and_allows_cross_context`（同上下文冲突阻断 + 跨上下文放行）
   - `bundle_migration_roundtrips_default_config_and_rejects_invalid_json`
   - `radial_layout_and_hit_test_share_geometry`（中心空洞未命中 + 外圈外未命中 + 第 1 环槽位 `(30.6, -73.9)` 实命中 `level=1, index=0`）
   - `action_catalog_exposes_canonical_reader_and_radial_actions`

### 薄适配层与 UI 组件
1. **`nsh/packages/reader-kit/src/rossi/rossi_operation_binding.ts`**：
   - 新增 `resolveOperationBindingBridge(nativeModule)`（优先测试 override，回退原生 `OperationBinding` 模块，兼容 camelCase / snake_case）。
   - 新增 `publishActiveBindings` / `readActiveBindings`、`keyEventToInputDescriptor`、`wheelEventToInputDescriptor`。
   - 对齐 `radial.open-default` 规范动作 ID 及阅读器旋转/方向/书籍模式/适应窗口/打开设置派发分支。
2. **`nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`**：
   - 接入 `import { OperationBinding, Reader } from "venire-reader"` 与 `Storage` 持久化加载。
   - 修复 `rossi-native-gestures` `onPress` 原先硬编码 `toggle` 的问题，改为通过 `e.position` 归一化坐标调用 `handleNineGridTap`；补齐 `onKeyDown`、`onWheel`、`onAuxClick`（右键唤出轮盘）派发。
   - 轮盘选中槽位优先按 `{ device: "radial", menuId, itemId }` 走 `OperationBinding.resolveInput`，未命中再回退 `legacyAction`；移除九宫格预览 `key` 属性。
3. **`nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx`**：
   - **修复 NSH 细粒度响应式真机 Bug**：原 `if (!props.open) return null;` 在组件首次挂载后不再响应 `radialOpen` 信号变化，导致轮盘无法打开；改为 JSX 内响应式条件渲染 `{props.open ? (...) : null}`。
   - 移除硬编码色值（`#F2F4F8` / `#1A1C22`）、`numberOfLines` 与 `key`，改用 `nsh-m3` `Card` + `Button`。
4. **`nsh/packages/venire-ui/src/components/settings/RossiNineGridEditor.tsx`**：
   - 移除非法 `numberOfLines={2}` 与 `key` 属性，统一使用 `radial.open-default`。
5. **`nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx`**：
   - 修复引用不存在的 `c().errorContainer` / `c().onErrorContainer`（`VenireResolvedColors` 仅含 `error`/`onError`），改为 `withAlpha(c().error, ...)` + `c().error`；移除 `key` 属性并补齐交互 `testID`。
6. **`nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`**：
   - 接入原生 `OperationBinding`（`venire-reader`），加载与保存时同步 `publishActiveBindings`，使修改无需重启即刻生效。

## 2. 验证命令、退出码与证据

| 验证项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)` |
| TypeScript 契约测试 | `PATH="/Users/glow/.bun/bin:/opt/homebrew/bin:$PATH" bun test nsh/workbench/src/rossiContract.test.ts` | `0` | `7 pass, 0 fail (25 expect)` |
| NSH macOS 桌面+移动端无头交互与截图测试（Zeron） | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh94OperationBindingParity.test.tsx`（cwd: `nsh/migration/screenshots/nsh94_r223`） | `0` | `2 passed, 0 failed (4.2s)`；覆盖九宫格选格重绑、左手预设、JSON 导入导出面板、冲突横幅阻断保存、轮盘开启与槽位触发、移动端触屏九宫格切换 |
| 四联图对比（Desktop & Mobile vs `settings-reader.png`） | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | Desktop `MAE=22.00, Match(<=12)=52.3%`；Mobile `MAE=27.64, Match(<=12)=50.2%` |
| 四联图对比（Desktop & Mobile vs `settings-gestureCommands.png`） | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | Desktop `MAE=17.59, Match(<=12)=62.8%`；Mobile `MAE=24.30, Match(<=12)=67.4%` |
| Rust `venire-reader` 首次基线测试 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests` | `101` | 定位到原 `direction_flips_spatial_page_turn_semantics` 失败（4 passed; 1 failed） |
| Rust `venire-reader` 修复后复验 | 同上命令 | `101`（外部阻塞） | 并行任务于 `Dec 31 03:28` 在 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 引入未跟踪文件，Rust 2024 edition 下 `let gen = ...` 触发保留字编译错误（严格遵守不改 `vendor/` 边界） |

## 3. 截图与四联图产物（独立目录 `nsh/migration/screenshots/nsh94_r223/`）

- NSH 原图：
  - `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_desktop_dark.png`
  - `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_desktop_conflict_dark.png`
  - `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_desktop_radial_dark.png`
  - `nsh/migration/screenshots/nsh94_r223/nsh/nsh94_mobile_dark.png`
- 四联图：
  - `nsh/migration/screenshots/nsh94_r223/parity/desktop_settings_reader_4panel.png` (`MAE=22.00, Match(<=12)=52.3%`)
  - `nsh/migration/screenshots/nsh94_r223/parity/mobile_settings_reader_4panel.png` (`MAE=27.64, Match(<=12)=50.2%`)
  - `nsh/migration/screenshots/nsh94_r223/parity/desktop_settings_gesture_4panel.png` (`MAE=17.59, Match(<=12)=62.8%`)
  - `nsh/migration/screenshots/nsh94_r223/parity/mobile_settings_gesture_4panel.png` (`MAE=24.30, Match(<=12)=67.4%`)
- 差异说明：Flutter 基线图 `settings-reader.png` / `settings-gestureCommands.png` 为完整 Ptilo 设置壳层（含左侧导航栏与实时预览舞台），而本独立 harness 仅聚焦渲染 `RossiOperationBindingEditor` + `RossiNineGridEditor` + `RossiRadialMenuOverlay` 面板，因此像素级 `Match(<=12)` 为结构性基线差异（50.2%–67.4%），非组件渲染异常。

## 4. 阻塞与剩余步骤

1. **外部阻塞（不可越界修改）**：`vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 的 `let gen = ...` 在 Rust 2024 (`edition = "2024"`) 下为保留字语法错误，导致 `venire-reader` 无法完成复验编译；请负责 `reader_engine` 的任务将其改为 `let r#gen = ...` 或重命名变量后，重跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline bindings::tests
   ```
2. **剩余步骤**：上述 Rust 复验全绿 + 真机键鼠/触屏手势实测通过后，方可将 `NSH-94` 标为 `VERIFIED`。

**Unique Marker**: `[V29-R223-NEON-NSH94]`
