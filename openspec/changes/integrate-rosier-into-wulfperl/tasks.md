# Tasks

## 1. 来源审计、只读基线与契约准备

- [x] 1.1 锁定 `nao1215/rosier` 上游 URL、commit（`8ff696f9ab24761576d13aa001ff5197d699ebb1` / `v0.23.0`）、MIT 许可证（`deny.toml` 零 GPL）、Rust `1.100.0`（edition `2024`）及 `src/` 模块对 `gpui`/`mpv` 的耦合审计，结果已写入 `design.md`。
- [x] 1.2 挂载只读上游基线 `vendor/rossi/vendor/rosier`（`nao1215/rosier` @ `8ff696f9ab24761576d13aa001ff5197d699ebb1`，零改上游源码），产出 `vendor/rossi/docs/rosier-evaluation.md`、`vendor/rossi/rust/wulfperl/rosier_sources.json` 与 `vendor/rossi/docs/rosier-reuse-inventory.json`，完成核心依赖版本对齐评估并通过 `cargo metadata` 校验。
- [x] 1.3 对照 `vendor/rossi/rust/wulfperl`、Rossi reader、现有预加载器和 FRB bridge，绘制 source identity、page identity、错误和取消事件映射（已落盘 `vendor/rossi/docs/rosier-evaluation.md` §4，所有符号均从当前源码核实）。
- [x] 1.4 在 `openspec/ids.yaml` 注册 `rosier-media-backend` 的稳定 requirement 标题和设计路径（3 条 `contract.wulfperl.rosier_*`）；验证 `openspec validate --strict` 通过。

## 2. 声明式抽取与统一 Rust 后端 Adapter

- [ ] 2.1 在 `vendor/rossi` 的 `venire` 分支建立基于只读上游基线的声明式抽取流程（复用 `rossi-source-extract` 思路），仅抽取纯 Rust 模块并跳过 `SCREEN`/`gpui`/`mpv.rs`/`video.rs` 与桌面专属依赖；验证 `cargo test` 在无 GPUI 与无 `libmpv` 依赖下编译通过。
- [ ] 2.2 为 `book.rs`/`thumb.rs`/`media.rs` 提供极薄 `mpv` stub（视频返回 `Unsupported`，AVIF/JXL 路由回 `wulfperl` 现有 `dav1d` + `jxl` 管线），并实现框架无关的 `MediaSource`、`MediaEntry`、`MediaPage`、缩略图、归档页和阅读位置契约；验证路径、URI、固实归档/多卷 RAR/PDF/EPUB 和排序 fixture 的单元测试通过。
- [ ] 2.3 实现异步、可取消的索引、缩略图和相邻页预加载调度；验证取消后不再发送结果，并覆盖错误分类（含视频暂不支持的分类错误）。
- [ ] 2.4 实现带 source identity、解码参数和后端版本的缓存键与失效策略；验证文件移动、重命名、删除后旧缓存不会被错误复用。

## 3. Wulfperl 与 Rossi 桥接

- [ ] 3.1 在 Wulfperl 中接入统一媒体后端的命令/事件通道，保持文件操作继续调用 Rossi 文件管理器；验证目录切换、权限失败和文件操作事件的集成测试通过。
- [ ] 3.2 通过现有 FRB/宿主桥接暴露异步请求、取消、进度和分类错误；验证 UI isolate 不执行同步 I/O，bridge contract test 通过，且 Rust 契约层不依赖 Flutter 类型以兼容后续 GPUI / NSH。
- [ ] 3.3 在 Rossi Flutter 实验路径接入媒体后端，并保留现有 reader 回退开关；验证桌面和移动端 source URI 选择行为一致。

## 4. 性能与平台验收

- [ ] 4.1 建立固定目录、固实压缩包和大图 fixture，记录 Rossi 现有路径基线与 ROSIER 抽取后端冷/热缓存结果；验证 benchmark 输出包含设备、commit、样本和耗时。
- [ ] 4.2 运行 focused Rust、Flutter、Wulfperl 和 bridge tests，覆盖至少 20 万条目索引、归档翻页、取消、内存压力和损坏文件；验证失败项区分本变更与既有失败。
- [ ] 4.3 在 macOS、Android 和 iOS 目标执行真实文件权限与生命周期测试；验证未支持平台不会默认启用 ROSIER 路径，并记录 source-inferred/verified 状态。
- [ ] 4.4 只有在 benchmark、平台测试和错误回退均通过后才切换默认路由；验证现有 Rossi 文件管理器操作和 reader 回退仍可用，且只读上游基线保持零本地修改。

## Out of Scope

- 不移植 ROSIER 视频播放器、`mpv.rs` / `video.rs` 及 `libmpv` 依赖。
- 不实现 ROSIER GPUI UI、NSH 全量界面或 GPUI 壳。
- 不维护改写上游目录结构的 ROSIER fork。
- 不迁移 ROSIER 独立 library、收藏、标签和文件操作。
- 不在本变更中批量更新其他 capability 或迁移账本。
