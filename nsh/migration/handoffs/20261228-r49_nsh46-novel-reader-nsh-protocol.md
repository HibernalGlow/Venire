---
id: 20261228-r49_nsh46-novel-reader-nsh-protocol
from: audit-r49
to: coordinator
task: NSH-46
type: handoff
status: open
created: 2026-12-28 02:23
---

## 摘要

完成 `backlog/tasks/nsh-46` 只读审计与适配协议设计，未修改任何现有源码、`Cargo.toml`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/` 或 `flutter/`，未执行 `git commit`。

核心产出：
1. 对 `core/venire_novel_core`（ADR-0025）全部 8 个生产模块完成接口与偏移/序列化审计，检出 **5 处真实契约不一致与边界隐患**（含 `Anchor.context_offset` 注释与 serde 不一致、`MeasureResult` snake_case 与 `Preferences` camelCase 混用、`paginate` 静默吞 JSON 错误、`NovelProgressState` 缺完整 Anchor 字段）。
2. 给出面向 NSH 的 **「Rust 请求测量 → NSH 真实字体测量 → Rust 生成 Page/Line/Anchor」** 三阶段适配协议、批处理缓存与 `style_key` 规范，以及与 `core/venire_state_core::NovelProgressState`（NSH-44）的同步契约。
3. 给出与 `NSH-43`（`20261228-r48_nsh43-core-frb-decouple-plan.md`）严格对齐的 **纯 Core + `bindings/venire_novel_frb` + `bindings/venire_novel_nsh`** 双端边界设计，保证旧版 Flutter `frb_generated.dart` 零改动兼容。
4. 明确 `nsh/packages/venire-ui/` TSX 阅读器 UI 壳层边界：复用 `nsh-m3 0.3.3` 与 `nsh-base` 模板，不手搓平行 M3 组件、不在 TSX 重写分页算法。

## 实测与验证状态（不得标为 VERIFIED）

- **状态**：`DESIGN-READY / UNVERIFIED`（本轮为只读审计与协议设计，尚未实现 `bindings/venire_novel_nsh` 与 NSH 阅读器 TSX 视图，且受限 shell 无法读取 `/Users/glow/.rustup` 运行 `cargo test`）。
- **前置任务核对**：
  - `NSH-43`（Rust Core 与绑定层解耦）：`To Do`（已有 `20261228-r48_nsh43-core-frb-decouple-plan.md` 审计方案，尚未实施）。
  - `NSH-44`（Crux `venire_state_core` 接入 NSH）：`To Do`（依赖 `NSH-43`）。
  - `NSH-46`（本任务）：`To Do`（`priority: medium`，依赖 `NSH-43`、`NSH-44`）。
- **仓库现状核对**：
  - `nsh/` 下 `*novel*` 检索结果：**0 命中**（尚无 NSH 小说阅读器 UI/桥接文件）。
  - `nsh/workbench/ext/` 现有原生扩展：`venire-ptilo-native`、`venire-skwir-native`、`venire-wulfperl-ffi`、`venire-wulfperl-native`。
  - `core/venire_novel_core/src/` 共 13 个 `.rs` 文件 + `snapshots/venire_novel_core__layout_tests__pagination_snapshot.snap`。
- **可执行验证命令与退出码**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
     - `WARN zeron_rpc::ipc_auth: rpc: cannot read the IPC token path=/Users/glow/.zeron/ipc-token error=Operation not permitted (os error 1)`
     - `Mode: local only`, `Engine: not running`, `IPC: not listening on 127.0.0.1:27654`（当前无法通过 Zeron IPC 转发 `mcp` / `run_command`）。
  2. `cargo test --manifest-path core/venire_novel_core/Cargo.toml`（默认 sandbox `RUSTUP_HOME`）→ 退出码 `1`
     - `error: could not download file from 'https://static.rust-lang.org/dist/channel-rust-stable.toml.sha256' ... dns error`
  3. `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml` → 退出码 `1`
     - `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（当前 `client:run_command` 沙箱仅允许访问本会话已关联的 3 个目录，无权读取 `/Users/glow/.rustup` / `/Users/glow/.cargo` / `/Volumes/BOX/rossi-target`）。
- **截图与四联图（`compare_parity.py`）**：本轮为纯架构审计与协议设计，且 `nsh/` 中尚无小说阅读器 TSX 页面，不适用 Flutter vs NSH 四联图对比（待 NSH-46 UI 落地时按桌面+移动端同尺寸/同主题/同状态补采）。

---

## 一、`core/venire_novel_core` 全量接口审计（ADR-0025）

