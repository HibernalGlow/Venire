# ADR-0020：Ptilo 作为 Rossi 原生内嵌源、统一虚拟书模型与框架无关 Rust 下载传输架构

- **状态**：已采纳（Phase 1–4 框架无关 Rust 核心、Ptilo 适配、Rossi 单份落盘宿主与 CLI/APFS 零拷贝导出均已落地并通过自动化测试）
- **日期**：2026-12-06
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0010](./0010-cross-platform-direct-network-rhttp-and-fallback.md)、[ADR-0015](./0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0019](./0019-freya-storage-and-breeze-compatibility.md)

## 背景与动机

1. **统一「像打开一本书一样」的浏览与归档体验**：当 Ptilo 内嵌进 Rossi 时，用户打开一张/多张作品详情、翻阅一组搜索结果或进入快速回顾批次，本质上与在 Rossi 中「打开一本书」是同一心智模型；如果将 Ptilo 纳入 Rossi 的源体系，就能直接复用 Rossi 成熟的书架、分类、标签筛选、下载队列与离线阅读能力。
2. **不宜降级为 Breeze QuickJS 插件**：Rossi 现有的第三方插件运行在 `rquickjs` 沙箱（`qjs_download_runtime.dart`）中，面向外部 `.js` 脚本。若将 Ptilo 强行塞进 QuickJS，既会丧失直连传输能力（ECH / DoH / Referer 签名 / 动图解析），也会引入不必要的 JS 序列化开销，并割裂 Ptilo 自有的多形态详情、手势与快速回顾交互。
3. **下载通道与下载目录的所有权冲突**：网络拉取必须走 Ptilo（拥有 Pixiv/Booru 免代理直连栈，ADR-0010 / ADR-0018），但离线归档、占用统计（`measureComicDownloadStorage`）与按本清理（`download_delete_service`）严格依赖 Rossi 的目录布局（`download_storage_layout.dart`）。需要一套零重复落盘、跨前端框架无关且同时兼容独立版与内嵌版的 Rust 架构。

## 决策内容

确立 **「框架无关纯 Rust 源与传输契约 + Rossi 原生内嵌源路由 + 单份物理落盘（Transport 归 Ptilo，Sink/目录归 Rossi）」** 架构。

### 1. 框架无关的纯 Rust 核心契约层

所有源协议、虚拟书映射规则、下载传输抽象、原子落盘与零拷贝导出逻辑均下沉至**纯 Rust、零 UI 框架依赖**的共享契约层（不依赖 Flutter/Dart、Compose/Kotlin 或特定 App 壳），供三端同源复用：

- **Flutter 侧（Venire / Rossi / Ptilo）**：经 FRB 2.12.0（ADR-0018）异步调用，Dart 层 `venire_contracts` 仅保留薄路由意图与 UI 会话回调（如 `OpenMediaRequest` / `ReaderSessionDelegate`），严禁在 Dart 重复实现下载编排、路径哈希或虚拟书拆装。
- **Kotlin/CMP 侧（原版 Ptilo）**：经 Gobley + UniFFI（ADR-0018）复用同一套 `DownloadTransport` 与 `DownloadStorageSink`，零逻辑分叉。
- **CLI / MCP 侧（ADR-0017）**：`cli/` 进程内直连同一 Rust Trait，支持无头下载、分类归档与导出。

建议在 Rust Workspace 中划分清晰边界（单文件保持 `<= 1000` 行）：

```text
core/
├── venire_source_core/          # 纯 Rust、框架无关契约 Crate（无 Flutter/CMP/QuickJS 依赖）
│   ├── source_driver.rs         # NativeSourceDriver Trait（列表/搜索/详情/章节/页解析）
│   ├── virtual_book.rs          # Book/Chapter/Page 与临时虚拟书（Ephemeral Session）模型
│   ├── download_transport.rs    # DownloadTransport Trait（直连拉取、取消令牌、进度事件）
│   ├── storage_sink.rs          # DownloadStorageSink Trait（路径分配、.part 原子提交、清理）
│   └── export_projector.rs      # 可选零拷贝导出（macOS APFS clonefile / 同卷硬链接）
├── rossi_rust/                  # 宿主实现：NativeSourceRegistry + RossiDownloadSink
└── ptilo_rust/                  # 源实现：PtiloNativeSourceDriver + PtiloDownloadTransport
```

