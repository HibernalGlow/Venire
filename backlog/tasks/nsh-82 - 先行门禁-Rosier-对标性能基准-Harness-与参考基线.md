---
id: NSH-82
title: '[先行门禁] Rosier 对标性能基准 Harness 与参考基线（艾西-刻晴.zip，同输入同结果目录，全渲染链路）'
status: In Progress
assignee: []
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - rosier
  - reader
  - benchmark
  - performance
  - p0
milestone: m-2
priority: high
ordinal: 82000
dependencies: []
references:
  - vendor/rossi/vendor/rosier/scripts/bench/ops/
  - vendor/rossi/vendor/rosier/scripts/bench/readers.py
  - vendor/rossi/vendor/rosier/scripts/bench/books.py
  - vendor/rossi/vendor/rosier/scripts/bench/ready.py
  - vendor/rossi/vendor/rosier/src/optrace.rs
  - vendor/rossi/vendor/rosier/src/vtrace.rs
  - vendor/rossi/vendor/rosier/src/bench.rs
  - vendor/rossi/vendor/rosier/docs/comic-viewers.md
  - vendor/rossi/vendor/rosier/docs/development.md
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
先搭好「Rosier ↔ NSH Reader」A/B 基准，再开始写实现。本卡完成前，任何 Reader 实现都不得声称性能达标。

### 1. 参考仓库（只读）

- 参考仓库位于 **`vendor/rossi/vendor/rosier`**（`nao1215/rosier` @ `8ff696f9ab24761576d13aa001ff5197d699ebb1`，v0.23.0），Venire 根目录的 `ref/` 里没有它。全程不修改其源码，`git status --short` 必须为空。
- 构建命令：`cargo build --release --locked --features devtools`（`devtools` 会编译进 `optrace` / `vtrace` 埋点）。产物输出到仓库外的 target 目录（沿用 `/Volumes/BOX/rossi-target` 约定，子目录 `rosier-ref/`），不在子模块内产生 `target/`。
- AVIF 依赖 libmpv：本机已有 Homebrew `/opt/homebrew/lib/libmpv.2.dylib`。先做门禁 **G4**：确认参考版能逐页打开测试包的全部 40 页。打不开时如实记录并停下，**不得降低对比标准或换测试包**。
- 另外用官方 `Rosier.app`（自带 libmpv、无埋点）做一次黑盒交叉核对，排除 devtools 构建与发行版之间的偏差。

### 2. 数据集（两个 app 读同一份输入）

- **A（主数据集，用户指定）**：`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`。128,543,040 B，ZIP 内 41 项：40 张 AVIF，每张 **9504×6336（约 60.2 MP，解码后约 241 MB RGBA）**，单张约 3.1–4.4 MB，外加 1 个 JSON；条目名不是 UTF-8（考验 `chardetng` 编码识别）。原路径**只读**，任何工具都不得写入 `/Volumes/BOX/1Hub`。正式计时前先预读一遍，让文件进入 OS 页缓存（与 Rosier 公开基准一致：「The book was already in the disk cache」）。另跑一组「冷存储」作参考，不作为判定依据。
- **B（黑盒校验）**：用 Rosier `scripts/bench/books.py` 生成带彩色页码条的 200 页 CBZ / CBR / CB7 / PDF（1600×2300）。用于读屏计时，交叉校验两边的内部埋点。

### 3. 共享结果目录（两个 app 写同一个文件夹）

所有运行写入 `build/perf/rosier-parity/<YYYYMMDD-HHMM>-<commit>/`，结构如下：

```text
machine.json        # 机型 Apple M4 / 16 GB / 10 核、macOS 版本、电源、低电量模式、显示器与缩放、空闲 CPU
inputs.json         # 数据集路径、大小、sha256、条目清单（只记录工程统计，不输出媒体内容）
rosier.jsonl        # Rosier optrace 原始事件
venire.jsonl        # NSH Reader 同口径事件（schema 与 optrace 对齐）
state/{rosier,venire}/<round>/   # 每轮全新的应用缓存、配置与会话，两边互不共享缓存
raw/                # 应用日志、截图、RSS 采样
summary.json        # 每个操作的 n / median / p90 / p99 / min / max
compare.md          # 判定表
```

### 4. 测量口径（完整渲染链路）

计时从输入事件开始，到**包含目标页的帧真正呈现**结束：

- Rosier 使用自带 `optrace`（input → strict readiness → painted frame）。
- NSH Reader 由 NSH-84 在渲染器中埋同名事件（呈现时间取 wgpu `present` 之后），并逐段记录 `input → engine → archive read → decode → resize → upload → present` 各阶段耗时，出现回归时可以定位到具体阶段。
- macOS 上没有 Rosier 的 labwc / xdotool 环境，需要新写一个 macOS 驱动（CGEvent 注入键盘、滚轮、点击；ScreenCaptureKit 读取页码条），放在 `tools/perf/rosier_parity/`。辅助功能 / 录屏权限由用户在系统设置中授予，不绕过。
- 窗口固定为 1280×800 逻辑点，同一块显示器、同一缩放倍率，默认单页原像素 1:1。窗口宽度不限制解码长边。适配窗口单独测量。关闭翻页动画与更新检查。全链路只能在隔离后台执行。

### 5. 操作清单（每个操作至少 1 轮预热 + 20 轮测量，Rosier 与 NSH 按轮交替 ABAB）

