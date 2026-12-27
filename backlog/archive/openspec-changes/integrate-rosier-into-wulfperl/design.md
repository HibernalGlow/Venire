# Design

## Context

详见 `proposal.md`。当前 Wulfperl/Skwir 已作为 Rossi 文件管理器的宿主，Rossi 也已有 Rust core、预加载和阅读器桥接，并在 `vendor/rossi/rust/wulfperl` 跑通了 mImageViewer 声明式源码抽取（`upstream_sources.json` + `rossi-source-extract` + 刻意偏离登记）以及 Fushi 评估筛选模式。

已完成对 `nao1215/rosier` @ `8ff696f9ab24761576d13aa001ff5197d699ebb1`（`v0.23.0`，2026-12-27）的源码审计：
- 许可证：主包 MIT；仓库 `deny.toml` 强校验零 GPL/LGPL/AGPL，`allow-git = []` 全 crates.io。
- 工具链：Rust `1.100.0`，`edition = "2024"`（与 `wulfperl` 一致）。
- 架构分层：上游 `tests/architecture.rs` 通过 `archunit` 在 CI 强制校验三层隔离，所有底层 `parts` 模块严禁依赖任何 `gpui` / `SCREEN` / `ENTRY` 文件。
- 模块耦合度：
  - **纯 Rust（零 `gpui`、零 `mpv`）**：`db.rs`、`db/scan.rs`（`jwalk` + `rusqlite`）、`library.rs`、`query.rs`、`by_path.rs`、`watch.rs`、`archive.rs`、`solid.rs`、`solid/sevenz.rs`、`solid/window.rs`、`rarset.rs`、`comic_info.rs`、`open_book.rs`、`thumbcache.rs`、`queue.rs`、`pngfast.rs`、`pngscale.rs`、`tiffrows.rs`、`crop.rs`、`orient.rs`、`icc.rs`、`ai_meta.rs`、`meta.rs`、`turn.rs`、`turns.rs`、`viewer/decode.rs`。
  - **零 `gpui`、仅轻度引用 `mpv`**：`book.rs`（CBZ/CBR/CB7/CBT/EPUB + `hayro` PDF）、`thumb.rs`、`media.rs`（仅在视频与 AVIF/HEIF 回退分支调用 `mpv`）。
  - **跳过不抽**：`SCREEN` 14 组 `gpui` 文件、`mpv.rs`、`video.rs` 及桌面专属依赖（`x11rb`、`ashpd`、`turbojpeg-sys`、`mimalloc`、`core-foundation`）。

设计必须遵守四层隔离、先子后主、异步桥接、文件管理器单一真源和最低长期维护成本原则。

## Goals / Non-Goals

**Goals:**

- 以「只读上游 submodule（零改上游源码）+ 声明式白名单抽取」将 ROSIER 的无 UI 纯 Rust 媒体能力接入 `wulfperl`，实现零 merge 冲突跟进上游更新。
- 构建框架无关的统一媒体后端契约，当前服务 Rossi Flutter，后续迁移 GPUI 或 NSH 时可直接复用。
- 让 Rossi 文件管理器驱动 source identity、权限和操作状态。
- 用可重复 benchmark 证明索引、缩略图、固实归档和翻页预加载收益。

**Non-Goals:**

- 不移植视频播放器、`mpv.rs` / `video.rs` 或引入 `libmpv`。
- 不迁移 ROSIER GPUI UI。
- 不维护改写上游目录或拆 workspace 的长期 fork。
- 不把 ROSIER library、收藏或文件操作接入 Rossi。
- 不在本变更实现 NSH UI 或完整移动端界面。

## Decisions

### 1. 采用只读上游 Submodule + 声明式抽取（mImageViewer 模式），而非重维护 Fork 或直接嵌入应用

`nao1215/rosier` 是单 crate 应用，但 `tests/architecture.rs` 已在 CI 保证底层 `parts` 零 `gpui` 依赖。我们将其作为**100% 只读上游基线**（不修改上游一行代码，升级永远 fast-forward），通过 `rosier_sources.json` 白名单声明式抽取纯 Rust 模块进入 `vendor/rossi/rust/wulfperl`（或同仓无 UI 子模块），并在 `docs/rosier-reuse-inventory.json` 登记锁定 commit、MIT 版权声明和刻意偏离项。

备选方案 A 是直接嵌入 ROSIER GPUI 应用，会产生第二套文件状态、平台窗口耦合和移动端不可用，不采用。备选方案 B 是在 fork 中硬拆 `rosier-core` workspace，每次同步上游都会产生目录/重构冲突，维护成本过高，不采用。

