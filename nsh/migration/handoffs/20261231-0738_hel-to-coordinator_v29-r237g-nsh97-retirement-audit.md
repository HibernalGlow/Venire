---
id: 20261231-0738_hel-to-coordinator_v29-r237g-nsh97-retirement-audit
from: hel
to: coordinator
task: NSH-97
type: handoff
status: open
created: 2026-12-31 07:38
marker: V29-R237G-HEL-NSH-97
---

## 摘要

完成 `NSH-97`（`[退役验收] 移除泳道与 Rossi 独立版入口及后置能力跟踪`，`ordinal: 97000`，`milestone: m-2`）的只读无冲突盘点与独立交接，未修改任何源码、任务卡或共享热点文件。因前置依赖 `NSH-93/94/95/96` 均未全部完成（且本轮缺少真机/在线插件与截图证据），本卡维持 `To Do`，**不宣称 `VERIFIED`**。

## 依赖任务现状核对

| 任务 | 状态 | AC 进度 | 关键未完成/阻塞项 |
| --- | --- | --- | --- |
| `NSH-92` | `In Progress` | 3/4（#2/#3/#4 勾选） | AC #1：`rquickjs_playground` 单测 166 passed / 35 failed / 5 ignored（localhost 私有网络守卫拦截等） |
| `NSH-93` | `In Progress` | 3/4（#1/#2/#3 勾选） | AC #4：待非沙盒联网真机/真实在线插件章节切页、续读回写与 Metal GPU 截图补验 |
| `NSH-94` | `In Progress` | 2/4（#2/#3 勾选） | AC #1：`venire-reader` 单测受外部文件 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` Rust 2024 `gen` 保留字编译错误阻塞；AC #4：待真机键鼠/触摸手势与全量设置页像素对齐 |
| `NSH-95` | `To Do` | 0/4 | Rossi 唯一聚合工作区页面（`RossiDiscoverPage` / `RossiPluginsPage` / `RossiBookshelfPage` / `RossiUpdatesPage` / `BreezeSchemeRenderer`）尚未落地验收 |
| `NSH-96` | `To Do` | 0/4 | `RossiSearchPage`、WebDAV/S3 云同步设置分区、`SharedDownloadSiteRegistry` 章节下载桥接尚未落地验收 |
| `NSH-97` | `To Do` | 0/4 | 依赖上述任务全部实机验证达标后方可执行退役清理 |

## 文档与当前入口盘点

### 1. `vendor/rossi/CONTEXT.md` 与决策文档核对
- **决策依据**：`backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md`（已采纳，2026-12-30）确立 5 项决策：按源/按插件发现页、唯一 `rossi` 总聚合站点、保留 WebDAV/S3 云同步并移除 `breeze-server` 模式、默认剔除旧 ObjectBox（`breeze-lmdb` / `sevenz-rust`）、操作绑定自定义与九宫格为退役硬门槛。
- **数据边界**：`~/.freya/projects/rossi/breeze.sqlite`（兼容 `schema_v3.sql` v5）与 `ptilo.db` 保持「合壳不分库」。
- **许可边界风险（ADR-0021）**：`vendor/rossi/CONTEXT.md` 明确记录 `vendor/rossi/lib/icons/`（10 个 Dart 文件）与 `vendor/rossi/lib/widgets/navigation/`（14 个 Dart 文件）含 FlClash **GPL-3.0** 原文搬入源码；随 Rossi 独立 Flutter 壳退场时须一并清理或完成合规退出决策。
- **Rust 内核保留边界**：
  - 保留上游跟踪 crate：`vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}`。
  - NSH 侧已有双 crate 隔离扩展：`nsh/workbench/ext/{venire-breeze-ffi, venire-breeze-native}`（及 `venire-reader` 等共 11 个 ext 目录）。
  - 独立壳退场相关/非核心 crate：`vendor/rossi/rust/breeze-server`（决策明确不保留远程模式）、`vendor/rossi/rust/lmdb_vl32`（`legacy-objectbox` 门控关闭）、`vendor/rossi/rust/ocr_core`（后置独立跟踪）。

