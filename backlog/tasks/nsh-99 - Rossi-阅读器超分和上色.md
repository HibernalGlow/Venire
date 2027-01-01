---
id: NSH-99
title: 'Rossi 阅读器超分和上色'
status: In Progress
assignee: []
created_date: '2026-12-31T07:20:00Z'
labels: [nsh, rossi, reader]
milestone: m-2
dependencies: [NSH-93]
priority: medium
ordinal: 99000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将既有超分与上色入口连接到实际处理管线，沿用 Rossi 的全局和单书偏好。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 验证强制超分、切页取消、重开复用及回退原图，记录显存与首屏开销。
- [ ] #2 补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
<!-- AC:END -->

## 超分接入范围

当前页原图先显示，按阅读顺序预取相邻页。只有完整增强图可显示时才切换，原图对比保持位置并保留增强结果。翻页、切模型和关闭后旧结果不得覆盖当前页。模型缺失、超预算和推理失败时保留原图。上色另行验收。

## 2026-12-31 超分管线与离屏验证

- `vendor/rossi/rust/reader_engine` 的 `BookHandle::enhancement_input` 复用原图和 Rosier 预读字节。独立读取不改变视口 epoch。`super_resolution::enhance` 同 windcore 共享 `mimage_onnx/inference.rs` 及 `tiles.rs`，使用 Rossi 已安装的 ONNX 模型。可单独降噪，也可先 RealPLKSR 降噪再超分。
- `venire-reader` 的 `pipeline.rs` 优先处理当前可见页，随后按 Rossi 的前后窗口和排序预处理。最多缓存 6 页，解码后像素预算为 192 MiB，低内存时为 64 MiB。图片宿主在后台预编码 PNG。原图对比只切换显示，换书、换模型和过期页通过会话及取消标记隔离。
- 自动超分按实际绘制像素使用 Rossi 1.1 倍增益门槛。临时强制跳过增益检查，仍遵守 NSH 的 48 MP 输出上限。模型缺失时保留原图。全局开关、单书开关、基础模型和预取距离读取 Rossi 偏好，单书和模型变更写回。临时强制和原图对比只在当前会话生效。
- 测试使用独立 FREYA_HOME 和模型副本。Reader 默认测试 38 项通过、6 项按条件跳过。其中 3 项实模测试另跑全部通过，覆盖 Real-CUGAN、RealPLKSR 串联、预取命中、旧任务取消和图片加载确认。开启 image-viewport 后，最终复跑 4 项通过，未重复耗时的降噪用例。独立状态测试 1 项通过，NSH 的 Nsh99ReaderProjection、Nsh61ReaderLayout 和 Nsh70AReaderOriginalContract 共 13 项通过。定向类型检查使用 Reader 原生注册表生成的声明。两个 GPUI 宿主以 with-reader 解析到 image-viewport 与 super-resolution。
- macOS 离屏 GPU 在 demo.cbz 上逐像素检查原图对比、缩放复用和翻页返回。128×192 原图对应 512×768 增强图，增强纹理计数 1,572,864 字节，关闭超分后为 0。一次 debug 采样从打开到原图约 179 ms，到增强图约 3.96 s。多项后台构建同时运行，包含设备与模型初始化开销，不作为发布性能基准。纹理计数不含驱动、推理会话和临时上传缓冲。
- 尚未做线上源、完整 GPUI 宿主和明暗主题实机截图对照。上色及独立平台引擎未纳入本次验收，保留 In Progress。

## 2026-12-31 macOS 原生 Core ML 修正

