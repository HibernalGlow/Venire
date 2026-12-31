---
id: 20261231-0912_hel-to-coordinator_v29-r237r-nsh52-dart-inventory
from: group-hel
to: coordinator
task: NSH-52
marker: V29-R237R-HEL-NSH-52
type: handoff
status: open
created: 2026-12-31 09:12
---

## 摘要

完成 `V29-R237R-HEL-NSH-52`（`NSH-52`：全量 Dart 业务代码盘点清单 `flutter/packages` 与 `flutter/modules` 归属标注）复核与实时全量扫描。全程纯只读盘点，未修改任何 Flutter/Rust/NSH 源码、`vendor/`、`backlog/tasks/` 或共享热点文件。

相比上一轮（`20261231-0422_group-hel-to-coordinator_nsh-52-dart-inventory.md`）：
- 扫描范围一致：**34 个 packages**（排除 `patches/`）+ **5 个 modules**；
- 实时统计共 **756** 个 `.dart` 文件（`lib` **563** 个 / `test` **186** 个 / 非 `lib`/`test` **7** 个），其中 `lib` **180,647** 行（`packages` 162,646 行 + `modules` 18,001 行）、`test` **43,513** 行；
- `module_prisma` 较 `04:22` 基线增量 **+14** 行（13,787 → 13,801 行）；其余 38 个单元行数完全一致；
- 新增识别 7 个非 `lib`/`test` `.dart` 文件：2 个有效工具/构建文件（`venire_ui_parity/bin/parity_diff.dart`、`venire_window_chrome/hook/build.dart`）+ 5 个 `.dart_tool/flutter_build/dart_plugin_registrant.dart` 生成文件。

## 实测与验收证据

