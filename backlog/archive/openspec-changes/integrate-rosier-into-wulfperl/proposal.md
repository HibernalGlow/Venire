# Proposal

## 分类

INTEGRATION / ARCHITECTURE

## Why

Rossi/Wulfperl 已承担文件管理和阅读入口，ROSIER（`nao1215/rosier`）在超大目录索引（20 万条目）、固实压缩归档随机读、缩略图缓存与翻页预加载上的纯 Rust 实现有机会显著改善大目录和漫画归档的加载速度。直接嵌入 ROSIER 的 GPUI 桌面 UI 会引入第二套文件管理状态，而维护重度改造的 fork 又会带来持续同步冲突；因此采用「只读上游 submodule（零改上游源码）+ 声明式抽取（`rosier_sources.json`）+ `wulfperl` 统一无 UI 适配层」的最低维护量路线，让 Rossi 文件管理器继续作为文件操作真源，同时为当前 Flutter 与后续 GPUI / NSH 壳提供统一媒体后端。

## What Changes

- 锁定 `nao1215/rosier` @ `8ff696f9ab24761576d13aa001ff5197d699ebb1`（`v0.23.0`，MIT，Rust `1.100.0` / edition `2024`）作为**只读上游基线**（不修改上游源码、不维护分叉重构分支，同步上游保持 fast-forward 零冲突）。
- 沿用 `wulfperl` 成熟的 mImageViewer 声明式抽取模式（`rosier_sources.json` + 刻意偏离清单）与 Fushi 缺口评估思路，仅抽取无 GPUI 依赖的纯 Rust 媒体核心模块（大目录索引/扫描、固实 7z/多卷 RAR/CBZ/EPUB/PDF 归档读取、缩略图缓存与预加载队列）。
- 在 `vendor/rossi/rust/wulfperl` 边界建立框架无关的统一媒体后端适配层，提供目录索引、媒体识别、缩略图、归档页枚举、相邻页预加载和阅读位置契约；对 `book.rs`/`thumb.rs`/`media.rs` 中轻度引用的 `mpv` 分支提供极薄 stub（视频返回 `Unsupported`，AVIF/JXL 路由回 `wulfperl` 现有 `dav1d` + `jxl` 管线）。
- 复用 Rossi 文件管理器提供的目录、文件句柄、权限和排序上下文，不引入 ROSIER 独立 library、收藏或文件操作真源。
- 通过稳定的 Rust 契约和现有 FRB/宿主桥接向 Rossi Flutter 暴露异步媒体请求，并保持该后端框架无关，方便后续迁移到 GPUI 或 NSH 时直接复用。
- 为桌面与移动端保留相同的后端行为，不引入 `gpui`、`libmpv` 及桌面专属依赖（`x11rb`/`ashpd`/`turbojpeg-sys` 等），平台权限、生命周期、视频宿主和触摸交互继续由 Rossi 宿主适配。
- 增加性能、错误、取消、缓存一致性和文件管理器协作测试。

## Capabilities

### New Capabilities

- `rosier-media-backend`：定义 Rossi/Wulfperl 使用 ROSIER 媒体索引与预加载后端时的输入、输出、取消、错误和缓存行为。

### Modified Capabilities

- 无。现有文件管理器和阅读器能力的主规格不在本变更中复制或重写。

## Impact

- 目标代码：`vendor/rossi/rust/wulfperl`（含 `rosier_sources.json` 与适配模块）、Rossi Rust core、`tools/skwir`/Wulfperl 宿主桥接、`flutter/modules/module_rossi` 与 Rossi 测试。
- 上游基线：`nao1215/rosier`（MIT，全依赖树经 `deny.toml` 校验无 GPL），仅作为只读源码抽取来源，不将根 `rosier` 二进制包直接作为 Cargo 依赖引入。
- 依赖对齐：抽取的纯 Rust 模块涉及 `jwalk`、`rars`、`sevenz-rust2`、`lzma-rust2`、`hayro` 等纯 Rust crate，且需对齐 `zip`、`rusqlite`、`fast_image_resize`、`jxl` 与 `wulfperl` 现有版本，避免重复编译多份主版本。
- 需要维护文件路径、URI/SAF 权限、归档成员、缓存键和阅读位置的跨端契约。
- 本变更不修改 ROSIER 原始源码，不移植视频播放器与 `libmpv`，不创建移动端独立 UI，不改变 Rossi 文件操作语义。

## Out of Scope

- 不移植 ROSIER 的视频播放器、`mpv.rs` / `video.rs` 及 `libmpv` 依赖（视频播放继续由各端宿主接管）。
- 不迁移 ROSIER 的 GPUI 视图（`SCREEN` 14 组 UI 文件）、窗口布局、快捷键或桌面菜单。
- 不维护改写上游目录结构的 ROSIER fork，也不引入桌面专属依赖到 Android/iOS 构建图。
- 不让 ROSIER 建立第二套目录、收藏、标签、重命名、移动或删除系统。
- 不在本变更中完成 NSH 全量视觉重写或 GPUI 前端重写。
- 不批量生成其他 capability 的规格或迁移账本。
