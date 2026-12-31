# Rossi 作为 Ptilo 唯一总聚合漫画站点 + Breeze 内核裁剪 + 操作绑定与九宫格移植

- **状态**: 已采纳（2026-12-30）
- **适用范围**: Venire NSH 版 Ptilo 与 `vendor/rossi/rust/{breeze-core, rquickjs_playground}`
- **关联任务**: `NSH-91`（总控）、`NSH-92`..`NSH-97`
- **关联 ADR**: [ADR-0015](../../docs/adr/0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md)、[ADR-0019](../../docs/adr/0019-freya-storage-and-breeze-compatibility.md)、[ADR-0023](../../docs/adr/0023-freya-dotdir-project-isolated-storage.md)、[ADR-0028](../../docs/adr/0028-crux-framework-agnostic-rust-state-core.md)

## 1. 已拍板的 5 项用户决策

1. **发现页模式**。发现默认显示插件首页，首页每次点击栏目、站内搜索或插件功能都直接新开页面，同源同名也保留独立副本。漫画详情和子列表沿用相同规则。按 NSH-115，首页和 Reader 固定在标签栏起点，后续页面按打开顺序显示封面与标题。标签栏嵌入内容层，支持四向摆放，自动模式下竖屏位于标题和操作行下方。仅手动弹出后进入浮动气泡，仍可停靠。顶部功能区在实际页面预览草稿，控制气泡摆位、按钮和嵌入搜索，默认只显示搜索按钮。图片详情可通过连接按钮组弹出。Reader 默认右键返回浏览，保留书、章节和页码，浏览和关闭详情不替换阅读内容，仅主动阅读和切章更新。窗口宽度与侧栏状态仅影响排版，保活页面仍保留当前栏目、列表和滚动位置。阅读期间 Reader 视口跟随窗口调整，底层工作区等到退出阅读后再切换宽窄布局。入口和搜索复用现有按钮的按压、焦点、减少动效策略。云收藏仍可从书架按源进入。追更及插件管理保留独立入口。
2. **唯一聚合入口**：Ptilo 工作区切换器中**只保留一个 `Rossi`（`id = "rossi"`）总聚合特殊站点**，不再把单个 Breeze 插件额外钉选成独立工作区（`breeze.<pluginId>` 仅作为内部源 ID 与插件身份）。
3. **云同步保留 / Server 模式移除**：保留与上游 Breeze 互通的 **WebDAV / S3 云同步**（`breeze-core` 开启 `breeze-sync` feature）；**不保留 `breeze-server` 远程服务端连接模式**。
4. **剔除旧 ObjectBox**：不再导入古早 ObjectBox 数据，默认剔除 C 编译的 `breeze-lmdb`（`lmdb_vl32`）与 `sevenz-rust`（通过 `legacy-objectbox` feature 门控，NSH 默认关闭）。
5. **操作绑定自定义 + 九宫格为退役硬门槛**：复用纯 Rust `wulfperl::operation_binding` + `operation_binding_core`，完整移植九宫格点击区、键盘/鼠标/滚轮/轮盘绑定运行时与可视化设置编辑器（含冲突阻止、预设切换、JSON 导入导出）。OCR 翻译、ONNX 超分/上色、libmpv 视频页记入 `NSH-97` 后置跟踪，不阻塞本轮核心落地。

## 2. 「合壳不分库」与侧栏拓扑

- **数据隔离（ADR-0015 / ADR-0019）**：漫画业务表（`UnifiedComicFavorite`、`UnifiedComicHistory`、`UnifiedComicDownload`、`ComicFolder`、`ComicLink`、`ComicFollow`、`ComicReadPreference`、`ComicReadChapter`、`ComicChapterReadMark`、`PluginInfo`、`PluginScript`、`SearchBookmark`、`SearchSubscription`、`DownloadTask`、`PluginConfig`）继续落在 `~/.freya/projects/rossi/database/breeze_db.sqlite3`（兼容 `schema_v3.sql` v5），由 `breeze-core::db` 读写，不强行并入 `ptilo.db`。
- **共用原库（2026-12-31）**。使用 `FREYA_HOME` 指定的根或默认 `~/.freya`。工作台直接打开上述 Rossi 主库，旧的 `breeze.sqlite` 不参与自动选择，也不复制、覆盖或删除。插件脚本和配置沿用原表，书架增删同步维护 `ComicLink` 和设备版本向量，续读以 `UnifiedComicHistory` 为准。
- **配置与同步**。从 `UserSetting.globalSettingData` 读取发现、书架、搜索、网络、阅读和操作设置，单本覆盖来自 `ComicReadPreference.overridesJson`。保存绑定只更新绑定列表和对应时间戳。通过上游 `rust/src/freya_sync.rs` 复用 `config/sync` 的设备身份、跨进程锁和设置元数据。仅在首次没有共享身份时读取 `config/prefs.json` 里的旧设备 ID。
- **离线阅读**。复用 `cache` 与 `downloads` 的哈希布局及 Freya 共享 Pixiv 原图。按 `UnifiedComicDownload.chapters` 核实文件，缺页时保留原始记录。新下载完成后发布到同一目录和同一张表，传输队列仅在任务进行中保留状态。
- **桌面端 `VenireSidebar`（3 组 7–8 项）**：
  - 漫画浏览：`rossi:discover`（发现，默认首页）、`rossi:search`（搜索）、`rossi:updates`（追更）
  - 书架资产：`rossi:bookshelf`（书架：收藏文件夹/历史/离线/云收藏）、`wulfperl`（仅桌面且 `skwirEnabled` 时显示）
  - 插件与工具：`rossi:plugins`（插件）、`downloads`（下载）、`settings`（设置）