- **Zeron CLI 状态检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Engine: running (pid 695)`；`Mode: synced`；`IPC: not listening on 127.0.0.1:27654`（因此未通过 IPC 转发，盘点与只读校验均已在 `glow-air` 本地终端直接完成）。
- **四层依赖边界与核心契约校验**：
  - 命令：`python3 nsh/migration/tools/verify_nsh43_core_boundaries.py`
  - 退出码：`0`
  - 结果：`PASS: NSH-43 boundary contract verified across 16 core/ crates`
  - Dart 跨层导入扫描（`pkg -> module`、`module -> module`）：**0 违规**。
- **AGENTS.md 红线核对**：
  - `nsh/workbench/App.tsx` 行数：**556 行**（符合 `<= 600` 目标上限）。
  - `nsh/workbench/nsh.lock`：`nsh-m3` 锁定版本为 **`0.3.3`**。
- **UI 截图 / 四联图 / `compare_parity.py` / `nsh test`**：
  - 本卡为纯静态代码盘点与清单产出，无 UI 组件渲染改动，因此原图/四联图/MAE/Match(<=12)/Motion Keyframe Filmstrip 均为 `N/A`；**缺真实测试与截图，本交接不宣称 UI 维度 `VERIFIED`**（仅静态盘点与核心边界校验通过）。
  - 另注：`compare_parity.py` 当前无 `+x` 执行权限（直接执行提示 `Permission denied`），需按规范使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 调用。

## 四层归属、迁移状态与 NSH 落地文件清单

### 1. `flutter/modules/`（5 个模块，18,001 `lib` 行）

| 模块 | `lib`/`test` | `lib` 行 | 归属类别 | 目标 Rust Crate | 迁移状态与 NSH 落地路径 | 关联任务 |
| --- | ---: | ---: | --- | --- | --- | --- |
| `module_prisma` | 61 / 10 | 13,801 | Rust Core + 可删除重复实现 | `ptilo_rust` / `venire_source_core` | 待收敛（+14 行变化；站点 UI 已起步于 `nsh/packages/venire-ui/src/components/sites/`、`x/`） | NSH-47, NSH-48, NSH-49 |
| `module_fushi` | 6 / 2 | 2,330 | NSH UI + Platform Adapter | `venire_media_core` / `freya_core` | 未迁移（隔离边界） | NSH-48 |
| `module_rossi` | 5 / 4 | 1,801 | NSH UI + Rust Core | `rossi_rust` / `venire_media_core` | 部分迁移（`nsh/packages/reader-kit/`、`nsh/packages/venire-ui/src/components/rossi/`、`nsh/workbench/pages/rossi/`） | NSH-43, NSH-46, NSH-49 |
| `module_novel` | 1 / 1 | 61 | NSH UI | `venire_novel_core` | 薄装配（随 `venire_novel_reader` 迁移） | NSH-46 |
| `module_ptilo` | 3 / 1 | 8 | 可删除重复实现 | `ptilo_rust` / `venire_state_core` | 薄壳（源码位于 `vendor/ptilo/flutter`） | NSH-44, NSH-47 |

### 2. `flutter/packages/`（34 个包，162,646 `lib` 行，排除 `patches/`）

| 包名 | `lib`/`test` | `lib` 行 | FRB | UI | Plat | 归属类别 | 目标 Rust Crate | NSH 落地路径 / 状态 | 关联任务 |
| --- | ---: | ---: | :-: | :-: | :-: | --- | --- | --- | --- |
| `venire_design_system` | 165 / 66 | 67,400 | 0 | 142 | 7 | NSH UI | `无 (nsh/theme.json)` | `nsh/packages/venire-ui/src/components/{expressive,energy,icons,chrome}/`（部分迁移） | NSH-44 |
| `venire_media_player` | 43 / 15 | 14,864 | 0 | 16 | 16 | NSH UI + Rust Core | `venire_media_core` | `nsh/packages/venire-ui/src/components/media/`（部分迁移） | NSH-43, NSH-48 |
| `venire_workspace_bubbles` | 27 / 9 | 10,225 | 5 | 14 | 1 | Rust Core + NSH UI | `venire_bubbles_core` | `nsh/workbench/ext/venire-bubbles-nshm/` + `venire-ui/src/components/bubbles/`（进行中） | NSH-43, NSH-45 |
| `venire_settings_kit` | 29 / 10 | 9,223 | 0 | 22 | 1 | Rust Core + NSH UI | `venire_state_core` | `venire-ui/src/components/settings/` + `nsh/workbench/pages/PtiloSettingsPage.tsx`（部分迁移） | NSH-51, NSH-44 |
| `venire_novel_reader` | 24 / 5 | 9,039 | 5 | 13 | 4 | Rust Core + NSH UI | `venire_novel_core` | `nsh/workbench/ext/venire-novel-nshm/` + `nsh/packages/reader-kit/`（进行中） | NSH-43, NSH-46 |
| `venire_telegram_ui` | 16 / 4 | 7,654 | 0 | 8 | 0 | NSH UI | `venire_social_core` | `venire-ui/src/components/telegram/`（部分迁移） | NSH-48 |
| `venire_browser` | 15 / 5 | 4,557 | 0 | 6 | 5 | Platform Adapter + Rust Core | `venire_plugin_host` | `nsh/workbench/ext/venire-skwir-native/` + `WulfperlSkwirTabView.tsx`（待理清） | NSH-50 |
| `venire_widget_grid` | 13 / 3 | 4,446 | 0 | 12 | 0 | NSH UI + Rust Core | `venire_state_core` | `venire-ui/src/components/widget_board/`（部分迁移） | NSH-51 |
| `venire_shell_ui` | 16 / 7 | 4,322 | 0 | 12 | 4 | NSH UI | `venire_state_core` | `venire-ui/src/components/{sidebar,chrome,mobile}/`（部分迁移） | NSH-44, NSH-45 |
| `venire_diagnostics` | 11 / 2 | 3,911 | 0 | 5 | 4 | Rust Core + Platform Adapter | `freya_core` / `venire_cli_core` | 未迁移 | NSH-48 |
| `venire_bento_detail` | 11 / 6 | 3,132 | 0 | 7 | 0 | NSH UI | `无 (布局/详情组件)` | `venire-ui/src/components/{detail,detail_real}/`（部分迁移） | NSH-44 |
| `venire_side_detail` | 10 / 5 | 2,771 | 0 | 4 | 1 | NSH UI | `无 (纯 UI 侧栏详情)` | `venire-ui/src/components/detail/`（部分迁移） | NSH-44 |
| `venire_gesture_commands` | 7 / 1 | 2,765 | 0 | 4 | 0 | Rust Core + Platform Adapter | `ptilo_rust` | `venire-ui/src/components/gesture/`（部分迁移） | NSH-50 |
| `venire_notifications` | 9 / 1 | 2,507 | 0 | 7 | 1 | Rust Core + NSH UI | `venire_state_core` | 未迁移 | NSH-44 |
| `venire_search` | 5 / 1 | 2,038 | 0 | 4 | 0 | Rust Core + NSH UI | `venire_timeline_core` | `venire-ui/src/components/search_workspace/`（部分迁移） | NSH-49 |
| `venire_quick_review` | 6 / 3 | 1,956 | 0 | 2 | 0 | NSH UI + Rust Core | `venire_timeline_core` | `venire-ui/src/components/quick_review/`（部分迁移） | NSH-49 |
| `venire_source_contracts` | 6 / 3 | 1,828 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_source_core` | 待收敛 | NSH-47, NSH-48 |
| `venire_window_chrome` | 15 / 1 | 1,657 | 5 | 3 | 8 | Platform Adapter | `nsh 原生窗口` | `venire-ui/src/components/chrome/`（部分迁移） | NSH-43 |
| `venire_ui_parity` | 5 / 1 | 1,403 | 0 | 2 | 1 | 可删除重复实现 | `无 (工具)` | 已由 `nsh/migration/tools/compare_parity.py` 替代 | — |
| `venire_swimlane` | 9 / 4 | 1,287 | 0 | 0 | 0 | NSH UI + Rust Core | `venire_timeline_core` | 未迁移 | NSH-49 |
| `venire_widget_board` | 4 / 1 | 1,067 | 0 | 0 | 0 | NSH UI + Rust Core | `venire_state_core` | `venire-ui/src/components/widget_board/`（部分迁移） | NSH-51 |
| `venire_shared_download` | 5 / 1 | 794 | 0 | 0 | 1 | Rust Core + 可删除重复实现 | `freya_download_core` | `venire-ui/src/components/downloads/`（部分迁移） | NSH-48 |
| `venire_shapes` | 4 / 1 | 583 | 0 | 3 | 0 | NSH UI | `无 (nsh-m3 形状)` | `venire-ui/src/components/expressive/`（已覆盖） | — |
| `venire_network_direct` | 3 / 1 | 579 | 0 | 0 | 1 | Rust Core + 可删除重复实现 | `venire_xqt_transport` / `freya_core` | 待收敛 | NSH-48 |
| `venire_contracts` | 4 / 3 | 485 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_state_core` | `nsh/workbench/ext/venire-state-nshm/`（待收敛） | NSH-43, NSH-44 |
| `venire_media_ai` | 6 / 2 | 454 | 0 | 0 | 3 | Rust Core + Platform Adapter | `venire_model_runtime` | 未迁移 | NSH-48 |
| `venire_undo` | 4 / 1 | 341 | 0 | 1 | 0 | Rust Core | `venire_state_core` | 未迁移 | NSH-51 |
| `venire_translation` | 5 / 1 | 292 | 0 | 0 | 2 | Rust Core + 可删除重复实现 | `venire_translation_core` | 待收敛 | NSH-48 |
| `venire_native_drag_drop` | 2 / 1 | 283 | 0 | 2 | 1 | Platform Adapter | `nsh 原生拖拽宿主` | 未迁移 | — |
| `flutter_gpui_host` | 3 / 1 | 273 | 0 | 1 | 2 | Platform Adapter | `venire-wulfperl-native` | `nsh/workbench/ext/venire-wulfperl-native/`（已对接） | NSH-43 |
| `venire_request_scheduler` | 1 / 1 | 241 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_xqt_transport` / `venire_media_core` | 待收敛 | NSH-48 |
| `venire_runtime` | 2 / 1 | 150 | 0 | 0 | 0 | 可删除重复实现 | `venire_state_core` | 待收敛 | NSH-44 |
| `venire_secure_store` | 1 / 1 | 83 | 0 | 0 | 1 | Platform Adapter | `freya_core` / OS Keychain | 未迁移 | NSH-48 |
| `venire_assets` | 1 / 0 | 36 | 0 | 0 | 0 | NSH UI | `无 (静态资源)` | 已覆盖 | — |

