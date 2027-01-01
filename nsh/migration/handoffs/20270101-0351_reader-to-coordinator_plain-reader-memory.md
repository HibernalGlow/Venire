---
id: 20270101-0351_reader-to-coordinator_plain-reader-memory
from: reader
to: coordinator
task: NSH-83
type: handoff
status: open
created: 2027-01-01 03:51
---

## 摘要

GPUI 本地阅读在后台按恢复目标构建页序，ZIP / CBZ 只建一份中央目录，主图、预读、缩略图及超分按同一源下标取页。参考 Rosier 8ff696f 的 `viewer.rs::Early::start`、`viewer/pages.rs::prefetch_spread` 与宿主图像释放方式。保留默认原像素和显示顺序。增强图与超分另见 NSH-99。

## 实测与验收证据

- 使用 1 GiB、30,000 项的乱序 Stored CBZ，每项是一张带 36 KB 文本块、由源下标决定颜色的 8×6 PNG。用同一台 Mac、同一清单和配置，两个测试程序交替各启动 5 次，不清除系统文件缓存。旧版包含本轮之前的普通翻页优化。计时始于 Reader::open，包含建索引、解析请求页、取 URI 和首张 CPU 图块。未包含进度存储、JS、GPU 上传和上屏。下表页码从 1 开始。

| 打开位置 | 旧中位 ms | 新中位 ms | 旧进程峰值中位 MiB | 新进程峰值中位 MiB |
| --- | ---: | ---: | ---: | ---: |
| 首页 | 1202.1 | 118.9 | 42.1 | 30.8 |
| 按完整成员名恢复第 23,457 页 | 1192.0 | 131.9 | 41.8 | 30.9 |
| 按页码恢复末页 | 1219.9 | 139.9 | 41.7 | 30.8 |

- 首图像素核验通过。另跑首页前进、中间页前进与后退、末页后退，4 次命中且像素正确。中页向后一个阅读位置约 5 ms 备妥，反向约 32 ms。两侧共用预算，超大原图仅保留一个优先邻页，内存压力会停止预测。单页位置计算跳过从封面逐页步进，双页保留 Rosier 配对规则。损坏的其他 ZIP 成员不再阻断目标页。
- 另测 30,000 项、6 GiB 稀疏前缀的 ZIP64，实际磁盘占用约 38 MiB。三个目标及相邻页使用真实 AVIF，其余为小 PNG。首页、中间页、末页首图分别 193、174、184 ms，后续一个邻页 117、138、126 ms 备妥。此项只说明大偏移寻址及混合格式可用。
- 实际 40 页 AVIF 归档，9504×6336 或纵向同规格。每个位置单独打开 3 次，首页、第 25 页和末页首图中位 213、280、248 ms。另以 2560×1600 物理视口测原图翻页，计时从请求后台图块到 CPU 数据就绪，保留上一页直到新页交接。以下每档两轮，逐页哈希单独运行，P95 按最近秩计算。

| 停留 ms | 每轮翻页数 | 两轮中位 ms | 两轮 P95 ms | 成品图块命中 |
| --- | ---: | ---: | ---: | ---: |
| 550 | 39 | 0.042 / 0.038 | 84.47 / 0.063 | 37 / 39 |
| 180 | 11 | 112.17 / 28.97 | 287.99 / 120.56 | 3 / 9 |
| 0 | 11 | 281.06 / 189.83 | 491.44 / 218.39 | 0 / 0 |

