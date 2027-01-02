---
id: 20270101-1910_hel-verify-nsh48-to-coordinator_v29-r243m-hel-verify-nsh48
from: hel-verify-nsh48
to: coordinator
task: NSH-48
marker: V29-R243M-HEL-VERIFY-NSH48
type: handoff
status: open
verdict: NOT_VERIFIED
created: 2027-01-01 19:10
---

# V29-R243M-HEL-VERIFY-NSH48 只读静态盘点报告

## 摘要

按要求完成 `NSH-48`（下载、同步与 Freya 存储统一后端接入 NSH）的**只读静态盘点**：核对任务卡、既有交接（`r237s`、`r241b`）、6 个 Rust Core crate、`nsh/workbench/ext/venire-freya-nshm/`、`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`、`nsh/workbench/src/` 前端接线、归档 OpenSpec 与现有 Flutter 原版基线截图。

- **零代码改动**：未修改任何源码或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.json`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- **验证结论**：**`NOT_VERIFIED`**（严禁标为 `VERIFIED`）。本轮为只读静态盘点且受磁盘空间告警约束（要求 `<5Gi` 严禁 Cargo/nsh 构建或截图采样），未执行 Cargo/nsh 构建、`nsh test`、截图采样或 `compare_parity.py` 四联图。

## 一、环境与磁盘实测快照

| 检查项 | 实测结果 |
| --- | --- |
| `df -h /` | `Filesystem /dev/disk3s1s1`：`Size 460Gi` / `Used 13Gi` / `Avail 5.8Gi` / `69%`（仍处于紧平衡，未执行构建或截图） |
| `/Users/glow/.local/zeron-cli/zeron status` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` |
| `build/nsh/nsh-latest/bin/nsh --version` | `nsh 0.11.1 (9b9260c)`（退出码 `0`） |
| 关键文件行数（`wc -l`） | `venire-freya-nshm/src/lib.rs`: `703`、`platform_services.rs`: `828`、`App.tsx`: `43`、`venire-ptilo-native/src/facades.rs`: `826`（均 `<= 1000`，`App.tsx <= 600`） |
| Git 状态（被盘点关键路径） | `git status --short -- nsh/workbench/ext/venire-freya-nshm nsh/workbench/nsh.json nsh/workbench/src/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts` 输出为空（`venire-freya-nshm` 两文件已在工作区基线中干净落库） |

## 二、任务卡与 OpenSpec 对齐

- **任务卡**：`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`
  - 状态：`To Do`；优先级：`medium`；依赖：`NSH-44`；标签：`rust-first`, `freya`, `downloads`, `sync`, `flutter-compat`, `p1`
  - AC #1：NSH 下载/同步/翻译/模型页面均通过 Rust RPC 驱动，无 TSX 侧路径拼接或文件系统直写逻辑。
  - AC #2：Rossi 与 Ptilo 在 Freya 数据根下的数据归属隔离保持不变，共享资产与 Registry 继续留在共享层。
  - AC #3：`venire_model_runtime` 支持宿主注入模型目录（桌面/Android 一致），并与 Flutter 共享兼容。
- **核心 Specs**：
  - `backlog/docs/specs/shared-data.md`（`doc-12`）：单一 `.freya` 数据根真源，`projects/{venire,rossi,ptilo}` 平级隔离，共享模型与下载落在 `shared_models` / `shared_downloads`。
  - `backlog/docs/specs/backend-contracts.md`（`doc-1`）：Rust 优先路由与站点适配器集中注册。
- **相关归档 Changes**（`backlog/archive/openspec-changes/`）：
  - `freya-visible-downloads-and-media-visibility`（含 `proposal.md`、`design.md`、`specs/`、`tasks.md`）
  - `fix-ptilo-download-center-storage-timeline`（最新下载中心与存储时间线修正）
  - `accelerate-ptilo-download-transport`、`add-ptilo-download-history-and-clear-guard`、`add-ptilo-bookmark-state-cloud-sync`、`add-ptilo-cloud-sync-status-indicator`、`fix-ptilo-sync-status-regressions`、`add-ptilo-feed-translation-and-follow`

## 三、六大 Core Crate 与 NSH 接入现状逐项盘点