### 2. 本期不移植视频播放器与 `libmpv`，为轻度 `mpv` 耦合模块提供极薄 Stub

`book.rs`、`thumb.rs`、`media.rs` 均零 `gpui` 依赖，仅在视频与 AVIF/HEIF 回退分支调用 `mpv`。适配层提供极薄 `mpv` stub：视频类型返回分类错误 `Unsupported`（交由各端既有视频宿主处理），AVIF/JXL 解码路由回 `wulfperl` 已有的纯 Rust `dav1d` + `jxl` 管线。后端契约的媒体类型枚举预留视频扩展位，方便未来 GPUI / NSH 演进。

### 3. Rossi 文件管理器拥有 source identity 和文件操作

Wulfperl 接收 Rossi 传来的 path/URI、排序上下文和权限结果，返回媒体数据。索引数据库或缓存只能保存派生数据，不得成为重命名、移动、删除、收藏或标签的真源。

### 4. 使用异步、可取消的统一后端契约

定义 `MediaSource`、`MediaEntry`、`MediaPage`、`ThumbnailRequest`、`PrefetchRequest`、`ReaderPosition` 和分类错误模型。该契约完全不暴露 `gpui`、Flutter 或平台窗口类型；FRB/宿主桥接只传递契约数据，耗时工作在线程池或 Rust async 边界执行，不阻塞 UI isolate。

### 5. 先以评估清单与 Benchmark Gate 决定抽取范围与默认路由切换

参考 Fushi 评估流程（`fushi-reader-evaluation.md`），先筛选出相对 `wulfperl` 现有能力有明确收益的模块（优先大目录索引、固实 7z/多卷 RAR/PDF/EPUB 归档、缩略图缓存与预加载队列），并完成依赖版本对齐与 benchmark 验证；未达标时不切换生产默认路由。

## Risks / Trade-offs

- [上游内部函数签名变动] → 只读基线升级后由编译期与 focused tests 立即暴露受影响白名单项；只需更新极薄适配壳，无需解 git merge 冲突。
- [核心依赖主版本分叉] → `rosier` 使用 `zip 9.9`、`rusqlite 0.44`、`fast_image_resize 6.2`、`jxl 0.8`，当前 `wulfperl` 为 `zip 8.2`、`rusqlite 0.43`、`fast_image_resize 5`、`jxl 0.7`；接入前需评估统一升级或隔离边界，避免二进制编译双份重依赖。
- [缓存与文件操作竞争] → 使用 source identity、文件元数据和后端版本组成缓存键，并在 Rossi 文件事件后失效。
- [移动端内存与交叉编译压力] → 抽取清单严格排除 `gpui`/`libmpv`/`x11rb`/`ashpd`/`turbojpeg-sys` 等桌面及 C 依赖，限制并发解码、支持取消和分级缓存，并使用 Android/iOS 目标验证。
- [性能收益无法复现] → 保存固定目录 fixture、设备信息、冷/热缓存结果和基线，未通过 benchmark 时状态记为 unknown。

## Migration Plan

1. 已完成 `nao1215/rosier` @ `8ff696f9ab24761576d13aa001ff5197d699ebb1`（`v0.23.0`）只读来源审计，确认 MIT/零 GPL 与 `archunit` 零 GPUI 边界。
2. 挂载只读上游基线并落盘 `rosier-evaluation.md`、`rosier_sources.json` 与 `rosier-reuse-inventory.json`，验证 `cargo metadata` 与依赖版本对齐方案。
3. 在 `vendor/rossi` 的 `venire` 分支建立声明式抽取流程、极薄 `mpv` stub 与统一后端 adapter，补齐 Rust 单元测试。
4. 在 Wulfperl/宿主桥接中接入 source、异步请求和取消事件。
5. 在 Rossi Flutter 侧接入实验 reader/file-manager path，保持现有 reader 作为回退。
6. 通过桌面、Android 和 iOS 目标的 focused tests 与 benchmark 后再切换默认路径；后续 GPUI / NSH 可直接复用同一 `wulfperl` 后端契约。
7. 若失败，关闭 ROSIER 路由开关并移除 adapter 调用，保留现有 Rossi reader 和文件管理器。

## Open Questions

- 需要以 Rossi 现有阅读器的 page identity 和 URI 契约确定最终字段命名。该问题不改变本 spec 的行为边界。
- `wulfperl` 是否将 `zip`/`rusqlite`/`fast_image_resize`/`jxl` 同步升至与 `rosier v0.23.0` 一致的主版本，需在 Task 1.2 依赖映射时拍板。