所有对外偏移统一为未归一化源文本的 **UTF-16 码元偏移** `U16Off = u32`（`model.rs:4`），不归一化 CRLF/BOM，禁止裸 `str` 字节索引。

| 模块 | 核心类型 / 入口 | 行为与约束 | 依赖 |
| --- | --- | --- | --- |
| `model.rs` | `U16Off`, `BlockKind` (`Text\|Chapter\|PageBreak\|Image\|Jump\|Blank`), `Span`, `Block`, `Chapter`, `ImageMarker`, `Utterance` | `Block.text: Vec<u16>` + `offsets: Vec<U16Off>`（长度 `text.len() + 1`）维护显示偏移 ↔ 源偏移双向映射；`source_offset(display)` / `display_offset(source)` | `serde` |
| `parse.rs` | `parse_str(&str, local: bool) -> Document`, `parse(Vec<u16>, local: bool) -> Document` | 手写 UTF-16 扫描器解析 `[[rb:t>v]]`, `[[jumpuri:t>v]]`, `[chapter:v]`, `[jump:n]`, `[pixivimage:id[-p]]`, `[uploadedimage:v]`, `[newpage]`；`local=true` 识别中文 `第…[章节卷部篇]` 与 `chapter <num>` 标题；合并同行相邻 `Text` 块 | `model`, `document` |
| `document.rs` | `Document { source, blocks, page_starts }`、`outline()`、`image_markers()`、`jump(page: i64)`、`cloud_page(offset)`、`block_at(offset)`、`speech(from, limit)` | `page_starts` 从 `0` 起含每个 `PageBreak.end`；`jump` 为 1 起页码；`speech(from, limit)` 按 `。！？.!?；;\n` 句级切分（`limit >= 2`，默认 1800），避开 UTF-16 高代理 `0xD800..=0xDBFF` 截断 | `model` |
| `anchor.rs` | `Anchor { offset, context: Vec<u16>, context_offset }`、`at(&[u16], U16Off)`、`resolve(&[u16]) -> U16Off` | 采集前 16 / 后 32 UTF-16 码元上下文；精确位置命中直接返回，否则扫描最多 1000 个候选取距离 `offset` 最近者 | `serde`, `model` |
| `marks.rs` | `Mark { id, anchor, end, quote, note, color, bookmark }`、`resolve(&[u16]) -> (U16Off, U16Off)` | 恢复时保持原选区长度 `end.saturating_sub(anchor.offset)`；持久化归内容源（ADR-0025 §2.5） | `serde`, `anchor`, `model` |
| `search.rs` | `find(&Document, query, regex, match_case, cancel: Option<&AtomicBool>) -> SearchResult` | `MAX_QUERY=256`, `MAX_REGEX_BLOCK=8192`, `MAX_HITS=5000`；线性时间 `regex` 引擎外加保守 `unsafe_pattern` 预检（拒 `(?`, `\1-9`, 组内重复/分支, >1 无界重复）；字节偏移显式映射回 UTF-16 显示偏移再经 `source_offset` 回源 | `regex`, `serde` |
| `prefs.rs` | `Preferences`（24 字段）+ `normalized()` + `from_json()` + `to_json()` | `#[serde(rename_all = "camelCase", default)]`；钳制字号 `12..48`、行高 `1.0..2.8`、段距 `0..3`、字距 `-0.5..4`、缩进 `0..4`、字重 `100..900`、字体 4 枚举、主题 8 枚举、模式 `scroll\|paged` | `serde`, `serde_json` |
| `layout.rs` | `MeasureRequest`, `MeasureResult`, `Measurer`, `Viewport`, `Line`, `Page`, `LayoutCache`, `HostResults`, `paginate()`, `page_index_of()`, `fnv1a()`, `document_hash()` | 稳定 FNV-1a 64 哈希作缓存键；`LayoutCache` 分测量缓存 `(doc_hash, style_key, width.to_bits(), block_index)` 与分页缓存 `(doc_hash, style_key, width.to_bits(), height.to_bits())`；`[newpage]` 强换页、图片块独占整页、块首行孤行保护、坏测量结果规整保证 `[0, total)` 首尾相接覆盖 | `serde`, `model`, `document` |
| `frb_api.rs` | `DOCS` handle 表 + 11 个导出函数（9 异步 + 2 同步 `dispose_document`/`prefs_normalize`） | `parse_document`, `dispose_document`, `document_info`, `block_texts`, `layout_measure_requests`, `paginate`, `search`, `speech_from`, `anchor_at`, `anchor_resolve`, `prefs_normalize` | `flutter_rust_bridge = "=2.13.0"` |

### 1.1 审计发现的问题与隐患

