---
id: 20261231-2134_reader-to-coordinator_nsh106-avif-prefetch
from: reader
to: coordinator
task: NSH-106
type: handoff
status: open
created: 2026-12-31 21:34
---

## 摘要

BUGFIX。GPUI 本地 ZIP / CBZ 的 AVIF 过去走临时文件和通用 Image，先转整张 RGBA 再缩小。原版 Rosier viewer 的 prefetch_spread 位于界面层，Rossi BookHandle 的 read_ahead 只预读编码字节。旧 R227 和独立离屏验证均未覆盖此入口的翻页耗时。

现在按 Wulfperl 和 BookHandle 的索引逐页核对，匹配时用原生组件请求 BookHandle 视口帧。后台线程按 Rosier Layout 推算下一组，优先可见页，额外预解码的 BGRA 缓冲限制在 32 MiB。索引有歧义或非 AVIF 仍走原路径。保留 GPUI 既有 contain 及缩放行为，未改 AppKit、vendor、长期规格和 venire.DESIGN。原像素 1:1 和全功能同等性仍待验收。

## 实测与验收证据

刻晴.zip 共 40 张 9504 × 6336 或纵向同规格 AVIF。物理视口 2560 × 1600。旧路复现通用 decode_still 处理步骤，新路调用 Reader、local_viewport、request_frame 和 RenderImage。计时从翻页到 CPU 数据就绪，首张单列且不含建索引。停留时间从上一帧数据就绪后算起。P95 用最近秩法。两轮连续翻页受并行负载影响，保留各轮结果。

| 路径 | 前翻次数 | 首张 ms | 前翻中位 ms | 前翻 P95 ms | 峰值 RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 旧路模拟 A | 10 | 2291 | 2237 | 3176 | 849.9 |
| 新路连续 A | 10 | 157 | 185 | 209 | 391.1 |
| 旧路模拟 B | 10 | 1670 | 1738 | 2461 | 757.8 |
| 新路连续 B | 10 | 238 | 199 | 251 | 389.6 |
| 新路停留 280 ms | 39 | 211 | 0.079 | 206 | 390.7 |
| 新路停留 550 ms | 39 | 264 | 0.076 | 5.222 | 390.7 |

ahead=true 包括复用尚在解码的任务。快速翻页仍可能等待解码。新路另测末尾回翻 3 页。未启动图形宿主，无 JS 调度、GPU 上传、合成及输入到上屏数据。4-Panel 和 Motion Filmstrip 未验证。Reader 账本 VERIFIED 0 / 105，未更新账本或归档。

Rust 定向测试 11 通过、3 忽略，Reader Bun 136 通过。定向 TypeScript、格式和差异检查通过。已构建并核对 full 宿主缓存，未重启运行中进程。纯 CPU 复测命令如下。

```sh
cd nsh/workbench
export RUSTUP_TOOLCHAIN=nightly CARGO_INCREMENTAL=1 CARGO_TARGET_DIR="$PWD/target"
export RUSTFLAGS="-Z share-generics=y" COPYFILE_DISABLE=1
cargo build --offline -j 4 --manifest-path hosts/venire-skwir-gpui-host/Cargo.toml --features with-full --bin venire-skwir-gpui-host --example reader_turn
export READER_DATASET_A="$HOME/Downloads/刻晴.zip"
unset READER_DWELL_MS READER_PAGES
/usr/bin/time -l target/debug/examples/reader_turn
READER_DWELL_MS=0 /usr/bin/time -l target/debug/examples/reader_turn
READER_DWELL_MS=280 READER_PAGES=40 /usr/bin/time -l target/debug/examples/reader_turn
READER_DWELL_MS=550 READER_PAGES=40 /usr/bin/time -l target/debug/examples/reader_turn
bun test ../packages/reader-kit/src/rossi/*.test.ts
```

## 涉及改动文件

- nsh/workbench/ext/venire-reader/src/{lib,local_viewport,archive_frames}.rs
- nsh/workbench/hosts/{media_component,archive_component}.rs 及 venire-skwir-gpui-host/examples/reader_turn.rs。构建同步该宿主 Cargo.lock 中已有声明的依赖。
- nsh/packages/reader-kit/src/rossi/{RossiNativeReader.tsx,rossi_native_session.test.ts}

## 需要对方处理的事项

- [ ] 在隔离图形环境复核双击打开、首帧、前后翻、单页和双页、缩放旋转、换书与退出，采集输入到上屏延迟。