- **移动端 `VenireEnergyFloatingDock`（5 格）**：`发现`、`书架`、`搜索`、`追更`、`插件`。

## 3. `breeze-core` Cargo Feature 裁剪矩阵（零破坏上游）

`breeze-core` 的 `default` feature 保持全开，确保旧 `windcore`、`breeze-server` 与 `upstream/main` 完全兼容。为规避 NSH 生成工作区不继承子模块 `[patch.crates-io]` 以及与 NSH 内置 `quickjs-jit-sys` 的 C 符号冲突，沿用仓库既有 `venire-wulfperl-ffi` + `venire-wulfperl-native` 双 crate 隔离模式：

- **`nsh/workbench/ext/venire-breeze-ffi/`**（`cdylib` + `rlib`，独立 `[workspace]` + `rquickjs-sys` git patch）：使用 `default-features = false, features = ["qjs-runtime", "decode", "db-core", "breeze-sync"]` 裁剪依赖 `breeze-core`，导出 C-ABI `venire_breeze_dispatch_json` / `venire_breeze_free_string`。
- **`nsh/workbench/ext/venire-breeze-native/`**（仅依赖 `libc` + `nsh-core = "=0.11.1"`）：以 `dlopen(..., RTLD_LOCAL | RTLD_NOW)` 动态加载 `libvenire_breeze_ffi`，隔离 `quickjs-ng` 与 `quickjs-jit-sys` 符号，并向 TSX 暴露 `BreezeFacade`、向 `venire-reader` 暴露纯 Rust `resolve_picture_sync`。

| Feature | 内容 | NSH 默认 | 依赖裁剪效果 |
| --- | --- | --- | --- |
| `qjs-runtime` | `qjs/`、`rquickjs_playground`、`opencc`、`.br` 解压 | 开 | 必留插件运行时；`rquickjs_playground` 将 `axum` 迁入 `[dev-dependencies]` |
| `decode` | `decode/`（JM 反混淆） | 开 | 内联 ~45 行 APNG/WebP 动图头嗅探，彻底解除对 `wulfperl` 硬依赖 |
| `db-core` | `db/{sql,schema,row,plugin_config,repos/*}`、`paths` | 开 | 复用 `rusqlite 0.43.0 (bundled)`，无 C/LMDB 依赖 |
| `breeze-sync` | `webdav/`、`sync/`（WebDAV + S3） | 开 | 保持与上游 Breeze App 互通，不含 `breeze-server` |
| `builtin-plugins` | `builtin_plugins.rs` + `build.rs` CDN 下载 | 关 | 避免离线/CI 构建卡死；改为运行时安装 |
| `legacy-objectbox` | `db/{obx_reader,obx_archive}`、`repos::objectbox` | 关 | 剔除 `breeze-lmdb` (C) 与 `sevenz-rust` |
| `archive-pack` | `comic_archive.rs`、`compressed/` 打包/解包 | 关 | 剔除 `rars`、`sevenz-rust`、`tar`、`tokio-tar`、`zip` |
| `host-fronting` | 透传 `rquickjs_playground/host-fronting` | 关 | 按需开启 |

## 4. 三层边界：操作绑定与九宫格

- **Rust Core**：复用 `vendor/rossi/rust/wulfperl/src/operation_binding/` 与 `operation_binding_core`（零新增重复实现）。
- **Thin NSHM**：在 `nsh/workbench/ext/venire-reader/src/bindings.rs` 注册 `OperationBinding` 模块（目录、预设、九宫格归一化、解析、冲突检测、绑定包迁移、轮盘几何）。
- **TSX UI**：`rossi_operation_binding.ts` + `RossiRadialMenuOverlay.tsx` 接入 `RossiNativeReader.tsx`；`RossiNineGridEditor.tsx` 与 `RossiOperationBindingEditor.tsx` 挂入 `PtiloSettingsPage`「阅读器与操作」分组。

## 5. 退役门禁与后置跟踪

`NSH-97` 在所有核心任务（`NSH-93`..`NSH-96`）实机验证达标前保持 `To Do`。OCR 翻译、ONNX 超分/上色、libmpv 视频页在此记录为后置渐进项。
