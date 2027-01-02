---
id: 20270101-1752_hel-nsh85-to-coordinator_v29-r242o-read-only-inventory
from: hel-nsh85
to: coordinator
task: NSH-85
type: handoff
status: open
created: 2027-01-01 17:52
---

## 摘要

完成 `[V29-R242O-HEL-VERIFY-NSH85]` **只读功能盘点**：逐项对照 `vendor/rossi`（`45507647`）原版 `ComicReadPage` 与 `lib/reader/` 源码、NSH `nsh/packages/reader-kit/src/rossi/` 现状、`nsh/migration/ledger/reader-feature-ledger.json` 账本、最新 OpenSpec 变更及现有截图目录，整理架构缺口与可派发迁移清单。本轮**零代码修改、零共享热点触碰、零 Cargo/nsh 构建、零截图采样**，因缺真实 Flutter Rossi 基线截图，状态保持 **PARTIAL / 未标 `VERIFIED`**。

## 环境与门禁实测

- **磁盘空间 (`df -h /`)**: `460Gi` 总量 / `13Gi` 已用 / **`4.9Gi` 可用**（73%），满足只读盘点，已严格跳过 Cargo/`nsh` 构建与截图采样。
- **Zeron CLI (`/Users/glow/.local/zeron-cli/zeron status`)**: `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **任务卡核对**: `backlog/tasks/nsh-85 - Rossi-顶栏底栏-1比1-与-ComicReadPage-全功能迁移.md`（`status: In Progress`，`assignee: [Astra-85]`，`milestone: m-2`，`ordinal: 85000`，`dependencies: [NSH-84]`）。
- **门禁告警**: `nsh/workbench/App.tsx` 当前实测 **711 行**，已超过 `AGENTS.md` `<= 600 行` 门禁（相比 R238I 时的 555 行有增长，本轮未触碰，建议 `coordinator` 安排拆分治理）。

## 源码与账本只读盘点

### 1. Flutter 原版源码基线（`vendor/rossi`，`venire` 分支 HEAD `45507647`）
- `vendor/rossi/lib/page/comic_read/view/`：**12 个 `.dart` 文件，2,598 行**
  - 主视图 `comic_read.dart`（890 行）+ `view.dart`（1 行）
  - `parts/`：`comic_read_init_part.dart`（543）、`comic_read_interaction_part.dart`（334）、`comic_read_view_part.dart`（298）、`comic_read_slideshow_part.dart`（182）、`comic_read_auto_read_part.dart`（109）、`comic_read_eink_part.dart`（80）、`comic_read_external_chapters_part.dart`（54）、`comic_read_magnifier_part.dart`（41）、`comic_read_system_ui_part.dart`（36）、`comic_read_page_order_part.dart`（30）
- `vendor/rossi/lib/reader/`：**36 个 `.dart` 文件，9,609 行**
  - 核心渲染与控制：`gpu_present_controller.dart`（990）、`image_surface.dart`（956）、`translated_page_controller.dart`（728）、`parts/gpu_present_enhance_part.dart`（561）、`chapter_pre_translate_controller.dart`（549）、`parts/gpu_present_inference_part.dart`（471）、`animated_frame_controller.dart`（396）等。

### 2. NSH 现状与架构铁律核查（`nsh/packages/reader-kit/src/rossi/`）
- **顶栏 `RossiReaderTopBar.tsx`（827 行）**：已复用 `nsh-m3` / `nsh-m3/icons/rounded`、`useVenireExpressiveTheme`、`VenireActionGlowLayer`、`VenireSwipeToggleCapsule`、`VenireSuperellipseButtons`；**0 个内部 `signal` 声明**；19 个 `testID`（含 `rossi-tool-upscale-chip`、`rossi-tool-upscale-force-badge`、`rossi-tool-translate-chip`、`rossi-tool-download-btn`、`rossi-tool-pin-top-btn` 等）。
- **底栏 `RossiReaderBottomBar.tsx`（567 行）**：已复用 `nsh-m3` / `nsh-m3/icons/rounded`、`useVenireExpressiveTheme`、`VenireSuperellipseButtons`；仅 4 个 UI/滚动本地 signal（`preview`、`strip`、`scrolledAway`、`ratio`）；14 个 `testID`（含 `rossi-bottombar-thumbnail-strip`、`rossi-slider-history-back/forward`、`rossi-slider-jump-marks` 等）。
- **原生阅读器 `RossiNativeReader.tsx`（921 行）**：接入 `venire-reader`（`OperationBinding`、`Reader`、`ReaderPreview`）与 `gpuView("venire-reader/viewport")`，但**当前存在 47 个 `signal(...)` 声明**（包括 `page`、`sourcePage`、`order`、`count`、`zoom`、`native`、`upscale`、`translate`、`selectedOcrBlockId`、`saveFailed`、`topPinned`、`bottomPinned` 等），与「业务放纯 Rust Crux（`core/venire_state_core`），NSH 仅绘制」存在待下沉缺口。
- **既有 Rust 支撑**：`nsh/workbench/ext/venire-reader/src/` 已存在 `controls.rs`、`gpu.rs`、`enhance.rs`、`coreml.rs`、`ocr_pipeline.rs`、`local_read_copy.rs`、`online.rs`、`playback.rs`、`archive_frames.rs`、`archive_tiles.rs` 等；`core/venire_state_core` 为 Crux 核心切片所在目录。

### 3. 功能账本实测（`nsh/migration/ledger/reader-feature-ledger.json`）
- 总计 **105 项**：**0 `VERIFIED` / 28 `PARTIAL` / 77 `NOT_STARTED`**（无用户豁免项）。
- 归属层分布：`Rust engine` **47 项**、`TSX` **44 项**、`renderer` **14 项**。
- 28 项 `PARTIAL`：`rossi-2, 10, 11, 18, 19, 23, 32, 38, 39, 40, 41, 42, 44, 47, 48, 49, 50, 53, 54, 60, 61, 63, 64, 65, 67, 68, 83, 90`。
- 另：`nsh/migration/handoffs/reader-feature-ledger.json`（25K, Dec 29）仍与正式账本（Dec 30）并存，仅作记录，未改动。

### 4. 最新 OpenSpec 能力核对（`backlog/docs/specs/` & `backlog/archive/openspec-changes/`）
- `add-reader-force-upscale-and-quick-settings`：会话级临时「允许强制超分」开关（仅存内存、跨翻页生效、退会话归零，忽略阈值/条件跳过/1.1× 增益门控/48MP 上限）、超分详情浮层实时调节（全局自动超分/阈值/条件超分）+ 拓展面板（`>=600dp` 非模态右侧抽屉 / `<600dp` 自适应弹层）、翻译入口统一 `VenireSwipeToggleCapsule` + 浮层顶部 `M3ESwitch` 主开关。
- `unify-rossi-chrome-navigation-and-widgets`：Rossi 顶栏工作区/导航/小组件/内嵌标题栏拖拽适配与统一下载中心桥接（`siteId: 'rossi'`）。
- 其余直接相关归档变更：`rossi-fushi-reader-enhancements`、`fix-reader-mlkit-overlay`、`add-reader-auto-save`、`enable-progressive-jxl-reading`、`fix-embedded-video-reader-chrome`。

### 5. 现有截图与四联图核查
- **缺失真实 Flutter Rossi 基线**：`nsh/migration/screenshots/flutter_latest/rossi/` 与 `nsh/migration/screenshots/rossi_latest/` 均无 `.png` 文件。
- **已有 NSH 顶栏/底栏截图（R241C）**：
  - `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_desktop_dark_1280x800.png`
  - `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_desktop_light_1280x800.png`
  - `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_mobile_dark_585x900.png`
  - `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_panel_layout_1280x800.png`
- **四联对照图**：本轮未生成（缺 Flutter Rossi 同尺寸真实基线 PNG，且磁盘仅 `4.9Gi` 严禁构建/采样），无实测 `MAE` / `Match(<=12)`，**严禁伪造 `VERIFIED`**。

## 可派发迁移清单（按层与优先级）

1. **A · Crux 状态机下沉（P0，解耦 `RossiNativeReader.tsx` 47 个 signal）**
   - 将阅读会话状态（`page/sourcePage/order/zoom/mode/fit/direction/rotation/pinned/upscale/translate`）、跳转历史栈（`rossi-35`）、书签/续读恢复（`rossi-14, 15, 68`）、章节边界与半无缝过渡（`rossi-7, 8, 9, 17, 20, 21, 22`）收口到 `core/venire_state_core` 独立切片 + `venire-reader` 同步快照。
2. **B · 顶栏/底栏缺口收口（P0，TSX 层）**
   - 补齐 `rossi-45`（下载入口/统一下载中心桥接）、`rossi-51`（全屏）、`rossi-52/58`（顶/底栏钉住持久化）、`rossi-55/56/57`（上一章/章节列表/下一章）、`rossi-59`（返回首页）、`rossi-62`（自定义排序与收纳）、`rossi-66`（视频操作）；
   - 按 `add-reader-force-upscale-and-quick-settings` 核验超分/翻译浮层顶部 `M3ESwitch`、临时强制超分与 `>=600dp`/`<600dp` 拓展面板。
3. **C · 手势、自动阅读与交互增强（P1，Rust + Renderer + TSX）**
   - `rossi-10, 11, 12, 34`（完整快捷键、触控翻页、音量键拦截）、`rossi-23`（放大镜锁定/采样）、`rossi-25, 26`（墨水屏按页刷新）、`rossi-27, 28, 29, 30, 31`（自动滚动阅读与幻灯片倒计时/末页策略）、`rossi-69`（径向菜单与 `NSH-72` 对齐）。
4. **D · 渲染增强管线（P1/P2，Rust Engine + Renderer）**
   - 自动裁边（`rossi-75..79`）、氛围背景（`rossi-70..72`）、动图页与容器探测（`rossi-73, 74, 95`）、超分门限/输入/预取队列/遥测（`rossi-82, 84, 98..101`）、翻译合成/双语对白/预翻译（`rossi-6, 80, 81, 86, 88, 93, 94, 102..105`）、邻页预取生命周期与本地复制后阅读（`rossi-37, 91, 92`）。
5. **E · 磁盘恢复后的基线验证（P0 阻塞项）**
   - 在磁盘可用空间恢复后采集真实 Flutter Rossi 基线 PNG（桌面单行、桌面双行、移动端三档）至 `nsh/migration/screenshots/rossi_latest/macos/`；
   - 执行 `nsh test --target macos --offline RossiChromeContract.test.ts`、`nsh check --offline` 与 `compare_parity.py` 四联图并记录实测 `MAE` / `Match(<=12)`。

## 涉及改动文件

- **仅新增本交接文件**：`nsh/migration/handoffs/20270101-1752_hel-nsh85-to-coordinator_v29-r242o-read-only-inventory.md`
- 未修改任何源码、测试、`backlog/` 任务卡、`nsh/migration/ledger/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx` 或 `vendor/`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **磁盘扩容/清理**后安排真机 Flutter Rossi 基线截图与 `RossiChromeContract.test.ts` / `nsh check --offline` / `compare_parity.py` 复跑。
- [ ] **`App.tsx` 行数超限告警**：当前实测 711 行（超过 `<= 600` 门禁），请 `coordinator` 安排拆分。
- [ ] 按 A→B→C→D 派发子任务给对应领域分组；**严禁在缺基线与实测数据时将 NSH-85 标为 `VERIFIED`**。

---
Task Marker: `[V29-R242O-HEL-VERIFY-NSH85]`