- 前一节的 4× 实测对应 ONNX。macOS 读取 Rossi 的 `realsr_apple_engine`、`realsr_coreml_family` 和 `realsr_coreml_variant`。NSH 在未选引擎时优先原生 waifu2x 2×，显式 `mimage_onnx` 仍有效。切换写回对应分支并保留另一引擎的模型偏好。模型缺失时保留原图，不自动下载或切换引擎。
- `venire-reader/build.rs` 在 macOS 静态链接 Rossi 的 Swift ModelManager、CompiledModelCache 与 MultiArrayModel。工作台 Cargo 的 macOS 部署目标默认设为 12.0，与 Rossi 插件的 Swift 并发运行库要求一致。通过 `src/coreml.rs` 和 `src/coreml.swift` 在后台传递 RGBA，复用原模型目录与编译缓存。可选 RealPLKSR 降噪仍走 Rossi ONNX。
- `vendor/rossi/packages/coreml_upscale/macos/Classes/MultiArrayModel.swift` 新增 `process(_:cancelled:)`。外层适配无法停止内部独立分块任务，因此在准备和预测分块时检查取消标记，排空已有缓冲后返回，原 Flutter 入口保持不变。切页、换模型与关闭沿用 Reader 管线的取消标记，离开管线或收到内存压力时释放驻留模型。
- 2× 的 waifu2x 和 Real-CUGAN 使用独立模型标识。Real-ESRGAN x4plus 保留 4× 和输出裁边。48 MP 限制包含分块补边后的画布。
- 无界面验证使用独立 `FREYA_HOME`、模型副本和空编译缓存。Swift 命令行按分块计数中途取消，接着跑完两个 2× 模型，检查上下颜色。1024×1536 合成图的一次取消与两次完整推理合计 3.83 s，进程峰值 RSS 185,237,504 字节。该数字不含 UI 宿主和独立显存统计。
- 默认配置下，`reader_enhancement` 状态测试 2 项、Reader 定向回归 8 项、`coreml` 筛选 6 项均通过（分组有重叠）。单独复跑 ONNX 图片确认也通过。Reader 二进制直接链接系统 CoreML 和 Swift Concurrency，使用本次注册表声明的 Reader TSX 定向类型检查通过。
- 预取复现方式为在 `nsh/workbench` 使用独立模型目录，执行 `cargo test --offline --locked --manifest-path ext/venire-reader/Cargo.toml --lib --target-dir target/reader-sr coreml_prefetch_switch_and_cancel -- --ignored --nocapture --test-threads=1`。5 次独立进程全部通过。128×192 样页输出 256×384，已有磁盘编译缓存时，从提交到拿到首张 waifu2x 像素中位约 149 ms，预取命中约 2.9 ms（2.4–3.3 ms，含 2 ms 轮询间隔）。只计 Reader 队列，未测屏幕呈现帧耗时。
- `--no-default-features --features image-viewport` 复跑 12 项全部通过。仅使用纯 Rust 测试进程及独立 Swift 命令行，没有启动图形宿主。未验证实机切换观感、在线源、截图、显存或本机未安装的 Real-ESRGAN 4× 原生权重，保持 In Progress。

## 2027-01-01 GPUI 阅读内存

- 桌面原图相邻跨页共用最多 48 MiB 预读预算，适应窗口保留 32 MiB。解码前按剩余空间判断，切页先释放过期图块。本地缩放缓存上限 12 MiB。原图和临时在线页在交接时释放引擎引用，保留当前页清晰度与原图对比。
- macOS 的 `venire-reader/src/coreml.swift` 通过 Rossi 的 `packages/coreml_upscale/macos/Classes/MultiArrayModel.swift` 新入口 `processRGBA` 借用 Rust 缓冲。内部按块镜像取样并直接写出可见像素，原 CGImage 入口复用同一实现。GPUI 投影分块编码 PNG，过期可中断，缓存仅持有临时文件与尺寸，仍按解码体积限制预处理。内存压力和关闭时释放文件。
- 使用独立 FREYA_HOME 和 waifu2x 2×，前后版本分开命名构建，核对 Swift 静态库符号。macOS 下以 `/usr/bin/time -l` 读取各独立测试进程的 peak memory footprint。三页 2560×3581 合成图依次保留原图图块、输出 5120×7162 PNG，第二页触发内存压力，第三页后关闭。两轮旧版峰值 1048.8、1228.0 MiB，新版 358.3、358.0 MiB。独立 Swift 单页测试约 641 MiB 降至 186 MiB。2560×3581、171×183、1×17 三组输入的新旧 RGB 逐字节一致，另测了 CGImage 兼容入口及 Rust 的 alpha 回填。
- 复测时在 nsh/workbench 下用 `cargo test --manifest-path ext/venire-reader/Cargo.toml --offline --lib --no-default-features --features image-viewport --no-run` 编译，再在后台执行 `/usr/bin/time -l "$test_binary" --ignored coreml_large_page_turn_memory --nocapture --test-threads=1`。本轮仓库依赖与原锁文件有漂移，使用指向同一源码的独立清单与临时锁离线测试。Reader 无界面回归 66 项、实模 5 项及上述大图基准通过，Rossi TS 测试 148 项通过。未启动图形宿主，未计入 NSH 图片解码、GPU 图集和其他模块，未复测整机占用、帧耗时或截图。维持 In Progress。

2027-01-01 普通阅读与增强图共用的显示路径更新。前文的 12 MiB 已改为本地邻页编码槽，GPUI 接管图块后引擎不再保留第二份缩放或原图像素。单页大 AVIF 的原生平面及按内存水位提前转色详见 NSH-83。增强图按实际缩放倍率与捏合倍率申请解码尺寸，再逆向补偿位置和大小。GPUI 单边上限 8192 像素，原图对照与载入确认继续生效。未启动图形宿主。