### 2. 当前代码入口盘点
- **`nsh/workbench/App.tsx`**：实测 `555` 行（符合 `AGENTS.md` `<= 600` 行目标），已通过 `./src/rossiContract` 接入 `ROSSI_DEFAULT_TAB`、`buildRossiSidebarDestinations`、`buildRossiMobileDockTabs`、`isRossiNavId`、`isRossiWorkspaceId`、`normalizeRossiNavId`。
- **`nsh/workbench/src/rossiContract.ts`**：已实现唯一 `ROSSI_WORKSPACE_ID = "rossi"` 聚合工作区契约与 `isHiddenLegacyBreezeWorkspace` 过滤 `breeze.*` 逻辑；桌面 3 组 7–8 项、移动 5 格 Dock 与决策文档一致。
- **待退役 Flutter 壳与泳道入口**：
  - `flutter/modules/module_rossi/`（在 `flutter/apps/unified/pubspec.yaml:24` 中声明 `module_rossi: any`）。
  - `flutter/packages/venire_swimlane/`（泳道壳包）。
  - `flutter/apps/` 当前存在 `unified`、`venire_studio`。
- **NSH 侧残留引用（需退役时评估）**：
  - `nsh/workbench/src/skwirOpenContract.ts:4` 注释引用 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`。
  - `nsh/workbench/src/flutter_parity/venire_swimlane/{layout_and_zones.ts, interaction_and_dwell.ts}`（泳道对等参考脚本，退役时确认归档或移除）。
  - `vendor/rossi/rust/target -> /Volumes/BOX/rossi-target`（旧外盘软链，注意统一构建目标已切换为 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。

## 退役检查清单（待 NSH-93..96 达标后执行）

- [ ] **门禁 1**：`NSH-93`（零拷贝 `venire-breeze://` + 漫画详情）、`NSH-94`（操作绑定 + 九宫格硬门槛）、`NSH-95`（唯一 Rossi 工作区 4 页面）、`NSH-96`（聚合搜索 + 下载中心 + WebDAV/S3 云同步）全部通过实机验证。
- [ ] **门禁 2**：确认 `breeze.sqlite` 用户数据无未迁移遗留，且 WebDAV/S3 云同步与上游 Breeze App 互通验收通过。
- [ ] **门禁 3**：从 `flutter/apps/unified/pubspec.yaml` 移除 `module_rossi` 依赖，下线 `flutter/modules/module_rossi/` 与 `flutter/packages/venire_swimlane/` 入口，同步更新 `nsh/workbench/src/skwirOpenContract.ts` 注释及 `flutter_parity/venire_swimlane/` 归档策略。
- [ ] **门禁 4**：确认保留 `vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}` 上游跟踪；确认独立壳退场后 FlClash GPL-3.0 导航源码（`vendor/rossi/lib/icons/`、`vendor/rossi/lib/widgets/navigation/`）不再进入主仓构建与分发产物。
- [ ] **门禁 5**：执行全量构建、回归测试（`nsh test --target macos --offline` + `cargo test`）及桌面/移动端四联截图验收（`compare_parity.py`，`Match(<=12px) >= 95%`）。
- [ ] **门禁 6**：将下方后置能力拆分为独立 Backlog 任务卡后，再更新 `NSH-97` 状态。

## 风险清单

