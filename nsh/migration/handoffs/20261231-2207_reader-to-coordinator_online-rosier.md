---
id: 20261231-2207_reader-to-coordinator_online-rosier
from: reader
to: coordinator
task: NSH-86
type: handoff
status: open
created: 2026-12-31 22:07
---

## 摘要

本轮为 BUGFIX 和 INTEGRATION，补充 NSH-83、85、86、93、106。核对 backlog 的 Reader 技术路线、在线图源卡和 venire.DESIGN。未改变长期规格、设计、第三方子模块或共享账本。保留 PARTIAL，Reader 功能账本 VERIFIED 0 / 105。原版 Rosier 的窗口组件和线程池并未整体移植。

- GPUI 原图从 Reader.imagePageUri 进入 Rust。Pixiv 先查共享下载，再调用 Ptilo media.fetch_image。其他 Ptilo 图站使用真实 siteKey、下载记录和 media.fetch_external_image，保留 Referer、Origin、User-Agent、Accept，凭据由 Ptilo 管理。缩略图使用独立请求标记。
- Rossi getChapter 的字符串图片网址和对象都保留 Breeze 插件上下文，原图走 resolve_picture_file 和上游 fetchImageBytes。视频、本地下载和已有 Breeze 引用分流。保留原有 JM 处理，未逐站验证。
- 缓存按会话和页区分原图、预览，合并并发取图，失败后可重试。无扩展名文件按内容识别，使用带后缀的临时硬链接，跨卷失败回退临时副本。只清理读者侧的临时别名。
- GPUI 对索引一致的本地静态页和在线静态图采用 BookHandle 视口解码。Rosier Layout 预测下一组，跳过独立媒体页。单路后台取图，跳页替换排队项，已发出的请求可完成。额外 BGRA 上限 32 MiB，过预算时在线只预取文件。AppKit 普通远端视口预取一页文件，未宣称同等预解码。动态 GIF、动画 WebP 保留原显示路径。内存压力抑制本次会话预取，重新打开恢复。
- 复用并行缩略图组件与 Rosier 缩略图适配层。大 AVIF 使用独立低优先级 BookHandle，优先借用正文 LRU 中仍存活的像素。只存弱引用，避免延长大页寿命。正文和紧邻页优先。

## 实测与验收证据

优化 dev 构建，刻晴.zip 共 40 张约 60 MP AVIF，2560 × 1600 物理像素。三个并发缩略图请求连续处理全书，同时跑 39 次前翻和 3 次回翻。下表统计前翻从 Reader 命令到 CPU RenderImage 就绪的耗时，不含上一张停留、JS、GPU 上传或上屏。各轮机器负载有变化，不作为 Rosier 对标验收。

| 每页停留 | 调整前 P95 | 正文优先后中位 | 正文优先后 P95 | 最慢 | 峰值 RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| 550 ms | 289.76 ms | 0.080 ms | 6.790 ms | 14.837 ms | 641.3 MiB |
| 280 ms | 198.585 ms | 4.713 ms | 92.974 ms | 149.436 ms | 638.9 MiB |

独立缩略图基准在优先级调整前测得首次生成中位约 204 ms，第二遍 40 张已在内存。不能据此承诺冷加载无等待。原始日志在工作台 target/rosier-sites。

- 纯 Rust reader_source 8 项通过。Reader 的 image-viewport 定向 20 项通过，默认配置 15 项通过。两组有重叠。额外运行 online_real_provider_caches_and_external_http，隔离 HOME、FREYA_HOME 和 TMPDIR，用真实动态库读 Pixiv 原图缓存、Breeze 哈希章节缓存，用回环 HTTP 服务器验证外站 Referer、请求次数、翻页前取到第二页和 BGRA 像素。未访问公网账号或生产插件。
- Bun 17 个文件 169 项通过，nsh/test 由测试入口映射到 bun:test。使用新生成的 Reader 声明做定向 TS 检查通过。full 宿主编译和缓存比对通过，未重启用户进程。

从 nsh/workbench 复测 CPU 基准。

```sh
export RUSTUP_TOOLCHAIN=nightly CARGO_INCREMENTAL=1 CARGO_TARGET_DIR="$PWD/target"
export RUSTFLAGS="-Z share-generics=y" COPYFILE_DISABLE=1
cargo build --offline --locked -j 4 --manifest-path hosts/venire-skwir-gpui-host/Cargo.toml --features with-full --bin venire-skwir-gpui-host --example reader_turn
export READER_DATASET_A="$HOME/Downloads/刻晴.zip" READER_PAGES=40
READER_THUMBS=1 READER_DWELL_MS=0 /usr/bin/time -l target/debug/examples/reader_turn
READER_STRIP=1 READER_DWELL_MS=550 /usr/bin/time -l target/debug/examples/reader_turn
READER_STRIP=1 READER_DWELL_MS=280 /usr/bin/time -l target/debug/examples/reader_turn
```

## 涉及改动文件

- core/venire_state_core 的 reader_source 及测试
- nsh/workbench/ext/venire-reader/src 的 online、archive_frames、local_viewport、preview、preview_rosier、session、pipeline、sr_images、reader_core、image_viewport、lib 和测试
- nsh/workbench/hosts/venire-skwir-gpui-host/examples/reader_turn.rs
- nsh/workbench/src 的 ptilo/readerLaunch、rossiBackend 和测试，nsh/packages/reader-kit/src/rossi 的 RossiNativeReader 和 rossi_native_session

## 剩余验收

- [ ] 隔离桌面下核对真实站点登录、过期签名、私有插件、原像素缩放裁剪、动画和混合章节、实际首帧及快翻。4-Panel 和 Motion Filmstrip 未验，未归档。