1. **JSON 命名风格混用（易踩坑）**：
   - `Preferences` 标注了 `#[serde(rename_all = "camelCase")]`；
   - `document_info` 手写 JSON 使用 `imageMarkers`、`pageStarts`（camelCase）；
   - **`Anchor`、`MeasureRequest`、`MeasureResult`、`Page`、`Line`、`SearchHit` 均未标注 `rename_all`**，实际序列化为 `snake_case`（如 `context_offset`、`block_index`、`display_from`、`style_key`、`line_breaks`、`line_heights`）。
   - `frb_api.rs:146` 注释写为 `{offset, context, contextOffset}`，**与实际 serde 输出 `context_offset` 不符**。
   - Flutter 侧 `novel_reader_controller.dart:106` 被迫用 `_toWire()` 手工把 `lineBreaks/lineHeights` 转成 `line_breaks/line_heights`。
   - **决策**：为保持老版 Flutter `frb_api.dart` 与既有 JSON 契约兼容，**不改 `frb_api` 的 wire 字段名**；`bindings/venire_novel_nsh` 内部直接使用类型化 Rust 结构体（零二次 JSON 字段改名）。
2. **`paginate` 静默吞 JSON 反序列化错误**（`frb_api.rs:120`）：
   - `let results: HashMap<u32, MeasureResult> = serde_json::from_str(&results_json).unwrap_or_default();`
   - 若宿主传错字段名或畸形 JSON，所有未缓存块会被按空测量处理并写入 `LayoutCache.measures`，导致整篇分页错误被缓存！
   - **建议**：`venire_novel_nsh` 改用强类型参数 `results: Vec<(u32, MeasureResult)>` / `HashMap<u32, MeasureResult>` 返回 `Result<Vec<Page>, NovelCoreError>`；`venire_novel_frb` 在后续独立修复中对非法 JSON 返回 `{"error": ...}` 且不污染缓存。
3. **`block_texts` 每次全量序列化所有文本块**（`frb_api.rs:76`）：
   - 长篇小说重复调用 `blockTexts` 开销较大。在 NSH 侧应在 `parse_document` 后仅按 `layout_measure_requests` 返回的 `block_index` 列表按需提取对应块文本（或在 `MeasureRequest` 之外提供批量取文本接口 `block_texts_for(handle, indices: &[u32])`）。
4. **`layout_measure_requests` 对 `display_from` 固定传 `0`**（`layout.rs:163`, `frb_api.rs:102`）：
   - 当前为「整块测量一次」，缓存键不包含 `display_from`。对超大单段（>10k 字）若未来需要段内续测，需扩展缓存键为 `(doc_hash, style_key, width_bits, block_index, display_from)`。
5. **`NovelProgressState` 与 `Anchor` 粒度差异**（`core/venire_state_core/src/domain/novel_progress.rs:28-35`）：
   - `NovelProgressEntry` 当前持有 `{ novel_id, chapter_index: u32, char_offset: u64, total_chars: Option<u64>, progress: f32, finished: bool }`，**不含 `Anchor.context` / `context_offset`**。
   - **决策**：跨字号/跨版本无漂移恢复仍以 `venire_novel_core::Anchor` 为内容源持久化真源（ADR-0025 §2.5），同步向 Crux `NovelProgressState` 推送轻量投影 `(novel_id, chapter_index, char_offset = anchor.offset as u64, total_chars = Some(source_len as u64), progress = offset / total_chars.max(1))`。

---

## 二、「Rust 请求测量 → NSH 真实字体测量 → Rust 生成 Page/Line/Anchor」适配协议

### 2.1 分层职责（严禁在 TSX 重写分页）

| 层 | 所在位置 | 职责 | 禁止项 |
| --- | --- | --- | --- |
| 纯领域核心 | `core/venire_novel_core` | 解析、UTF-16 偏移、Anchor、Mark、Search、Speech 分段、Prefs 归一化、FNV-1a 缓存、`paginate()` 分页决策、孤行/图片整页规则 | 禁止依赖 FRB、NSH、Flutter 或字体引擎 |
| NSH 原生桥接 | `bindings/venire_novel_nsh`（薄适配，可由 `nsh/workbench/ext/venire-novel-native` 加载） | 持有 `NovelSessionStore`（`handle -> { Document, LayoutCache }`），暴露类型化 Rust API；对接 `venire_state_core::NovelProgressEvent` | 禁止复制分页/解析算法，禁止把全文跨界反复拷贝 |
| 宿主测量器 | NSH 运行时 / 字体引擎（TextLayout / CoreText / GPUI text measurer） | 接收待测块的 `(block_index, text, width, style)`，用**真实渲染字体、字重、字号、字距、行高**测量折行点（UTF-16 显示偏移）与每行真实像素高度 | 禁止自行估算字符宽度代替真实字体测量，禁止决定分页切点 |
| 阅读器 UI | `nsh/packages/venire-ui/src/`（TSX） | 复用 `nsh-m3 0.3.3` 与 `nsh-base` 模板构建工具栏、目录、搜索、排版面板、TTS 条；按 Rust 返回的 `Page { start, end, lines }` 渲染单页/连续/双页；维护前端视觉瞬态（popover/hover/scroll/动画进度/未提交搜索框） | 禁止手搓平行通用 M3 组件，禁止在 TSX 维护分页状态机或自算断页 |

