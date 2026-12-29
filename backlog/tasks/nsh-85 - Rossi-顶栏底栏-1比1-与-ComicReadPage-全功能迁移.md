---
id: NSH-85
title: 'Rossi 顶栏/底栏 1:1 与 ComicReadPage 全功能迁移（TSX 控件叠于 gpuView，功能账本逐项验收）'
status: In Progress
assignee: [Astra-85]
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - rossi
  - reader
  - ui-parity
  - p0
milestone: m-2
priority: high
ordinal: 85000
dependencies:
  - NSH-84
references:
  - vendor/rossi/lib/page/comic_read/view/comic_read.dart
  - vendor/rossi/lib/page/comic_read/view/parts/
  - vendor/rossi/lib/reader/
  - nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx
  - nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx
  - nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx
  - nsh/workbench/RossiChromeContract.test.ts
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
顶栏和底栏的外观、布局断点与交互保持 Rossi 原样。Rossi Reader 的功能**全部迁移**：低频功能可以收进次级菜单，但不能删。

### 1. 功能账本（先做）

逐文件盘点 `vendor/rossi/lib/page/comic_read/view/`（约 2.6k 行，含 `parts/`）与 `vendor/rossi/lib/reader/`（36 个文件，约 9.6k 行），生成 `nsh/migration/ledger/reader-feature-ledger.json`。每一项记录：Rossi 源文件与符号、归属层（Rust 引擎 / 渲染器 / TSX）、状态、测试或截图证据。至少覆盖以下内容：

- 阅读模式、方向、适配方式、双页与首页单独、旋转、缩放与 1:1、条漫模式
- 自动裁边（`auto_trim_*`、`page_trim_*`、`surface_trim_detection`、`margin_fit_cache`）
- 氛围背景（`ambient_*`、`reader_ambient_background`）
- 动图页（`animated_frame_controller`、`animated_local_page`）
- 超分（`super_resolution_*`）、翻译叠层与双语对白（`translated_*`、`online_translated_*`、`bilingual_dialogue_panel`、`chapter_pre_translate_controller`）
- 邻页预取、本地复制后阅读（`local_read_copy`）、`gpu_present_*` 的增强、推理与翻译部分
- 顶栏和底栏上的全部按钮、进度滑块、页码跳转、缩略图条、续读位置恢复、书签
- 键盘快捷键、鼠标与触控手势、放大镜、径向菜单（与 `NSH-72` #3 #4 对齐）

### 2. 控件实现

- 以 `gpuView` 子节点的方式叠放，复用 `nsh/packages/reader-kit/src/rossi/` 现有的 `RossiReaderTopBar` / `RossiReaderBottomBar` 及其布局契约（`resolveRossiTopBarLayout`、`resolveRossiBottomBarLayout`，以及 520 px 移动端断点等常量），把数据源改为 NSH-84 Facade 与 Crux ViewModel。
- 顶栏和底栏的显隐、动效不能触发视口重绘或 JS 逐帧回调。拖动底栏缩略图条与进度滑块时，只在松手或节流后向渲染器发送 `goTo`。
- 文案统一使用 `nsh-i18n`；通用组件使用 `nsh-m3 0.3.3`，不手写平行的 M3 组件。
- 计算逻辑（页码、跨页、预取窗口等）不允许留在 TS 侧，统一放在 NSH-83 引擎中。

### 3. 视觉对照

- 用 Flutter Rossi 与 NSH Reader 在同一窗口尺寸下截图（桌面单行、桌面双行、移动端三档），存入 `nsh/migration/screenshots/`，附逐像素差异或人工标注结论。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 功能账本覆盖上述 Rossi 两个目录的全部用户可见功能，每项都是 `VERIFIED` 或有用户确认的豁免，汇报使用实测 `VERIFIED / TOTAL`。
- [ ] #2 顶栏和底栏与 Flutter Rossi 的截图对照通过（桌面两档 + 移动端），`RossiChromeContract.test.ts` 与 `rossi_reader_bars_theme_contract.test.ts` 通过。
- [ ] #3 加上控件层后，NSH-82 全部操作仍不回归（控件层不能拖慢视口）。
- [ ] #4 `nsh check --offline` 零报错；`App.tsx` 不超过 600 行。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
NSH-85 由 Astra 负责 reader-kit，接口见 `nsh/migration/handoffs/nsh-85-reader-api.md`。NSH-84 持有原生会话，NSH-86 在详情侧栏打开期间保留同一视口。主操作为按键或触控翻页、选页、切换布局和返回。

动效清单（实机待验）。栏显隐使用 mediaChrome 原生过渡，降低动态效果时缩短，关闭时取消。悬停、焦点、按下与选择交给 M3 控件。页码、加载、错误和滑块预览直接更新文字，避免延迟定位。面板与断点切换只改控件布局。放大镜、拖动和双指缩放交由原生动画值，翻页时长遵循 mediaChrome 档位。无 JS 逐帧驱动。
### 2026-12-30 控件进展

- 变更范围为 UI、行为与集成。遵循 NSH-81、Reader 决策、ADR-0006/0028、backlog 的 module-integration、ptilo-reader-auto-save 与 venire.DESIGN。设计契约、共享账本和应用入口均未改动。
- 新入口 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` 接受 NSH-86 描述符。使用 NSH-84 的同步 Reader、GPU 会话与低频事件。手势层的 pinch 对象驱动渲染器的 pinchScale 数值，缩略图用虚拟列表，进度在 onChangeEnd 提交。
- 原像素约定为 1 源像素对应 1 物理像素。打开、重试、原像素按钮和 Mod+0 请求 original 与 1 倍，适配和倍率预设由用户主动选择。条漫按宽度显示，主动选择原像素会退出条漫。仅原生 loadState.ready 解除加载提示，预览纹理不作清晰度证据。降级组件按 pixelRatio 换算尺寸。
- 功能清单 `nsh/migration/handoffs/reader-feature-ledger.json` 交总控合入。实测两个目标目录的 48 个 Dart 文件都有来源索引，另含 chrome 工具栏映射。105 项中 28 PARTIAL、77 NOT_STARTED、0 VERIFIED，未取得豁免。账本证据只覆盖代码契约，尚需复核功能粒度与实际行为。
- 后台验证在 `nsh/packages/reader-kit/src/rossi` 执行 `bun test ./rossi_native_session.test.ts ./rossi_reader_bars_theme_contract.test.ts` 通过 24 项。隔离 NSH headless 使用原 RossiChromeContract.test.ts 与同一份 reader-kit 通过 6 项。App.tsx 检查时 437 行。
- 仍需原生 ViewModel 支持恢复模式与设置，当前仅显示界面发出的选择及原生低频结果。书签回调需要宿主注入，详情由 NSH-86 处理。排序、幻灯片、增强、自动裁边、翻译、章节等详见账本。未验证实机像素、深浅色、交互、动态效果、无障碍、Flutter 同尺寸截图和 NSH-82/87 性能，不可关闭本卡。
- 离线全量检查完成。NSH 检查六个原生模块、构建七个 crate 并生成 venire-reader.d.ts 成功。使用本机 NSH TypeScript 7.0.2 执行 `tsc -p nsh/packages/reader-kit/tsconfig.reader.json` 通过。工作台 `nsh check --offline` 仍因 Nsh42MobileParity.test.ts:53、Nsh46LayoutBounds.test.ts:512、Nsh48WireVerify.test.ts:470、474、484 的五个 TS2322 失败。另有 Reader 方法文档和 nsh-m3 API record 警告，未更改其他分组文件。
<!-- SECTION:NOTES:END -->