| 风险 | 严重度 | 说明与缓解 |
| --- | --- | --- |
| GPL-3.0 许可混用 | 高 | `vendor/rossi/lib/icons/` 与 `vendor/rossi/lib/widgets/navigation/` 含 FlClash GPL-3.0 源码（ADR-0021）；退役独立 Flutter 壳时须确保主仓不再引用 |
| 外部文件阻塞 `venire-reader` 测试 | 高 | `NSH-94` 记录 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 触发 Rust 2024 `gen` 保留字错误，未修复前无法完成退役硬门槛 Rust 单测 |
| `rquickjs_playground` 单测未全绿 | 中 | `NSH-92` 记录 35 项失败（含 localhost 私有网络守卫拦截），需确认是否影响真实插件运行时 |
| 数据迁移/互通遗漏 | 中 | `breeze.sqlite` 保持独立分库，退役前须验证 WebDAV/S3 与上游 Breeze 双向同步无字段丢失 |
| 外盘软链与统一 target 混用 | 低 | `vendor/rossi/rust/target` 仍指向 `/Volumes/BOX/rossi-target`，所有 Cargo 命令须显式传入 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` |

## 后置能力跟踪表（不阻塞本轮核心落地）

| 能力 | 当前资产 / 依赖 | 规划挂载点 | 建议独立任务状态 |
| --- | --- | --- | --- |
| **OCR 翻译** | `vendor/rossi/rust/ocr_core/`（待从 `windcore` 拆出为可选成品页后处理 crate） | `venire-reader` 成品页缓存位（ADR-0018，`CONTEXT.md`） | 待拆分（Deferred） |
| **ONNX 超分 / 黑白漫画上色** | 依托 `core/venire_model_runtime`（注意 `Venera-SSR` GPL 边界，仅参考算法/问题定义） | `venire-reader` 成品页缓存位（需显式解冻 ADR） | 待拆分（Deferred） |
| **视频页（`libmpv`）** | 既有 `nsh-three-layer-architecture-and-native-primitives.md` 规划（`CONTEXT.md` ADR-0016） | 统一 `PtiloReaderHost` | 待拆分（Deferred） |
| **旧 ObjectBox 导入** | `breeze-core` `legacy-objectbox` feature / `vendor/rossi/rust/lmdb_vl32/` | 默认关闭，不随 NSH 链接 | 明确剔除 |
| **`breeze-server` 远程模式** | `vendor/rossi/rust/breeze-server/` | 决策 3 明确不保留 | 明确移除 |

## 实测与验收证据

- **命令 1**：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出摘要：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- **命令 2**：`/Users/glow/.local/zeron-cli/zeron tool --help`
  - 退出码：`0`
  - 说明：需 `ZERON_RUN_FILE` 或 `ZERON_MCP_URL` + token；本会话环境变量未注入该会话句柄，故改用本地直接执行。
- **命令 3**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.test.tsx`（及附加 `PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）
  - 退出码：`1`
  - 阻塞原因：`error run cargo metadata: No such file or directory (os error 2)`（当前执行环境 `PATH` 下未找到 `cargo`）。
- **四联图 / MAE / Match(<=12)**：本轮为 `NSH-97` 只读退役盘点与交接，未生成新截图与四联图（缺真实测试与截图证据，**不标为 `VERIFIED`**）。
- **源码改动**：无（未改动 `App.tsx`、任何源码、任务卡或共享热点文件）。

## 需要对方处理的事项 / 剩余步骤

- [ ] 协调者跟进 `NSH-92`（`rquickjs_playground` 35 项失败）、`NSH-93`（真机/在线插件与 GPU 截图）、`NSH-94`（`tile_plan.rs:511` `gen` 保留字修复 + 真机手势验证）、`NSH-95` 与 `NSH-96` 落地验收。
- [ ] 待非沙盒终端（含 `cargo` 与 `ZERON_RUN_FILE`）补跑 `nsh test --target macos --offline App.test.tsx` 及 Rossi 相关测试与桌面/移动四联图。
- [ ] `NSH-93..96` 全部达标后，按上述退役检查清单执行清理并拆分 OCR / 超分 / 上色 / `libmpv` 独立 Backlog 任务。

`[V29-R237G-HEL-NSH-97]`
