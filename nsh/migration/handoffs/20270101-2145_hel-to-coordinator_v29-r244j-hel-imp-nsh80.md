# 20270101-2145_hel-to-coordinator_v29-r244j-hel-imp-nsh80

- **Unique Marker**: `[V29-R244J-HEL-IMP-NSH80]`
- **Task / Card**: `NSH-80`（`backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`，`ordinal: 80000`, `priority: high`）
- **Status**: **IMPLEMENTATION LANDED / HARNESS SCREENSHOTS & 4-PANEL CAPTURED / FULL TEST GATE BLOCKED (NOT VERIFIED)**（不得标为 `VERIFIED`，存在两项非本任务引入的工具链/并行测试阻塞，见第 4 节）
- **Execution Runner**: Zeron `IPC: not listening on 127.0.0.1:27654`，按铁律在独立 Paseo 会话（`NSH-80 R244J Detail Sidebar Parity` / 终端 `nsh80-verify`）完成全部实测。
- **Disk (`df -h /`)**: `Avail: 18Gi`（`Capacity: 42%`）。

## 1. 本轮实际落地代码改动（零共享热点碰撞）

1. **Rust Crux 核心下沉**：`core/venire_state_core/src/domain/detail_gesture.rs`
   - 新增 `SidebarResizeSide`、`SidebarResizeView`、`SidebarResizeDrag` 及 `Event::SidebarResize{Begin,Move,End,Cancel,Press}`。
   - 收敛 `6.0` 拖拽阈值、左右停靠符号映射（右停靠 `-dx` / 左停靠 `+dx`）、`[280, clamp(vp-160, 280, 820)]` 宽度钳制、拖拽后轻点抑制收起与取消复位状态机；`View.sidebar_resize` 使用 `#[serde(default, skip_serializing_if = "Option::is_none")]` 保持旧快照 JSON 兼容。
   - 补充单测 `sidebar_resize_threshold_clamping_and_tap_vs_drag`。
2. **握把拖拽与透明度 1:1 修复**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`
   - 新增可选 `controller?: SidebarResizeDragController` 属性。
   - **修复桌面拖拽中断 Bug**：移除 `onMouseLeave` 直接 `controller.end()` 的逻辑，避免快速横向拖拽离开 `14px` 握把条时丢失调宽。
   - **对齐 Flutter 原版静止透明度**：`detailHexAlpha(c().onSurfaceVariant, 0.35)`（对齐 `ptilo_detail_presentation.dart:389` `withValues(alpha: 0.35)`，替换原 `0.66`/`0.74`）。
3. **宿主容器指针拖拽接管**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx`
   - 在宿主创建共享 `resizeController` 并传入 `PtiloSidebarResizeHandle`，同时在 `PanelContent` 外层 `<View>` 挂载 `onMouseMove` / `onMouseUp` 转发（仅 `isTracking()` 时生效），保证鼠标脱离 `14px` 握把后仍持续平滑调宽。
   - 既有修复保持：`showMobileControlDial={false}` 抑制移动端心形转盘遮挡头像；默认走 `useQuickStripToolbar={true}`（无双顶栏与裁切）；`App.tsx` 与共享热点文件未改动。
4. **针对性单测补齐**：`nsh/workbench/DesktopDetailSidebarHost.test.ts`
   - 新增 `createSidebarResizeDragController enforces threshold, signed deltas, end and cancel`
   - 新增 `PtiloSidebarResizeHandle preserves drag outside 14px strip and matches Flutter 0.35 alpha`

## 2. 本轮截图与四联对照图产物

隔离目录：`nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/`（复用零依赖 shim 模板，补齐 `nsh-m3-icons.shim.ts`、`nsh-m3.shim.tsx`、`venire-reader.mock.tsx`、`venire-state-nshm.mock.ts` 以兼容当前组件树，未修改任何产品依赖）。

- **原始截图**（`Nsh80DetailSidebarParity.test.tsx`, `2 passed, 0 failed (9.3s)`, `HARNESS_EXIT=0`）：
  - `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/nsh/nsh80_r244j_desktop_dockedRight_dark.png`（196K）
  - `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/nsh/nsh80_r244j_desktop_dockedRight_collapsed_dark.png`（65K）
  - `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/nsh/nsh80_r244j_desktop_floatingCenter_dark.png`（65K）
  - `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/nsh/nsh80_r244j_mobile_585x1209_dark.png`（149K）
- **四联对照图**（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）：
  - `dockedRight` vs `flutter_latest/ptilo/desktop/detail-dockedRight.png`：**`MAE=33.98, Match(<=12)=15.1%`**（exit `0`）
    -> `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/compare/nsh80_r244j_dockedRight_4panel.png`
  - `floatingCenter` vs `flutter_latest/ptilo/desktop/detail-dockedRight.png`：**`MAE=35.66, Match(<=12)=4.4%`**（exit `0`）
    -> `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/compare/nsh80_r244j_floatingCenter_4panel.png`
  - **差异说明**：四联图低 Match% 主要源自隔离 harness 使用纯色背景和空封面占位图，而 `flutter_latest/ptilo/desktop/detail-dockedRight.png` 实为带真实插画与 Feed 背景的居中双栏浮层（且缺乏真正的带握把 `dockedRight` 原版基线）。

## 3. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)` / `IPC: not listening` |
| `df -h /` | `0` | `18Gi` 可用（`42%`） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml detail_gesture` | `101` | 本轮修改的 `detail_gesture.rs` **零错误零警告**；`venire_state_core (lib test)` 被无关文件 `src/domain/bubbles/tests.rs:436` `E0515` 阻塞 |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts` | `1` | 工具链版本不匹配：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh80DetailSidebarParity.test.tsx`（`r244j` 隔离目录） | `0` | `2 tests: 2 passed, 0 failed (9.3s)` |
| `compare_parity.py`（`dockedRight` / `floatingCenter`） | `0` / `0` | 产出两张四联图并输出实测 `MAE` / `Match(<=12)` |

## 4. 外部阻塞项（非本任务引入，未越界修改）

1. **`core/venire_state_core/src/domain/bubbles/tests.rs:436`**：`error[E0515]: cannot return value referencing temporary value`，导致 `venire_state_core` 单元测试二进制无法链接。需 bubbles 负责组修复后复跑 `cargo test detail_gesture`。
2. **`nsh-m3` 版本要求与本地 `nsh-latest` 不匹配**：`nsh-core requires nsh 0.12.0; this is nsh 0.11.1`，导致 `nsh/workbench/DesktopDetailSidebarHost.test.ts` 无法在当前 `nsh 0.11.1` 下跑通。升级本地 `nsh` 至 `0.12.0` 后复跑即可完成最终门禁。
3. **同状态 Flutter 基线缺口**：`flutter_latest/ptilo/desktop/detail-dockedRight.png` 实际内容为居中浮层，`flutter_latest/ptilo/mobile/` 无 `detail-dockedRight.png`。

## 5. 变更文件清单

- `core/venire_state_core/src/domain/detail_gesture.rs`
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
- `nsh/workbench/DesktopDetailSidebarHost.test.ts`
- `nsh/migration/screenshots/r244j_hel_nsh80_detail_sidebar/`（隔离 harness + 4 张原图 + 2 张四联图）
- `nsh/migration/handoffs/20270101-2145_hel-to-coordinator_v29-r244j-hel-imp-nsh80.md`（本交接文件）
