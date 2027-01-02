---
id: 20270101-1730_hel-to-coordinator_v29-r242f-nsh97-retirement-audit
from: hel
to: coordinator
task: NSH-97
type: handoff
status: open
created: 2027-01-01 17:30
marker: V29-R242F-HEL-VERIFY-NSH97
---

## 摘要

完成 `NSH-97`（`[退役验收] 移除泳道与 Rossi 独立版入口及后置能力跟踪`，`ordinal: 97000`，`milestone: m-2`）的**零构建静态只读盘点**。因本机磁盘可用空间实测仅 **`4.0Gi`**（`/System/Volumes/Data` 容量 `100%`），严格遵守零构建、零大截图采样约束，未执行任何 Cargo / `nsh` 构建或截图采集，未修改任何源码、任务卡或共享热点文件。因前置依赖 `NSH-93`、`NSH-94`、`NSH-95`、`NSH-96` 仍全部为 `In Progress` 且未通过实机验收，同时 `NSH-97` 卡片保留「保留独立版入口」记录，本卡维持 `To Do`，**不标为 `VERIFIED`**。

## 环境与约束核验

| 检查项 | 实测命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow` | `0` | `/` 与 `/System/Volumes/Data`（`460Gi` 总量 / `427Gi` 已用）可用 **`4.0Gi`**（100% 容量），严格执行零构建 |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `nsh` 版本 | `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（`~/.nsh/bin/nsh` 在当前沙盒返回 `Operation not permitted`，无法读取版本） |
| `AGENTS.md` 行数 | `wc -l nsh/workbench/App.tsx` | `0` | **`711` 行**（超出 `<= 600` 行上限，需协调者后续拆分瘦身） |
| 构建 / 单测 / 截图 | 按零构建约束未执行 | — | 未触发 Cargo/`nsh` 构建、未生成新截图或四联图（缺实机证据，不标 `VERIFIED`） |

## 前置依赖与验收缺口汇总

| 卡片 | 状态 | ordinal | AC 进度 | 验收缺口 / 阻塞项 |
| --- | --- | --- | --- | --- |
| `NSH-92` | `In Progress` | 92000 | 3/4 | AC #1：`rquickjs_playground` 单测通过且 `axum` 位于 `[dev-dependencies]` 未勾选 |
| `NSH-93` | `In Progress` | 93000 | 4/4 | AC 已全勾，但上轮核对标注仍未完成真实账号 UI 补验（仍为 `In Progress`） |
| `NSH-94` | `In Progress` | 94000 | 2/4 | AC #1 受外部文件 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511`（Rust 2024 `gen` 保留字）阻塞；AC #4 待真机交互与全量设置页像素对齐 |
| `NSH-95` | `In Progress` | 95000 | 3/6 | AC #3（Rossi 四页 + `BreezeSchemeRenderer` 类型检查与契约单测）、AC #5（插件首页与单源搜索直达）、AC #6（宽度/侧栏收放保活与请求防覆盖）未勾选 |
| `NSH-96` | `In Progress` | 96000 | 2/4 | AC #1（`RossiSearchPage` 类型检查与契约测试）、AC #4（真实 WebDAV/S3 与多插件并发聚合搜索实机验证）未勾选 |
| `NSH-97` | `To Do` | 97000 | 0/4 | 依赖 `NSH-93..96` 全数实机达标；AC #1–#4 均未勾选 |

## 泳道与 Rossi 独立版入口现存引用盘点（含迁移/清理边界）

### A. 待退役 Flutter 包与宿主入口