### 2.2 三阶段增量测量闭环

```text
[Stage 0: Open]
  NSH UI ──open(source, local_txt)──► venire_novel_nsh
  venire_novel_nsh ──parse()──► Document + LayoutCache (返回 handle, doc_hash, total_u16_len, outline, image_markers, page_starts)

[Stage 1: Request Missing Measurements]
  NSH UI ──measure_requests(handle, width, style_key)──► venire_novel_nsh
  venire_novel_nsh ──查 LayoutCache──► 仅返回缺失块的 Vec<MeasureRequestWithText>
      {
        block_index: u32,
        display_from: u32,     // 当前固定 0
        width: f32,
        style_key: u64,
        text: String,          // 仅对缺失块附带，避免重复全量传 block_texts
      }
  （若返回空数组：说明该 (doc_hash, style_key, width) 全部命中缓存，直接跳过 Stage 2）

[Stage 2: Host Real-Font Measurement]
  NSH 宿主对每条 MeasureRequestWithText 使用当前实际字体度量（font, weight, fontSize, lineHeight, letterSpacing, indent, rtl）：
    - 折行偏移 line_breaks 必须转换为该 block.text 的 UTF-16 显示码元偏移（首项 = display_from，严格递增）
    - 行高 line_heights 为该行实际像素高度（与 line_breaks 等长）
    - height 为块总高（含段落/空行占位高度）
  产出 Vec<BlockMeasureEntry> = { block_index, result: MeasureResult }
  注：首帧可分批测量（例如先测当前 Anchor 所在页前后 16 块，再后台补齐其余块），避免长篇卡顿。

[Stage 3: Paginate & Resolve Anchor]
  NSH UI ──commit_and_paginate(handle, width, height, style_key, entries, current_anchor?)──► venire_novel_nsh
  venire_novel_nsh：
    1) 写入 LayoutCache.measures（仅接受通过单调性/有限性校验的条目）
    2) 调用 venire_novel_core::layout::paginate()
    3) 若携带 current_anchor：调用 anchor.resolve(&doc.source) + page_index_of(&pages, resolved)
  返回：
    {
      pages: Vec<Page>,            // [{ start, end, lines: [{ block_index, start, end, height }] }]
      resolved_offset: Option<u32>,
      resolved_page: Option<usize>,
      cache_hit_blocks: usize,
      measured_blocks: usize,
    }
```

### 2.3 `style_key` 计算规范（确定性跨平台）

使用 `venire_novel_core::layout::fnv1a` 对影响折行与行高的**归一化排版字段**按固定顺序哈希（排除颜色/亮度/TTS/自动滚动/常亮等非排版字段，避免换主题触发无效重排）：

```text
style_key = fnv1a([
  "novel-layout-v1",
  p.font,                          // serif | sans | mono | system
  p.font_size.to_bits(),           // f32 LE
  p.line_height.to_bits(),         // f32 LE
  p.paragraph_spacing.to_bits(),   // f32 LE
  p.letter_spacing.to_bits(),      // f32 LE
  p.weight.to_le_bytes(),          // i32 LE
  p.indent.to_le_bytes(),          // i32 LE
  u8::from(p.right_to_left),
  p.max_width.to_bits(),           // f32 LE (如视口宽度已减去 margin 与 max_width 约束)
  host_font_stack_fingerprint,     // NSH 实际解析出的主字族名 + 版本/字号缩放 DPR 摘要
])
```

### 2.4 与 Crux `NovelProgressState`（NSH-44）同步契约

阅读器翻页、跳转章节、恢复锚点或退出阅读时：