- 550 ms 第一轮另两次命中原生平面。成品图块命中包含等待已启动的转色。40 页哈希全部一致。40 页缩略图首轮中位 159 ms，再读全部缓存约 14 µs。连续翻页仍可能等解码，数值受同时运行的应用和内存水位影响。
- 三页单独进程的 peak memory footprint 由 macOS `/usr/bin/time -l` 读取。旧版到最后一轮，原图 AVIF 1146.3 → 705.1 MiB，适应窗口 308.2 → 268.0 MiB。2560×3581 PNG 原图 145.6 → 108.8 MiB，适应窗口 110.5 → 67.4 MiB。四组像素哈希相同。三页 waifu2x 2× 输出 5120×7162，最终峰值 316.6 MiB。以上均为测试进程数据。
- 03:04 只读采样 full 宿主进程约 723 MB，其中 Small/Large 堆共 484 MB、IOAccelerator 146 MB、IOSurface 72 MB。另一宿主在约 04:12 采到 2607 MB，Skwir 多个线程正在扫描文件扩展属性，Reader 未见活动图像解码。两次不同进程，不能由此归因某个分配点或断言泄漏。
- 引擎库和 archives、order、reader 共 23 通过。Reader 无界面 72 通过，8 忽略，9 过滤。另跑 5 个实模测试、1 个大页超分测试与上述基准。独立 crate 的锁与现有清单不一致，使用指向工作树源码的隔离清单和离线临时锁，未改仓库锁。测试配置为 reader opt-level 1，wulfperl、rossi-reader-engine、fast_image_resize 为 2。Reader Kit Bun 155 项、入口和历史 15 项通过。后者仅将 nsh/test 映射到 bun:test。Reader 定向 tsc 通过，扩大到 WulfperlSkwirTabView 的依赖树与该入口 HEAD 对照有相同 26 个诊断。
- full 宿主执行 `cargo check --offline --locked --features with-full --bin venire-skwir-gpui-host`。当前并行修改中的 Skwir 先有 query/src/groups.rs 字段缺失，后有 core/src/workspace.rs 路径类型错误。临时目录使用 Skwir 1fb559551 的 crates 源码和现有 Cargo 配置，保留宿主锁和当前 Venire 源码，同一检查通过。未改 Skwir 工作树。
- 核对 NSH-83、NSH-99 与 Rosier 源码。未启动 GUI，4-Panel、Motion Filmstrip、输入到屏幕延迟、GPU 峰值和实网未验证。Reader VERIFIED 0 / 105。

### 后台无界面复测

以下示例从仓库根执行，READER_TEST_BIN 指向启用 image-viewport 的 Reader 单测程序。使用新目录，合成包会占用约 1 GiB。设置 READER_OPEN_INDEX=0 或 29999 并移除 READER_OPEN_MEMBER 可复测首尾。

```sh
dir=$(mktemp -d)
(
  set -e
  export FREYA_HOME="$dir/home" READER_OPEN_BOOK="$dir/open.cbz"
  mkdir -p "$FREYA_HOME"
  python3 nsh/workbench/ext/venire-reader/bench/open_book.py "$READER_OPEN_BOOK"
  export READER_OPEN_INDEX=23456 READER_OPEN_MEMBER=chapter/23456.png READER_OPEN_FIXTURE=1
  for direction in next prev; do
    READER_OPEN_TURN=$direction /usr/bin/time -l "$READER_TEST_BIN" --ignored first_visible_page_latency --nocapture --test-threads=1
  done
  export READER_DATASET_A="$AVIF_BOOK" READER_FIT=original READER_BENCH_PAGES=40
  READER_DWELL_MS=550 READER_SKIP_HASH=1 /usr/bin/time -l "$READER_TEST_BIN" --ignored plain_reader_page_turn_memory --nocapture --test-threads=1
) </dev/null >"$dir/run.log" 2>&1 &
```

## 涉及改动文件

- Rossi 的 `rust/wulfperl/src/{lib,reader_source,zip_source,page_order,decode}.rs`、`rust/reader_engine/src/{lib,engine,avif,scheduler}.rs` 和 `tests/{order,archives}.rs`。函数与上游同步边界见 `docs/upstream-sync.md`。
- `nsh/workbench/ext/venire-reader/src/{lib,local_viewport,image_viewport,archive_frames,archive_tiles,preview,preview_rosier,online_view_tests,open_tests}.rs`、`bench/open_book.py`、`nsh/workbench/hosts/archive_component.rs`、`nsh/workbench/WulfperlSkwirTabView.tsx`。
- `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` 和 rossi_image_buffer、rossi_page_motion、rossi_pixel_layout 及测试。GPUI 可中断滑动，遵循 RTL、禁用动画与减少动态效果设置。缩略条等待首组图像确认。

## 需要对方处理的事项 / 共享文件变更单

- 无共享文件修改请求。待并行 Skwir 构建恢复后在隔离桌面验证实机交互。未提交、未更新 gitlink 或账本。