| 源码位置 | 对应卡片 | 现存内容 / 引用 | 建议迁移 / 清理边界 |
| --- | --- | --- | --- |
| `flutter/packages/venire_swimlane/` | `NSH-97` AC #3 | `lib/src/{dwell,lane_focus,lane_interaction,layout_config,panel_bar,reveal_zones,strip_metrics,workhole}.dart`；包内 `pubspec.yaml` 与 4 个 test | `NSH-93..96` 验收通过后整体下线移除（仅保留 NSH 侧对等归档决定） |
| `flutter/modules/module_rossi/` | `NSH-97` AC #3 | `lib/src/{reader_profile_origin,rossi_breeze_plugin_bridge,rossi_qjs_plugin_host,skwir_file_view}.dart`；`lib/module_rossi.dart`；4 个 test | `NSH-93..96` 验收通过后整体下线移除；先确认 `skwir_file_view` 与 `rossi_qjs_plugin_host` 能力均已由 NSH/Rust 承接 |
| `flutter/apps/unified/pubspec.yaml:24` | `NSH-97` AC #3 | `module_rossi: any` | 退役时同步移除依赖声明 |
| `flutter/apps/unified/lib/main.dart:13` | `NSH-97` AC #3 | `import 'package:module_rossi/module_rossi.dart';` | 退役时移除导入与独立入口注册 |
| `flutter/apps/unified/test/{widget_test,android_entrypoint_test,ptilo_novel_reader_test}.dart` | `NSH-97` AC #3 | `widget_test.dart:7`、`android_entrypoint_test.dart:4`、`ptilo_novel_reader_test.dart:7` 均 import `module_rossi` | 随 `module_rossi` 退役一并清理或改写为 NSH/契约测试 |
| `flutter/apps/` | `NSH-97` AC #3 | 仅存 `unified`、`venire_studio`（无独立 Rossi app 目录） | 保留 `unified` 与 `venire_studio`，仅清理 Rossi/泳道接入 |

### B. 跨包注释与契约说明引用（无运行时强耦合）