| 领域 / Crate | 现有 Rust 实现与 `nshm` 门面 | 前端接线现状（`nsh/workbench/src/`） | 核心缺口 / 风险 |
| --- | --- | --- | --- |
| `core/freya_core` | `venire-freya-nshm/src/lib.rs` 已暴露 `FreyaStorageFacade`（`inspect_layout`、`ensure_skeleton`、`load_manifest`、`probe_capabilities`、`android_mediastore_target`），严守 `projects/{rossi,ptilo}` 隔离与 `shared/` 共享层 | `rg` 实测 `workbench/src` 对 `venire-freya-nshm` / `FreyaStorageFacade` **引用数为 0** | **`venire-freya-nshm` 未在 `nsh/workbench/nsh.json` 注册**，前端无法实际调用 |
| `core/freya_download_core` | 双轨现状：① `venire-ptilo-native/src/facades.rs` 的 `PtiloDownloadFacade`（经 `ptilo-engine` 转发 `booru_download.*`、`download.roots.*`、`download.nomedia.*`、`download.migration.*`、`center_request`）；② `venire-freya-nshm` 的 `FreyaDownloadFacade`（直连 Rust，补齐 `roots_register`、`roots_update_health`、`nomedia_*`、`migration_plan`，零 `dlopen`） | 实际在用 `PtiloDownloadFacade`：`ptiloDownloadStorage.ts`、`DownloadStorageHost.tsx`、`ptiloDownloadQueue.ts`、`downloadClient.ts`；Rossi 侧走 `rossiDownloads.ts`（`SharedDownloadSiteRegistry` + `rossiCruxBridge` + `rossiBackend`） | ① `FreyaDownloadFacade` 未注册、未接线，且缺 `migration_execute` 与 `booru_download.*` 队列方法；② 两套门面职责重叠，需明确单源切换方案 |
| `core/venire_model_runtime` | `venire-freya-nshm/src/lib.rs` 已暴露 `FreyaModelFacade`（`resolve_default_models_dir`、`list`、`path_of`、`register_existing`、`remove`），强制宿主注入绝对路径 `models_dir` | `workbench/src` 无任何 `FreyaModelFacade` 调用或模型管理宿主页面 | 缺 `nsh.json` 注册、缺前端 RPC 封装与 UI 接入；缺 `install`（流式下载/校验安装）门面方法 |
| `core/venire_sync_core` | `venire-ptilo-native/src/facades.rs` 已暴露 `PtiloSyncFacade`（`sync_status`、`sync_test`、`sync_now`、`sync_config_save`、`sync_export_zip`、`sync_import_zip`） | `ptiloSyncClient.ts` 已绑定 `PtiloSyncFacade`；`syncCompatHelpers.ts:156-159` 仅含展示/文档用途常量 `FREYA_SHARED_PATHS`（`~/.freya/...`），无 `node:*` FS 直写 | 未与 `venire-freya-nshm` 统一；`ptiloSyncClient.ts` 尚未透出 `syncTest`、`exportZip`、`importZip` 的完整 UI 接线 |
| `core/venire_source_core` | 独立 Rust crate（含 `virtual_book.rs`、`source_driver.rs`、`storage_sink.rs`、`export_projector.rs`、`ptilo_adapter.rs`、`rossi_host.rs`、`download_transport.rs` 及 `prisma/` 子模块） | `flutter_parity/venire_contracts.ts` 仅保留只读契约描述符注释 | **尚未建立独立 `nshm` 门面**（无 `venire-source-nshm` 或 `FreyaSourceFacade`），未直连 NSH |
| `core/venire_translation_core` | 独立 Rust crate（`lib.rs`、`cloud.rs`、`gguf.rs`、`plan.rs`）；前端经 `detailTranslationTransport.ts` 调 `translation.capabilities` / `translation.credentials.set` / `translation.apple` / `translation.translate` / `tags.translate_batch` | `detailTranslationTransport.ts` + `cardTranslation.ts` 已采用 `Crux -> Apple -> Rust` 票据 continuation 协议，不落盘凭据 | 依赖路由编辑器与凭据安全存储（协同 `NSH-57`）；旧交接记录离线缺 `aws-lc-rs` |
| **增量发现：`NSH-75` 非 UI 平台服务** | `venire-freya-nshm/src/platform_services.rs`（828 行，2027-01-02 更新）已新增 `FreyaPlatformFacade`：`gallery_plan_save`、`gallery_export_desktop`、`background_session_transition`、`proxy_validate`、`proxy_evaluate_config`、`device_evaluate_download_policy`（含 4 个单元测试） | `workbench/src` 引用数为 **0**（未注册于 `nsh.json`） | `r241b` 交接尚未记载该文件；需随 `venire-freya-nshm` 一并验证并决定接入时机 |

