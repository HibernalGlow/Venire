---
id: 20261231-2325_reader-to-coordinator_carousel-launch
from: reader
to: coordinator
task: NSH-85
type: handoff
status: open
created: 2026-12-31 23:25
---

## 轮播图进入 Reader 的起始页

BUGFIX / INTEGRATION，涉及详情、搜索和 Rossi。搜索结果及桌面预览向详情传递作品和从零开始的页索引。Rossi 在发起章节请求前记录点击位置，失败重试复用同一选择。详情转入独立气泡时，Crux 的 image_detail 可等预览批次到达再恢复位置，手动选择取消等待。

reader_progress 的 open 事件可选带 preview，只有 slot、covers、slots、chapters、declared 五个整数，书签快照和原生图源不保存这个参数。Rust 复用 reader_preview::detail_start 验证单章与正文数量对应关系并扣除独立封面。可对应的预览优先于历史，正文索引 0 有效。封面、多章、节选或缺少总数且未加载完整时沿用章节进度。按章节进入和已知离开位置的继续阅读不带 preview。

## 无窗口验证

在 nsh/workbench 下运行。Rust core 库与 reader_source 共 97 项，venire-state-nshm 库和集成测试 22 项，Bun 共 225 项通过。Bun 分进程运行 reader-kit、readerLaunch、readerEntryAdapter、nativeMedia、skwirReaderBridge、rossiIntegration、rossiCruxBridge、rossiReaderPreview 所在的 200 项套件和下列四个组件套件。

```sh
cargo test --offline --locked -j 4 --manifest-path ../../core/venire_state_core/Cargo.toml --test reader_source --lib
cargo test --offline --locked -j 4 --manifest-path ext/venire-state-nshm/Cargo.toml --lib --tests -- --test-threads=1
bun test ../../tools/nsh/rossi_book.test.ts
bun test ../../tools/nsh/rossi_resize.test.ts
bun test ../../tools/nsh/search_carousel.test.ts
bun test ../../tools/nsh/reader_preferences.test.ts
```

GPUI full 宿主已重建并核对缓存。扩大 TS 检查在详情 Canvas、side_detail_shell_parity、LocalRanking、ReactionWheel 及 rossiCruxBridge 中仍有类型错误。本次改动文件无报错。未启动图形宿主，未验证线上插件和上屏效果。未改共享账本，Reader VERIFIED 0 / 105。