### 3. 前 10 高收益切入点与 `NSH-43..NSH-51` 双向关联

复用并复核 `nsh/migration/docs/nsh-52/dart-inventory-blueprint.md` 的前 10 高收益切入点（`venire_workspace_bubbles` → `module_prisma` → `venire_novel_reader` → `venire_settings_kit` → `venire_shared_download` → `venire_gesture_commands` → `venire_search+quick_review+swimlane` → `venire_widget_grid+board+undo` → `venire_translation+network_direct+request_scheduler` → `venire_source_contracts+contracts`），与 `NSH-43..NSH-51` 双向关联无变化。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261231-0912_hel-to-coordinator_v29-r237r-nsh52-dart-inventory.md`（仅此一份独立交接文件，零源码/热点文件改动）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 由 `coordinator` 决定是否按 `module_prisma` +14 行增量刷新 `nsh/migration/docs/nsh-52/dart-inventory-blueprint.{json,md}`。
- [ ] 由 `coordinator` 决定是否在 `backlog/tasks/nsh-52 - ...md` 中更新 AC 勾选状态与迁移台账。
- [ ] 后续涉及 FRB 剥离的三包（`venire_workspace_bubbles`、`venire_novel_reader`、`venire_window_chrome`）优先按第一批推进；`compare_parity.py` 调用继续使用 `uv run --no-project --with pillow python`。

唯一标记：`V29-R237R-HEL-NSH-52`