| 操作 | 说明 |
| :--- | :--- |
| `startup.cold.open` | 启动进程并打开数据集 A，到第 1 页呈现 |
| `book.next` / `book.previous` | 单次按键翻页 |
| `book.burst` | 连按 30 次下一页，测停止按键后到目标页呈现的等待 |
| `book.last` / `book.first` | 跳到最后一页 / 回到第一页 |
| `book.spread-next` / `book.spread-previous` | 双页模式翻页 |
| `book.vertical-down` / `book.vertical-up` | 条漫模式滚轮 3 格；另记录连续滚动 5 秒的帧时间 p99 与掉帧率 |
| `zoom.in` / `zoom.out` | Ctrl+滚轮缩放 |
| `actual-size` | 60 MP 页面切到 1:1，触发局部高清路径 |
| `pan.detail` | 400% 下拖动平移，测局部高清出图延迟 p50 / p95 |
| 资源 | 整场 RSS 峰值（`phys_footprint`）、翻完 40 页后的稳态 RSS、进程 CPU 总时间（user+sys） |

### 6. 判定规则（「不回归」= 每一项都满足）

- 先用 Rosier 对 Rosier 跑一次 A/A，测出本机噪声 `noise50` / `noise90`。
- 每个操作：`NSH.median ≤ Rosier.median + max(2 ms, noise50)`，且 `NSH.p90 ≤ Rosier.p90 + max(4 ms, noise90)`。
- RSS 峰值与 CPU 总时间：`NSH ≤ Rosier × (1 + A/A 噪声比例)`。
- 缺失操作、超时、运行不完整一律判失败，超时不能当作快样本计入。
- 运行前做机器就绪检查（参考 `ready.py`，改写为 macOS 版本：接电源、关闭低电量模式、空闲 CPU < 10%、无其他重负载进程）。不满足条件时拒绝运行，`BENCH_ANYWAY=1` 可强制运行，但结果标记为无效。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `tools/perf/rosier_parity/` 提供一条命令完成：构建参考版、就绪检查、数据准备、ABAB 交替运行、汇总、生成 `compare.md`。有任何回归时退出码为 1。
- [ ] #2 G4 通过：参考版在本机打开数据集 A 的全部 40 页，并与官方 `Rosier.app` 的黑盒计时相互印证。
- [ ] #3 产出首份 Rosier 基线（含 A/A 噪声），写入 `build/perf/rosier-parity/` 并在本卡追加摘要（只记数字，不记媒体文件名）。
- [ ] #4 `venire.jsonl` 的 schema 与 `optrace` 逐字段对齐，并附 schema 文档，供 NSH-84 埋点实现使用。
- [ ] #5 数据集 B 上的读屏计时与两边内部埋点的差值 ≤ 1 帧（16.7 ms），证明自报计时可信。
- [ ] #6 `git -C vendor/rossi/vendor/rosier status --short` 为空，`/Volumes/BOX/1Hub` 没有任何写入。
<!-- AC:END -->

## 2026-12-29 后台测试与样本调整

2026-12-30 双端 release 后台诊断 `20261230-000220-029816-70f722bd`。原包封面、5 页散图、3 张变分辨率样本均输出原尺寸，9/9，引擎 resize_us 均为 0。原包 5 页散图解码耗时范围为 Rosier 614.4–724.7 ms，引擎 154.909–177.699 ms。首张 1024×768 补充图为 16.2 ms 与 21.998 ms，引擎慢 5.798 ms，需复测。两端串行各一轮，机器有其他构建任务，Rosier 额外生成缩略图。没有 A/A 噪声、屏幕像素或呈现证据，不据此判定性能通过。

2026-12-30 修订。此前长边 1280 的数据只作历史诊断，不能用于原像素验收。参考版全分辨率后台运行 `20261230-000138-563913-70f722bd` 通过 9/9 项，含 9504×6336 和 6336×9504。传入 `--engine` 可检查两端 release 解码结果与源图宽高严格一致。解码尺寸不能证明屏幕实际呈现时已逐像素对齐。

按用户要求，所有测试后台运行，禁止激活、置顶、改变用户焦点或注入全局输入。Rosier 图形入口会调用 `cx.activate(true)`，当前桌面仅执行无窗口测试。正式呈现计时待隔离图形环境验证。

日常执行 `python3 -B tools/perf/rosier_parity/reference.py --runtime-shaders`。首次生成补充样本需 FFmpeg 的 libsvtav1 编码器。保留 `--full` 选项做全量解码。参考版与 NSH 应复用同一份 inputs.json 中的样本顺序与哈希。

- 原包共 21 张横图、19 张竖图，均为 60.2 MP。自然排序前 5 页覆盖横转竖、竖转竖、竖转横、横转横。另用 3 张合成 AVIF 测 1024×768 → 4096×3072 → 1024×768，隔离分辨率变化。
- 后台诊断 `20261229-235442-529809-eb995fee` 完成 9/9。原包封面含归档读取，另 8 项测原始 AVIF 字节的查看器解码与缩略图生成。仅供诊断，未覆盖 GPU 呈现、控件、A/A 噪声或 A/B 比较。
- 早期独立检查 `20261229-234233-916285-3e6207c7` 参考版严格就绪与页码核对 40/40，`20261229-234710-011754-dcefff00` 官方 0.23.0 页码核对 40/40。联合复测首页 AX 超时，另一轮受额外鼠标输入影响，均未计入有效样本。未验证屏幕像素。诊断构建启用 GPUI runtime_shaders，启动数据不计入正式基线。