## 四、工具链与截图基线盘点

- **关键工具链版本阻塞（静态确认）**：
  - `nsh/workbench/ext/venire-freya-nshm/Cargo.toml` 声明 `nsh-core = "0.12.0"`；
  - 实测 `build/nsh/nsh-latest/bin/nsh --version` 为 **`nsh 0.11.1 (9b9260c)`**；
  - 在 `nsh` 升级到 `0.12.0` 或对齐 `nsh-core` 版本前，即使磁盘充裕，`nsh test` 也会在版本校验阶段失败（与 `r241b` 记录一致）。
- **既有 Flutter 原版基线截图**（只读确认存在）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`：`downloads-1.png` ~ `downloads-4.png`、`downloads-editor.png`（2026-12-27）；
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/`：`downloads-1.png` ~ `downloads-4.png`、`downloads-editor.png`、`settings-download.png`、`settings-backup.png`、`settings-aiTranslate.png`（2026-12-27）。
- **四联对照图 / MAE / Match(<=12)**：**未执行**（本轮严格遵守只读静态盘点及 `<5Gi` 禁构建/禁截图约束）。

## 五、可派发任务清单（按依赖与热点边界拆分）

1. **`NSH-48-T1`（coordinator · 共享热点）注册 `venire-freya-nshm` 并解决 `nsh 0.11.1` vs `0.12.0` 阻塞**
   - 目标：升级或指向 `nsh 0.12.0` 二进制后，在 `nsh/workbench/nsh.json` `dependencies` 中加入 `"venire-freya-nshm": { "path": "ext/venire-freya-nshm" }`。
   - 依赖：本机磁盘清理至安全水位（建议 `>=15Gi`）。
2. **`NSH-48-T2`（后端验证切片 · 非热点）跑通 `venire-freya-nshm` 与三大 Core Crate 单测**
   - 命令（显式 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
     - `cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml`（覆盖 `lib.rs` 5 个单测 + `platform_services.rs` 4 个单测）
     - `cargo test --offline --manifest-path core/freya_core/Cargo.toml`
     - `cargo test --offline --manifest-path core/freya_download_core/Cargo.toml`
     - `cargo test --offline --manifest-path core/venire_model_runtime/Cargo.toml`
3. **`NSH-48-T3`（下载/存储收口切片 · 避免双门面漂移）**
   - 决策并统一 `FreyaDownloadFacade`（直连）与 `PtiloDownloadFacade`（转发 `ptilo-engine`）的分工；若切换 `ptiloDownloadStorage.ts` 到 `FreyaDownloadFacade`，补齐 `migration_execute` 与 `FreyaDownloadFacade` 参数契约测试；同步确认 `rossiDownloads.ts` 与 `SharedDownloadSiteRegistry` 的 AC #2 隔离断言。
4. **`NSH-48-T4`（模型目录宿主接入切片）**
   - 新建前端薄 RPC 客户端对接 `FreyaModelFacade`（`resolve_default_models_dir`、`list`、`path_of`、`register_existing`、`remove`），并在需要时补齐流式 `install` 入口；确保桌面/Android 统一由宿主注入绝对路径。
5. **`NSH-48-T5`（`venire_source_core` 与 `venire_translation_core` 后续切片）**
   - 新建独立 `venire-source-nshm`（或经 `coordinator` 批准挂入 `venire-freya-nshm`）暴露 `virtual_book` / `source_driver` / `export_projector` 能力；协同 `NSH-57` 完成翻译路由编辑器与凭据安全存储联调。
6. **`NSH-48-T6`（`NSH-75` 平台服务接线切片）**
   - 基于已落库的 `venire-freya-nshm/src/platform_services.rs`（`FreyaPlatformFacade`），将桌面导出、后台下载会话、代理校验脱敏与设备限流策略接入对应设置/下载宿主。
7. **`NSH-48-T7`（视觉与单测验收切片）**
   - 在具备 `nsh 0.12.0` 与充足磁盘后，跑 `nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx`，并对 `downloads`、`settings-download`、`settings-backup`、`settings-aiTranslate` 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出桌面+移动四联对照图，记录实测 `MAE` 与 `Match(<=12)`（`>=95%`）后方可标记 `VERIFIED`。

## 六、本轮产出文件

- 新增：`nsh/migration/handoffs/20270101-1910_hel-verify-nsh48-to-coordinator_v29-r243m-hel-verify-nsh48.md`（本文件）
