---
id: 20261228-r49_nsh48-freya-download-sync-plan
from: worker-r49
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-28 02:20
---

## 摘要

已完成 `NSH-48`（下载、同步与 Freya 存储统一后端接入 NSH）的**六大核心 Rust crate 审计**与 **NSH 前端路径拼接 / 文件系统直写缺口盘点**，并给出保持 Rossi/Ptilo 数据归属隔离与老版 Flutter 完全兼容的统一 Rust RPC 接入方案。本轮为只读审计与接入方案产出，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`
  - 状态：`To Do`；优先级：`medium`；前置依赖：`NSH-44`（Crux `venire_state_core` 统一业务状态运行时接入 NSH，`To Do`）
  - 标签：`rust-first`, `freya`, `downloads`, `sync`, `flutter-compat`, `p1`
  - AC 要求：(1) NSH 下载/同步/翻译/模型页面均通过 Rust RPC 驱动，无 TSX 侧路径拼接或文件系统直写逻辑；(2) Rossi 与 Ptilo 在 Freya 数据根下的数据归属隔离保持不变，共享资产与 Registry 继续留在共享层；(3) `venire_model_runtime` 支持宿主注入模型目录（桌面/Android 一致），并与 Flutter 共享兼容。
- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`，Data dir `/Users/glow/.zeron`，Mode `synced`，Engine `running (pid 47117)`，IPC `not listening on 127.0.0.1:27654`）。
- **只读边界核查**：`git status --short -- flutter vendor`（exit code `0`）输出 `? vendor/ptilo`（既有未跟踪子模块条目，本轮零改动 `flutter/` 与 `vendor/`）。
- **Rust 单测执行阻塞说明**：本会话未连接 `/Users/glow/.rustup` 与 `/Volumes/BOX/rossi-target`；直接运行 `cargo test --manifest-path core/freya_core/Cargo.toml --no-run`（exit code `0`，内部输出错误）触发 rustup 尝试联网同步（受沙盒 DNS 拦截）；显式指定 `RUSTUP_HOME=/Users/glow/.rustup` 报 `could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒目录访问边界）。需在已授权完整工具链的 runner 中执行 6 个 crate 的 `cargo test` 后方可进入验收。
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（本轮为 `NSH-48` 后端架构审计与 RPC 接入方案任务，不涉及 UI 改动；**缺运行证据，不得标为 `VERIFIED`**）。

## 一、六大目标 Rust Crate 审计基线

| Crate | `src/*.rs` / LOC | 关键依赖（无 FRB 硬绑） | 测试目录 | 核心公开能力与契约 |
| --- | ---: | --- | --- | --- |
| `core/freya_core` | 9 / 3,271 | `rusqlite` (`bundled`, `backup`), `serde`, `serde_json`, `tempfile`, `thiserror` | `tests/freya_core_tests.rs` | `FreyaPlatform`、`FreyaLayout`、`resolve_host_root`、`resolve_default_downloads_root`、`resolve_android_mediastore_relative_path`、`ensure_root_skeleton`、`load_manifest` / `save_manifest_atomic`、`prepare_rossi_project` / `inspect_rossi_project` / `prepare_ptilo_project` / `ensure_venire_project`、`probe_storage_capabilities`、`sha256_bytes` / `sha256_file` |
| `core/freya_download_core` | 9 / 2,647 | `freya_core`, `serde`, `serde_json`, `thiserror` | 内置 `index_tests.rs`, `visible_downloads_tests.rs` | `DownloadRootsRegistry`（`FsPath` / `AndroidMediaStore` / `AndroidSafTree`）、`DownloadDeliveryMode`（`DirectVisible` / `PrivateWithOneWayPublish`）、`load_download_roots` / `register_download_root` / `set_active_download_root` / `set_delivery_mode` / `set_android_unified_downloads` / `update_root_health`、`resolve_asset_disk_path`、`read_work_index` / `register_asset` / `save_work_metadata`、`plan_migration` / `execute_migration`、`load_nomedia_policy` / `inspect_nomedia_entries` / `ensure_protected_nomedia` / `set_directory_nomedia` |
| `core/venire_source_core` | 9 / 2,180 | `async-trait`, `ptilo-contracts`, `ptilo-network`, `tokio`, `xxhash-rust`, `serde`, `thiserror` | 内置单测 | `DownloadStorageSink` trait、`RossiDownloadSink`（`<download_root>/f_<xxh3_128(source_id)>/f_<xxh3_128(comic_id)>/<chapter>/<page>.<ext>`）、`PtiloStandaloneSink`（`.freya/projects/ptilo/downloads/`）、`NativeSourceDriver` / `NativeSourceRegistry`、`PtiloDownloadTransport`、`RossiNativeSourceHost`、`VirtualBookDescriptor`、`ExportProjector` |
| `core/venire_sync_core` | 3 / 525 | `reqwest` (`rustls`), `reqwest-middleware`, `reqwest_dav`, `serde-xml-rs`, `url`, `tokio`, `thiserror` | 内置单测 | `ManagedRoots`（`sync_root` + `legacy_roots`）、`WebDavClient`（`test_connection` / `ensure_directory` / `head_etag` / `download` / `upload` / `list_managed` / `delete_many`）、`path.rs` 远端路径规范化（423/429/5xx 退避重试 3 次，403 `TrafficRateExhausted` 显式报错） |
| `core/venire_translation_core` | 6 / 1,290 | `reqwest` (`rustls`), `futures-util`, `md-5`, `tokio`, `unicode-segmentation`, 可选 `venire-model-runtime` | `src/tests.rs`, `src/plan/tests.rs` | `Provider`（`Google` / `Baidu` / `IndexTranslate` / `Microsoft` / `LocalModel` / `Gguf { models_dir, model_id }`）、`Translator::translate`、`TranslationPlan`、`Secret`、`IndexModel`；`LocalModel` 强制限制 loopback 地址且禁代理；`Gguf` 支持宿主注入 `models_dir` |
| `core/venire_model_runtime` | 4 / 750 | `serde`, `serde_json`, `sha2`, `thiserror`, 可选 `llama-cpp-2` (`android-shared-stdcxx`), 可选 `image` | `src/tests.rs` | `ModelStore`（`open` / `root` / `list` / `path_of` / `install` / `register_existing` / `remove`）、`Engine`（`Gguf` / `Onnx`）、`ModelEntry`（`manifest.json` 原子写入）、`IdleSlot<T>`（空闲自动卸载，避免 1GB+ GGUF 常驻移动端）；**不自行派生平台路径，强制宿主注入绝对路径 `models_dir`** |

关键架构结论：
1. **6 个目标 crate 均已零 FRB 硬依赖**，可直接在 NSH 宿主同进程或通过 `libptilo_uniffi` C-ABI 复用。
2. **Rossi / Ptilo 数据归属隔离已在 Rust 层严格定义**（`core/freya_core/src/paths.rs`）：
   - 顶层骨架：`.freya/manifest.json`、`.freya/.nomedia`、`system/{migrations,locks,registry}/`（含 `maintenance` 屏障）、`cache/`、`logs/`
   - **共享层（跨应用共享）**：`.freya/shared/{models,fonts,metadata,dictionaries,resources,downloads}/`
     - `shared/metadata/download_roots.json`（多下载根注册表）
     - `shared/metadata/download_migration_state.json`（迁移检查点）
     - `shared/metadata/nomedia_policy.json`（`.nomedia` 策略）
     - `shared/models/manifest.json` + `<engine>/<id>/<file>`（`venire_model_runtime`）
     - `shared/downloads/<source>/<work_id>/` 与 `shared/metadata/downloads/<source>/<work_id>.json`
   - **项目隔离层（严格分离）**：
     - `.freya/projects/ptilo/{database,library,downloads,plugins,models,cache,config,workspace}/`（含 `ptilo_rust.db`、`ptilo_tag_user.db`、`ptilo_agent_ops.db`；保持 Room 3.0.3 `PRAGMA user_version = 14` 不变，ADR-0018）
     - `.freya/projects/rossi/{database,library,downloads,plugins,models,cache,config,workspace}/`（`RossiDownloadSink` 使用 `f_<xxh3_128(segment)>` 编码，与 `vendor/rossi/rust/src/api/simple.rs::encode_path` 完全一致）
     - `.freya/logs/<project>/` 按项目隔离
3. **`nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 已内置 Android 环境注入原语**：
   - `init_android_paths(files_dir, shared_root, has_storage_permission)` 已实现私有沙盒回退（`HOME`/`FREYA_HOME` → `files_dir`，仅当 `has_storage_permission == true` 且 `shared_root` 为合法绝对路径时才注入 `platformOverrideRoot`）。

## 二、NSH 前端路径拼接 / 文件系统直写缺口盘点

对 `nsh/` 全量 `.ts`/`.tsx`/`.js`/`.jsx`/`.mjs`（排除 `node_modules`/`dist`/`target`/`.nsh`/`types`/`ptilo_ast`/`*.d.ts`）执行正则扫描，共命中 **109 处**引用，其中绝大多数为**注释说明、UI 展示文案或 `freyaSharedStore` 的只读默认值注释**，**未发现 TSX 侧直接 `import "node:fs"`、`import "node:path"`、`readFile`/`writeFile`/`mkdirSync`/`localStorage`/`IndexedDB` 的硬违规直写**。

真正的接入缺口集中在 **RPC 桥接层覆盖不足** 与 **缺失命名空间**：

| 层级 | 文件 / 范围 | 现状 | 缺口分类 |
| --- | --- | --- | --- |
| `catalog.gen.ts` | `nsh/workbench/src/ptilo/catalog.gen.ts`（589 行，共 **531 个** RPC 方法） | 已生成 `download.*`（22）、`booru_download.*`（9）、`sync.*`（9）、`source.*`（4）、`translation.translate`（1）、`storage.import_room_legacy`（1）、`tasks.*`（11）、`offline_queue.*`（3）、`system.*`（4） | **缺 `model.*`（0 个）**；**缺 `freya.*` 根/布局/权限检查 RPC（0 个）** |
| `ptiloBackend.ts` | `nsh/workbench/src/ptiloBackend.ts` | 仅封装了 **31 个** RPC-like 字符串（主要是 `auth.*`/`feed.*`/`search.*`/`ranking.*`/`settings.*`/`workspace.*`/`bookmark.*`/`keep.*`/`media.*`） | **`download.*`、`booru_download.*`、`sync.*`、`source.*`、`translation.*`、`tasks.*`、`offline_queue.*` 全部未在 `ptiloBackend.ts` 中封装** |
| `venire-ptilo-native` | `nsh/workbench/ext/venire-ptilo-native/Cargo.toml` | 通过 `dlopen`/`dlsym` 调用 `libptilo_uniffi.dylib` / `libptilo_uniffi.so` | 未直接链接 `freya_core`/`freya_download_core`/`venire_model_runtime`；依赖 `ptilo-engine` 导出全部 RPC |
| 下载 UI 组件 | `nsh/packages/venire-ui/src/components/downloads/`（22 个文件） | 已存在 `PtiloDownloadStorageAdapter.tsx`、`PtiloDownloadPathPlannerAdapter.tsx`、`PtiloDownloadMigrationWizardDialog.gen.tsx` 等 TSX 组件，复用 `nsh-m3` | 仅展示 `.freya/` 说明文本，尚未绑定真实 `download.*` / `booru_download.*` / `tasks.*` RPC |
| 同步设置 UI | `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx` | 复用 `nsh-m3` 的 `Button`/`Divider`/`Switch`，当前默认占位路径 `"/venire/ptilo-sync"` | 仅本地 `signal` 切换 `provider`（`local` / `webdav` / `s3`），未接 `sync.*` RPC |
| 其他硬编码说明 | `PtiloMeAccountHeader.tsx`、`PtiloSettingsMobileAuthCard.tsx`、`PtiloSettingsDynamicStagesPart3.tsx`、`freya_defaults.ts` | 移动端文案已正确区分「沙盒不共享 `~/.freya/`」；`freya_defaults.ts` 仅作离线/初始默认值来源 | 需确保运行时所有路径展示与读写均回源 Rust RPC，不把 `~/.freya/` 路径写死为可编辑常量 |

## 三、统一 Rust RPC 接入方案

### 1. 架构分层原则（业务与平台分离 + Flutter 兼容）

```text
NSH TSX (@venire/ui, nsh-m3 0.3.3, 仅 UI 与系统文件选择器/权限弹窗)
   │  Typed RPC Client (nsh/workbench/src/ptilo/ 或独立 domain client)
   ▼
venire-ptilo-native (dispatch_json -> libptilo_uniffi.{dylib,so})
   │  宿主启动时注入：files_dir / shared_root / has_storage_permission / models_dir
   ▼
Rust Core 层（零 FRB 硬绑，与 Flutter 共享同一套目录与索引协议）
   ├─ freya_core              (.freya 骨架、manifest、项目隔离、迁移)
   ├─ freya_download_core     (download_roots.json、迁移检查点、.nomedia、共享索引)
   ├─ venire_source_core      (RossiDownloadSink vs PtiloStandaloneSink、VirtualBook)
   ├─ venire_sync_core        (WebDavClient、ManagedRoots)
   ├─ venire_translation_core (Translator、Google/Baidu/Index/Microsoft/Local/Gguf)
   └─ venire_model_runtime    (ModelStore、IdleSlot、shared/models/manifest.json)
```

### 2. 已就绪 RPC 复用矩阵（直接接线，不重复造轮子）

- **下载存储与迁移（`freya_download_core`）**：
  - 目录根与模式：`download.default_dir`、`download.roots.get`、`download.roots.register`、`download.roots.set_active`、`download.roots.set_android_unified`、`download.roots.set_delivery_mode`、`download.roots.update_health`
  - 索引与元数据：`download.find_shared_asset`、`download.register_shared_asset`、`download.get_work_metadata`、`download.save_work_metadata`
  - 路径规划与迁移：`download.plan_path`、`download.resolve_export_route`、`download.migration.plan`、`download.migration.execute`
  - `.nomedia` 管理：`download.nomedia.list`、`download.nomedia.set`
  - 作品下载队列：`download.illust`、`download.novel`、`download.novels`、`download.local_pages`、`download.summarize_queue`、`booru_download.*`（9 个）、`tasks.*`（11 个）
- **跨来源适配（`venire_source_core`）**：
  - `source.capabilities`、`source.media.classify`、`source.media.filter`、`source.media.translate_query`
  - 注意：`RossiDownloadSink` 与 `PtiloStandaloneSink` 通过 `sink_id` 显式区分，**NSH 侧禁止传跨项目目标路径**。
- **WebDAV 同步（`venire_sync_core`）**：
  - `sync.config.save`、`sync.test`、`sync.status`、`sync.now`、`sync.export_zip`、`sync.import_zip`、`sync.github.create_repo`、`sync.widget_boards.export`、`sync.widget_boards.import`
  - 凭据留存系统 Keychain/Keystore（不写入 TSX 状态或同步 JSON）。
- **翻译（`venire_translation_core`）**：
  - `translation.translate`：复用现有 `Provider` JSON 协议；`Gguf` 的 `models_dir` **必须由 Rust 宿主从 `FreyaLayout::shared_models_dir()` 注入**，TSX 只传 `modelId` 与 `provider`。

### 3. 需在 `ptilo-engine` / `catalog.gen.ts` 补齐的最小 RPC 清单（缺口）

1. **`model.*` 命名空间（对接 `venire_model_runtime::ModelStore`）**：
   - `model.list`: 返回已校验且物理存在的 `ModelEntry[]`（含 `id`、`engine`、`sizeBytes`、`sha256`、`tags`、`installedBy`）
   - `model.path_of`: `{ id }` -> 返回可读状态与相对逻辑标识（避免前端拼接绝对路径）
   - `model.install`: `{ id, engine, fileName, sourcePathOrUrl, expectedSha256?, tags?, installedBy? }` -> 后台流式写入 `.part`、校验 SHA-256 后原子 rename 并更新 `manifest.json`
   - `model.register_existing`: `{ id, engine, fileName, expectedSha256, tags?, installedBy? }` -> 就地校验预置权重，零拷贝注册
   - `model.remove`: `{ id }` -> 删除 `<engine>/<id>/` 与 manifest 条目
   - `model.runtime.unload` / `model.runtime.status`: 配合 `IdleSlot<T>`，支持移动端切后台主动卸载 GGUF
   - **关键约束**：`models_dir` 由宿主在引擎初始化时通过 `FreyaLayout::shared_models_dir()` 注入，Desktop 与 Android 行为一致，不接受 TSX 传入任意目标目录。
2. **`freya.*` 最小只读/状态 RPC（对接 `freya_core`）**：
   - `freya.status`: 返回 `layoutVersion`、`project`、`hasStoragePermission`、`underMaintenance`、`manifestSummary`（供 NSH 设置/诊断/首次引导展示）
   - `freya.storage_capabilities`: 封装 `probe_storage_capabilities`（SQLite journal 策略等）
   - **保留兼容**：不修改 `manifest.json`、`.freya/projects/ptilo/database/ptilo_rust.db`（`PRAGMA user_version = 14`）及 Rossi `f_<xxh3_128>` 目录布局，确保与老版 Flutter 完全互通。
3. **Android 平台边界**：
   - NSH 宿主在启动时调用 `PtiloBackend::init_android_paths(files_dir, shared_root, has_storage_permission)`；
   - 文件/目录选择走 NSH 桌面/移动端系统选择器（返回绝对路径或 Android SAF `treeUri`），再提交给 `download.roots.register`，由 Rust 执行原子写入与 `.nomedia` 保护。

### 4. 分阶段独立提交建议（待 `NSH-44` 解锁后实施）

1. **阶段 A（`ptiloBackend` 薄封装）**：新建 `nsh/workbench/src/freyaBackend.ts`（或按域拆分 `downloadBackend.ts`/`syncBackend.ts`/`translationBackend.ts`），直连 `catalog.gen.ts` 已有 45+ 方法，不改 `App.tsx`。
2. **阶段 B（补齐 `model.*` 与 `freya.status`）**：在 `ptilo-engine`（独立提交）暴露 `venire_model_runtime` 与 `freya_core` 只读状态，重生成 `catalog.gen.ts`，保持 Flutter 零破坏。
3. **阶段 C（UI 接线与去占位）**：将 `downloads/` 与 `ptilo_sync_settings_pane.tsx` 的展示/动作切到真实 RPC，`ptilo_sync_settings_pane.tsx` 默认远端路径从 `sync.status` 读取而非硬编码 `"/venire/ptilo-sync"`；复用 `nsh-m3 0.3.3`，不手搓平行通用 M3 组件。

## 涉及改动文件

- `nsh/migration/handoffs/20261228-r49_nsh48-freya-download-sync-plan.md`（新建只追加交接报告）

## 需要对方处理的事项 / 共享文件变更单

- [ ] `coordinator` 审阅本方案，并在 `NSH-44` 完成后按阶段 A/B/C 拆卡派发实施。
- [ ] 在具备 `/Users/glow/.rustup` 与 `/Volumes/BOX/rossi-target` 权限的本地 runner 补跑 6 个 crate 的 `cargo test`（`freya_core`, `freya_download_core`, `venire_source_core`, `venire_sync_core`, `venire_translation_core`, `venire_model_runtime`）。
- [ ] 后续如需在 `nsh/workbench/src/App.tsx` 或 `nsh/packages/venire-ui/src/index.ts` 暴露新 RPC client / 入口，请通过 `shared-file-request` 交由 `coordinator` 合并。