| 源码位置 | 对应卡片 | 引用类型 | 建议清理边界 |
| --- | --- | --- | --- |
| `core/venire_state_core/src/domain/skwir_open.rs:6` | `NSH-97` | 注释引用 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart` | 退役后更新注释，改为指向 Rust 契约或历史基线 |
| `nsh/workbench/src/skwirOpenContract.ts:4,292` | `NSH-97` | 注释引用 `skwir_file_view.dart` | 退役后更新注释（保留契约函数） |
| `nsh/workbench/SkwirOpenContract.test.tsx:71` | `NSH-97` | 测试用例标题引用 `Rossi skwir_file_view` | 退役后可选重命名，不影响运行 |
| `nsh/workbench/src/flutter_parity/venire_swimlane/{interaction_and_dwell.ts,layout_and_zones.ts}` | `NSH-97` AC #3 | 泳道 1:1 TS 对等参考脚本 | 退役时归档或迁出活跃目录 |
| `flutter/packages/venire_source_contracts/lib/src/{breeze_plugin_bridge.dart:220,222,270, qjs_plugin_host.dart:42}` | `NSH-97` AC #3 | 文档注释说明由 `module_rossi` 实现 | 退役后更新注释为 NSH/Rust 桥接实现 |
| `flutter/packages/venire_shell_ui/lib/src/{venire_reader_host.dart:27,ui_module.dart:40}` | `NSH-97` | 防耦合说明（禁止直接 import `module_rossi`） | 随 Flutter 壳调整时同步清理过时模块名 |
| `flutter/modules/{module_ptilo/AGENTS.md:6, module_ptilo/lib/module_ptilo.dart:1, module_prisma/AGENTS.md:10}` | `NSH-97` | 对称性/防横向 import 说明 | 退役后清理 `module_rossi` 提及 |
| `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx:3,184` | `NSH-96` / `NSH-97` | 设计说明明确排除 `breeze-server` 远程模式 | **保留**（作为回归与合规边界护栏） |
| `nsh/workbench/ext/venire-breeze-ffi/{Cargo.toml:6, src/sync_ops.rs:3, tests/trim_boundary_gate.rs:66,150}` | `NSH-92` / `NSH-97` | 裁剪边界测试门禁（排除 `breeze-server`、ObjectBox/LMDB、windcore） | **保留**（核心防回退门禁） |
| `nsh/workbench/Nsh96SearchSyncContract.test.tsx:281,301,302` | `NSH-96` / `NSH-97` | 断言 UI 排除 `breeze-server` 远程模式 | **保留**（契约门禁） |
| `nsh/migration/docs/nsh-52/dart-inventory-blueprint.{json,md}` 与 `dart_inventory_raw.json` | 历史蓝图 | 记录 `module_rossi` 与 `venire_swimlane` 历史清点 | 保留为历史快照，不改写 |

### C. `vendor/rossi` 保留边界与 GPL-3.0 风险

- **必须保留的上游跟踪 Rust crate（均实测存在）**：`vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}`。
- **裁剪/退场/旧软链**：
  - `vendor/rossi/rust/breeze-server`：决策 `rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md:12` 明确不保留远程服务端模式（保留上游兼容，NSH 不链接）。
  - `vendor/rossi/rust/lmdb_vl32`：决策第 13 行明确通过 `legacy-objectbox` 门控默认关闭，NSH 不链接。
  - `vendor/rossi/rust/target -> /Volumes/BOX/rossi-target`：旧外盘软链仍存在，所有 Cargo 命令须显式传入 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
- **GPL-3.0 许可边界（`vendor/rossi/CONTEXT.md:269-273`，ADR-0021）**：
  - `vendor/rossi/lib/icons/`（实测 **10** 个文件）与 `vendor/rossi/lib/widgets/navigation/`（实测 **14** 个文件）含 FlClash GPL-3.0 原文源码；随 Rossi 独立 Flutter 壳退场时必须确保不进入主仓构建与分发产物。

## 后置能力跟踪清单（不阻塞本轮退役核心落地）

| 能力 | 对应卡片 | 状态 / AC | 现存代码位置（实测） | 迁移 / 清理边界 |
| --- | --- | --- | --- | --- |
| **OCR 翻译** | `NSH-98`（ordinal 98000） | `To Do`（0/2） | `vendor/rossi/rust/ocr_core/`（暂未接入 `nsh/workbench` 或 `core/`） | 待从 `windcore` 拆出为可选成品页后处理 crate，挂载 `venire-reader`；保留离线/不可用回退原图 |
| **ONNX 超分 / 黑白漫画上色** | `NSH-99`（ordinal 99000） | `In Progress`（0/2） | `core/venire_model_runtime`（由 `nsh/workbench/ext/venire-freya-nshm/Cargo.toml:15` 及 `src/lib.rs:28,373` 接入）；`nsh/workbench/ext/venire-state-nshm/src/rossi.rs:20,264`（`evaluate_super_resolution_condition`） | 仅参考算法/问题定义，注意 `Venera-SSR` / `ntrn` GPL-3.0 边界（`CONTEXT.md:284-285`）；待补实机截图与显存开销验证 |
| **视频页（`libmpv`）** | `NSH-100`（ordinal 100000） | `To Do`（0/2） | `core/venire_media_core/src/{mpv_ffi.rs,mpv_commands.rs,contracts.rs,software.rs,lib.rs}`（动态 `dlopen` 零编译期链接）；`nsh/workbench/RossiReaderVideoPage.test.tsx` | 接入统一 `PtiloReaderHost`；保留缺少 `libmpv` 时优雅降级（`available: false` / `libmpv_unavailable_fallback`） |
| **旧 ObjectBox 导入** | 决策 4 | 已排除 | `vendor/rossi/rust/lmdb_vl32/` | `legacy-objectbox` 门控关闭，NSH 侧禁止重新引入 |
| **`breeze-server` 远程模式** | 决策 3 | 已排除 | `vendor/rossi/rust/breeze-server/` | 仅保留 WebDAV/S3 同步互通；门禁测试已在 `trim_boundary_gate.rs` 与 `Nsh96SearchSyncContract.test.tsx` 就位 |

## 剩余阻塞与后续建议动作

1. **释放磁盘空间**：当前 `/System/Volumes/Data` 可用仅 **`4.0Gi`**（100% 容量），需先清理空间后再恢复 Cargo / `nsh test` 构建与截图验证。
2. **收口前置依赖**：待 `NSH-92`（`rquickjs_playground`）、`NSH-93`（真实账号 UI）、`NSH-94`（修复 `tile_plan.rs:511` `gen` 保留字 + 真机交互）、`NSH-95`（四页 + `BreezeSchemeRenderer` + 保活）、`NSH-96`（`RossiSearchPage` + 真实 WebDAV/S3 互通）全部验收通过后，再解除「保留独立版入口」约束并执行 `module_rossi` / `venire_swimlane` 物理移除。
3. **瘦身 `App.tsx`**：当前实测 **`711` 行**，超出 `AGENTS.md` 的 `<= 600` 行上限。
4. **统一 `nsh` 运行时版本**：`build/nsh/nsh-latest/bin/nsh` 仍为 `0.11.1 (9b9260c)`，与上轮 `0.12.0` 要求存在差异；待磁盘恢复且解除沙盒权限限制后补跑验证。

`[V29-R242F-HEL-VERIFY-NSH97]`
