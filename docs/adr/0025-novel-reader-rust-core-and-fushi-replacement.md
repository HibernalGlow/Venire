# ADR-0025：小说阅读器 Rust Core（`core/venire_novel_core`）与 Fushi 阅读器替换

- **状态**：提议（Proposed）
- **日期**：2026-12-08
- **关联 ADR**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0016](./0016-library-first-flutter-ui.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0024](./0024-fushi-novel-reader-deep-integration.md)

## 1. 背景

1. `module_fushi` 的小说阅读器把解析（正则）、分页（`FushiNovelPage`）、TTS 计时、进度与导出全部写在 Widget 文件内（`fushi_novel_reader_view.dart` 834 行，`fushi_novel_reader_panels.dart` 788 行，逼近 1000 行上限），违反「框架无关 core 优先 Rust」红线。
2. 进度按**页码**持久化（`savePageFor(uri, page)`、`OpenNovelRequest.initialPage`），改字号/换设备后断点漂移。
3. CMP 版 Ptilo 已有一套与 UI 无关的纯模型 `org.ptilo.core.domain.reader`（`ReaderParser` / `ReaderDocument` / `ReaderAnchor` / `ReaderMark` / `ReaderSearch` / `ReaderUtterance`，共 350 行），以 **UTF-16 源偏移** 为唯一位置真源，并具备书签/高亮/批注、正文搜索、图片标记轨道、句级 TTS、自动滚动、护眼提醒等 Fushi 缺失能力。
4. 同一能力目前在 Dart（Fushi）与 Kotlin（CMP）各维护一套，违反单一真源。

## 2. 决策

### 2.1 新建 `core/venire_novel_core`（Venire 主仓，非 vendor）

- 领域无关：不认识 Pixiv 账户/网络，只处理「源文本 → 文档 → 版面 → 位置/标注/搜索/朗读」。
- 允许直接拷贝或 vendor 复用外部开源实现（许可证待定期间仅限内部，发布前须完成许可证审查并在 `third_party_licenses` 登记）。
- 书源（Legado 规则 / JS）**本 ADR 不纳入**，保持克制，另立 ADR。

模块（单文件 ≤ 1000 行）：

| 模块 | 职责 | 行为真源 |
| --- | --- | --- |
| `model` | `Block{start,end,kind,text,offsets,spans,target}`、`BlockKind{Text,Chapter,PageBreak,Image,Jump,Blank}`、`Span`、`Chapter`、`ImageMarker` | CMP `ReaderDocument.kt` |
| `parse` | Pixiv 标记（`[newpage]`/`[chapter:]`/`[jump:]`/`[pixivimage:]`/`[uploadedimage:]`/`[[rb:]]`/`[[jumpuri:]]`）+ 本地 TXT 章节识别；**不归一化 CRLF/BOM** | CMP `ReaderParser` |
| `document` | `page_starts`、`outline`、`image_markers`、`jump`、`cloud_page`、`block_at` | CMP `ReaderDocument` |
| `anchor` | `Anchor{offset,context,context_offset}`：`at()` / `resolve()`（上下文 16+32 码元，最近候选） | CMP `ReaderAnchor` |
| `marks` | 书签/高亮/批注（锚点 + end + quote + note + color） | CMP `ReaderMark` |
| `search` | 普通/正则/大小写；危险正则拒绝；单段 8192、命中 5000 截断；可取消 | CMP `ReaderSearch` |
| `speech` | 句级分段（`。！？.!?；;\n`，limit 1800，代理对安全），跨章游标 | CMP `ReaderDocument.speech` |
| `layout` | 分页/连续/宽屏双页**逻辑**：消费宿主测量结果，产出 `Page{start,end,lines}`；布局缓存键 = (文档哈希, 版面参数哈希, 视口) | 新增 |
| `prefs` | `ReaderPreferences` 全字段 + `normalized()` 钳制 | CMP `ReaderPreferences` |
| `frb_api` | FRB 2.12.0 异步入口 | 模板：`venire_bubbles_core` |

**偏移单位**：对外契约统一 UTF-16 码元（与 Dart `String`、Kotlin `String` 一致）；Rust 内部持有 `Vec<u16>` 视图，禁止在适配层二次换算。

### 2.2 字体度量：宿主回调（已决）

- Rust 不做字形塑形。`layout` 以 **增量协议** 工作：Rust 发出 `MeasureRequest{block_index, display_from, width, style_key}` → 宿主（Flutter `ui.Paragraph` / Compose `TextMeasurer`）返回 `MeasureResult{line_breaks:[display_offset], line_heights, height}` → Rust 决定分页切点、孤行与图片块整页规则。
- 未来 CLI/MCP 导出时可插入 `cosmic-text` 实现同一 `Measurer` trait，不改契约。

### 2.3 绑定

- Flutter：FRB 异步入口（`parse_document`、`paginate`、`search`、`speech_from`、`anchor_resolve`）运行在 Rust 线程池，**不得使用 `#[frb(sync)]` 承载解析/分页/搜索**；仅 `prefs_normalize` 等 O(1) 纯函数可 sync。文档以 opaque handle 持有，避免每次跨界拷贝全文。
- CMP：同一 crate 增加 `uniffi` feature，经 Gobley 接入；CMP 的 `org.ptilo.core.domain.reader` 在四象限验证后改为调用绑定（Strangler Fig，Kotlin 实现保留为回退直到 parity 绿）。