### 2. 双层接入：逻辑层为 Rossi 原生内嵌源，交互层保留 Ptilo 工作台

在 Rossi 的源调度层引入 `NativeSourceDriver` 与 Breeze `rquickjs` 并列，将 Ptilo 注册为内置一等源（`source_id = "ptilo"`）：

- **逻辑与数据层（Native Source）**：对 Rossi 的书架、分类、搜索聚合、下载队列与阅读器而言，`ptilo` 与普通 Breeze 插件共享同一实体模型（`source_id`、`comic_id`、章节、封面、标签、下载状态）；但调度层遇到 `NativeSource` 时直接走 Rust 进程内调用，**完全绕过 QuickJS 沙箱与 Dart 堆拷贝**。
- **交互层（保留双态入口）**：用户仍可在 Ptilo 原生工作台/泳道面板中使用瀑布流、18 态详情、四向手势与快速回顾；一旦点击正式阅读、归入分类或触发下载，即无缝进入 Rossi 书架与阅读器体系。
- **四层隔离不破**：`flutter/modules/module_rossi` 与 `flutter/modules/module_ptilo` 依然严禁横向 `import`；Rust 侧由 `venire_source_core` 承载共享 Trait，App 装配层（`apps/unified` 或 Rust Host Builder）完成 `PtiloNativeSourceDriver` 向 `Rossi` 的注册。

### 3. 「像打开一本书一样」的统一虚拟书映射

在 `venire_source_core::virtual_book` 中定义统一实体映射，严格继承 **ADR-0015** 的历史与书架隔离规则（区分「临时翻阅」与「正式物化入库」）：

| Ptilo 业务形态 | 映射到 Rossi 实体 | 规范 `comic_id` | 默认持久化与入库策略 |
| --- | --- | --- | --- |
| 单图 / 多图作品 | 单章书（1 章 N 页） | `illust:<work_id>` | `ephemeral = true`（`persist_in_host_history = false`）；点击加入书架、归入分类或下载时自动物化为正式书目 |
| 漫画系列 / 画师合集 | 多章书（每作品 1 章） | `series:<id>` / `artist:<id>` | 支持直接加入 Rossi 书架、挂接分类与增量追更 |
| 搜索结果 / 标签池 / 快速回顾批次 | 动态虚拟书（每条结果 1 章） | `session:search:<hash>` / `session:pool:<id>` / `session:review:<id>` | 纯临时会话，不写入 Rossi 常规漫画历史；阅读中对当前章执行收藏/分类/下载时，**单独物化该章对应的 `illust:<work_id>`**，不把整批搜索结果塞进书架 |

### 4. 下载与目录架构：Transport 归 Ptilo，Sink 与目录归 Rossi

确立 **「单份物理落盘、职责严格切分、进程内流式直写」** 原则：

```text
Rossi DownloadQueueManager（调度 / 并发 / 分类 / 暂停重试）
        │  1. 按 download_storage_layout 分配目标路径与 .part 临时路径
        ▼
RossiDownloadSink (impl DownloadStorageSink)
        │  2. Rust 进程内调用，传入 DownloadRequest + Sink + CancelToken
        ▼
PtiloDownloadTransport (impl DownloadTransport，位于 ptilo-network)
        │  3. 走 ADR-0010 直连（DoH / ECH / Referer / 动图解析）流式写入 .part
        │  4. 校验完整性后由 Sink 原子 rename 至最终文件，持续推送节流进度事件
        ▼
  ├── Rossi：写入 database.downloads（离线直读 / 体积统计 / 分类筛选 / 按本清理原生生效）
  └── Ptilo：通过事件回写 ptilo-storage 的外部归档引用（Keep/已下载状态同步，不存第二份原图）
```

#### 目录归属与兼容性细则

1. **Rossi 侧下载（内嵌归档主路径）**：
   - 物理文件唯一落盘在 Rossi 规范目录 `downloadPath/hash("ptilo")/hash(comic_id)/`（与 `download_storage_layout.dart` 完全一致）。
   - 严禁修改或绕开 `downloadStorageRoots` 的单源清理边界；Rossi 的占用统计与按本删除零魔改即可生效。
   - 图片字节流在 Rust 层直接从网络 socket 写入文件句柄，不经由 Flutter/Dart 内存缓冲。