1. **真源锚点**：通过 `anchor_at(handle, page.start)`（或用户滚动到的首可见行 `line.start`）生成 `Anchor`，交内容源持久化（兼容旧整数页码升级：`doc.jump(old_page)` → `Anchor::at`）。
2. **Crux 轻量投影**：向 `venire_state_core` 分发：
   ```rust
   NovelProgressEvent::UpdateProgress {
       novel_id,
       chapter_index: outline_index_at(doc, resolved_offset) as u32,
       char_offset: resolved_offset as u64,
       total_chars: Some(doc.source.len() as u64),
       progress: if doc.source.is_empty() { 0.0 } else { (resolved_offset as f32 / doc.source.len() as f32).clamp(0.0, 1.0) },
   }
   ```
3. **节流与去重**：翻页即时同步；连续滚动模式建议按 ≥250ms 防抖或切后台/关闭页面时 flush，依赖 `NovelProgressState::apply` 内置的 `changed` 检查避免无效 `revision` 递增。
4. **完读判定**：到达最后一页（`page_index + 1 == pages.len()` 或 `progress >= 0.999`）时可触发 `NovelProgressEvent::MarkFinished { novel_id }`。

---

## 三、兼容老版 Flutter 的 FRB 边界（与 `NSH-43` 对齐）

严格沿用 `20261228-r48_nsh43-core-frb-decouple-plan.md` 拆分拓扑，零改 `flutter/packages/venire_novel_reader/lib/src/rust/frb_generated*.dart` 与 `frb_api.dart`：

```text
core/
  venire_novel_core/            # 纯 Rust rlib，零 flutter_rust_bridge，零 NSH 依赖
    src/
      lib.rs                    # 移除 pub mod frb_api; mod frb_generated;
      model.rs, parse.rs, document.rs, anchor.rs, marks.rs, search.rs, prefs.rs, layout.rs
      session.rs                # (可选新增) 共享 handle 表/SessionStore，供 *_frb 与 *_nsh 复用
bindings/
  venire_novel_frb/             # 旧版 Flutter FRB 2.13.0 薄适配（[lib] name = "venire_novel_core" 零改加载器）
    src/
      lib.rs                    # pub mod frb_api; mod frb_generated;
      frb_api.rs                # 原样保留 11 个导出签名、wire JSON 字段名与异步线程行为
      frb_generated.rs          # 原样迁入（保持 CONTENT_HASH = 801932779）
  venire_novel_nsh/             # NSH 零 FRB 适配层（rlib）
    src/
      lib.rs                    # 类型化 MeasureRequestWithText / PaginateOutput / NovelCoreError / Crux 事件转换
```

兼容性不变量：
- `flutter/packages/venire_novel_reader` 继续通过 `venire_novel_frb` 调用同一套 `venire_novel_core` 算法。
- `frb_api.dart` 的 9 个异步 + 2 个同步签名、参数名、`snake_case` / `camelCase` 现有 JSON 输出均保持 100% 不变。
- `Taskfile.yml` 中 `rust:novel` 切到 `bindings/venire_novel_frb`，`test:novel-rust` 覆盖 `core/venire_novel_core` + `bindings/venire_novel_frb` + `bindings/venire_novel_nsh`。

---

## 四、后续实施与验证清单

- [ ] **阻塞项 1（前置 `NSH-43`）**：完成 `core/venire_novel_core` 剥离 FRB 与 `bindings/venire_novel_{frb,nsh}` 拆分，在非受限终端执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml`。
- [ ] **阻塞项 2（前置 `NSH-44`）**：完成 `venire_state_core` 嵌入式运行时接入 NSH，联调 `NovelProgressEvent::UpdateProgress` 订阅与 `revision` 增量更新。
- [ ] **阻塞项 3（Zeron IPC）**：恢复 `/Users/glow/.local/zeron-cli/zeron` engine 与 `127.0.0.1:27654` IPC 后，由独立终端跑 Rust 单测、NSH 无头回归及桌面/移动端四联图验收。
- [ ] **UI 落位**：在 `nsh/packages/venire-ui/src/` 以 TSX 实现阅读器壳层（复用 `nsh-m3 0.3.3` 与 `nsh-base` 模板），接入真实字体测量器完成 Stage 1→2→3 闭环。
- [ ] **契约修正**：在 `venire_novel_core` 修正 `frb_api.rs:146` 的 `contextOffset` → `context_offset` 注释，在 `venire_novel_nsh` 实现强类型 `MeasureResult` 校验防止脏 JSON 污染 `LayoutCache`。
- [ ] **验收门禁（AC #1-#3）**：补齐改字号锚点 0 码元漂移测试、坏测量覆盖性测试、Flutter `frb_bridge_test.dart` 回归及桌面/移动端 `compare_parity.py` 四联图（`Match(<=12) >= 95%`）后，方可更新 `backlog/tasks/nsh-46` 状态并标为 `VERIFIED`。