### 2.4 Flutter 侧落点

- 新包 `flutter/packages/venire_novel_reader`：FRB 生成绑定 + `NovelReaderController`（状态桥）+ UI 组件（复用 `venire_design_system` Expressive 组件、`VenireFloatingNavigation` 规则）。不依赖任何 `module_*`。
- `module_fushi` 改为薄装配：`FushiEmbeddedNovelReaderView` 内部委托 `venire_novel_reader`；`VenireNovelReaderHost` 与 `OpenNovelRequest` 外部形状不变（ADR-0024 继续有效）。
- 设置特性开关 `novelReader.engine = legacy | rust`，未配置默认 `legacy`；验收 legacy → rust → legacy 双向切换并重建活动阅读面。

#### 正文嵌入边界（2026-12-09）

- 滚动与左右单页直接嵌入 `vendor/Night-Reader` 的 `ReaderTextView`，同一 `ReaderRuntime` 承载两种模式。左右滑动、键盘与边缘点按委托原版视口的翻页命令；不再取出文字，用另一套 Widget 重新折行。正文默认由原版选择系统字族，标点使用原版专用字形。
- 不嵌入原版 `ReaderPage`，也不引入其书架、页面 UI 或进度存储。工具栏、排版面板、主题、快捷操作与窗口策略仍归 Venire。适配层把 Pixiv 逻辑页、插图与 UTF-16 位置交给原版视口，进度仍回传宿主。独立路由和全屏工作区可以隐藏 Android 状态栏；浮窗不接管窗口。
- 双页是 Venire 的宽屏扩展，仍使用现有 Rust 分页和降级路径，不声称与原版单页共用分页。Rust 的解析、搜索、锚点与朗读等能力不由原版视口替代。

### 2.5 契约增量（`venire_contracts`，向后兼容）

- `OpenNovelRequest.initialAnchor`（`NovelAnchor{offset, context, contextOffset}`），优先于 `initialPage`；`initialPage` 标记 `@Deprecated`，旧数据按 `page_starts[page]` 迁移为锚点。
- `ReaderSessionDelegate.onAnchorChanged`；Ptilo 侧 `reader_progress.save` 值由页码改为锚点 JSON（键仍 `novel:<id>`，读取兼容旧整数）。
- `onSaveMarks` / `loadMarks`：标注归内容源持久化（遵守 `persistInHostHistory: false`）。
- TXT 导出与系列合并**仍归 Ptilo** `novel_merge_engine` / `novel.export_txt`，本 crate 不重复实现。

## 3. 功能超集（相对 Fushi 现状）

保留 Fushi 全部：Pixiv 语法、`imageFileResolver` 插图管线、护眼主题、排版面板、目录、段落翻译、TTS 条、简介/标签折叠、上下章切换、桌面方向键/PageUp 跨章、气泡 `reserveTopTrailingSpace`、会话委托动作。
新增（来自 CMP）：锚点进度、书签/高亮/批注 + 标注面板、正文搜索（正则）、图片标记进度轨道与预览、句级 TTS 高亮/上一句/下一句/跨章、自动滚动、护眼提醒、字距/缩进/字重/最大宽度/RTL、亮度/常亮/全屏、本地 TXT 导入。
新增（调研）：宽屏双页（Parfait/freepiv）、布局磁盘缓存（Night Reader）、双语段落对照（复用 `venire_translation_core`）。

## 4. 里程碑与门禁（ADR-0006 三层）

| 阶段 | 内容 | 门禁 |
| --- | --- | --- |
| N0 | 账本：Fushi 现有功能 + CMP 阅读器设置字段入 `PTILO_MIGRATION_LEDGER.json` | `task verify:migration` 原始输出 |
| N1 | crate：model/parse/document/anchor/search/speech/prefs | Rust 单测 + 与 Kotlin 共享夹具 `vendor/ptilo/migration/contracts/novel_reader/` 等价断言 |
| N2 | layout 增量测量协议 + 缓存 | 改字号后锚点恢复误差 0 码元；分页确定性快照（insta） |
| N3 | FRB 绑定 + `venire_novel_reader` 包 + 开关 | 桥接测试证明命中生成绑定；profile 下 UI isolate 无阻塞 |
| N4 | 超集能力 UI | Widget 测试 + 截图并排（CMP 基线 vs Venire） |
| N5 | UniFFI/Gobley 接 CMP | 四象限绿 |
| N6 | 默认切 `rust`，删除 Fushi 内 Dart 解析/分页 | 账本 VERIFIED / TOTAL 实测 |

## 5. 后果

- 正向：解析/位置/搜索/朗读单一真源；进度跨字号与设备稳定；Fushi 两个大文件拆薄。
- 代价：增量测量协议带来一次跨界往返/页，需批量化（一次请求多块）与缓存兜底。
- 风险：UTF-16 偏移在 Rust 侧易误用 `str` 字节索引——`model` 层只暴露 u16 偏移类型 `U16Off(u32)`，禁止裸 `usize`。