2. **Ptilo 独立运行（对齐 ADR-0019）**：
   - `PtiloDownloadTransport` 不感知宿主是谁，只依赖 `DownloadStorageSink`。
   - 独立版（`ptilo_standalone` / CMP / CLI）注入 `PtiloStandaloneSink`，落盘至 `Freya/data/ptilo/downloads/` 或用户自定义目录；内嵌版（Rossi/Venire）注入 `RossiDownloadSink`。两套入口共享 100% 同一下载内核。
3. **可选人类可读模板目录（零额外磁盘占用）**：
   - 若用户在桌面端启用了 Ptilo 的「可逆模板命名目录」（如 `画师名/作品ID_标题` 以便 Finder 直接浏览），由 `venire_source_core::export_projector` 从 Rossi 规范文件生成投影：
     - **macOS（APFS）**：优先使用 `clonefile`（写时复制，0 额外占用且删任一侧互不影响）；
     - **Linux / Windows（同卷）**：使用硬链接（跨卷时显式回退复制并提示）。
   - **删除权限隔离**：Rossi 按本清理只删除自己 `downloadPath` 下的规范副本，绝不越权删除用户导出目录中的文件。
4. **在线阅读缓存复用**：
   - 浏览未下载作品时，仍复用 `OpenMediaRequest.imageFileResolver`（ADR-0015），底层逐步切至 Rust `ptilo-network` 缓存；若目标文件已在本地下载缓存命中，`DownloadTransport` 直接复用本地文件提交给 `Sink`，避免重复拉取网络。

## 关键约束与反模式

- **禁止双份落盘**：内嵌模式下禁止 Rossi 与 Ptilo 各自把同一作品原图下载一遍到不同目录。
- **禁止跨 UI 模块耦合**：禁止 `module_rossi` 直接引用 `module_ptilo` 或在 Dart 层拼装 Ptilo 私有网络头/Referer。
- **禁止同步阻塞 FFI**：所有下载、目录扫描与 `clonefile`/硬链接投影必须走异步 Rust 运行时（Tokio / FRB 异步 / UniFFI suspend），严禁阻塞 Flutter UI isolate 或 CMP 主线程（对齐 ADR-0018）。
- **禁止突破单写入权**：`ptilo-storage` 与 Rossi `database.downloads` 各管各库（对齐 ADR-0002 / ADR-0018 / ADR-0019），通过轻量事件/引用字段对齐状态，不跨引擎直接写对方 SQLite 文件。

## 分阶段实施与验收路线

| 阶段 | 核心交付 | 依赖与验收门禁 |
| --- | --- | --- |
| **Phase 1：Rust 契约与模型落地** | 建立 `core/venire_source_core`（`NativeSourceDriver`、`VirtualBookDescriptor`、`DownloadTransport`、`DownloadStorageSink`）与纯 Rust 单元测试 | `cargo test` 全绿；零 Flutter/Dart/Kotlin 依赖；覆盖虚拟书物化规则与 `.part` 原子提交测试 |
| **Phase 2：Ptilo 传输驱动接入** | 在 `core/ptilo_rust`（对接 ADR-0018 M2 `ptilo-network`）实现 `PtiloDownloadTransport` 与 `PtiloNativeSourceDriver` | 实测直连拉取、可取消下载、断点续传与进度节流事件；独立版 `PtiloStandaloneSink` 回归通过 |
| **Phase 3：Rossi 原生源与下载打通** | 在 `core/rossi_rust` 注册 `source_id = "ptilo"` 与 `RossiDownloadSink`；接通 Rossi 书架分类、离线阅读、`measureComicDownloadStorage` 与按本清理 | 单份落盘验证（无重复文件）、离线可读、删除后占用归零、临时搜索/回顾会话不污染 Rossi 历史表 |
| **Phase 4：零拷贝模板导出与 CLI 贯通** | 落地 `export_projector`（macOS APFS `clonefile` / 硬链接）并在 `cli/`（ADR-0017）暴露无头下载与归档命令 | macOS 实机验证 0 额外磁盘占用及双侧独立删除安全；`cli/` 与 App 行为一致 |
