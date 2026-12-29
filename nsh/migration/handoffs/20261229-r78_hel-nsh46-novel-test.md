---
id: 20261229-r78_hel-nsh46-novel-test
from: r78-hel-nsh46-novel-test
to: coordinator
task: NSH-46
type: unit-test-handoff
status: open
created: 2026-12-29 06:54
---

## 摘要

承接 `20261229-r75_hel-nsh46-novel.md`，仅以只读方式阅读 `nsh/packages/reader-kit/src/novel_font_adapter.ts`（未修改任何源码），新增纯单测 `nsh/workbench/NovelFontPaginationEdge.test.ts`（570 行），使用内存 `NovelFacadePort` 桩对象零原生编译依赖地覆盖以下边界场景：

- **空文档与全缓存命中**：`requests: []` 时跳过宿主字体测量器（`usedHostMeasurer: false`），向 `commitMeasurementsAndPaginate` 传入空 `resultsJson: ""` 与空 `currentAnchorJson: ""`。
- **超长段落（CJK + ASCII + emoji UTF-16 代理对）**：构造 `12,000` UTF-16 码元单段落（`"汉a😀".repeat(3000)`），验证 `display_from`、`display_utf16`、`text`、`line_breaks`、`line_heights`、`height` 与 `NovelFontMeasureContext` 透传无截断。
- **`filterHostMeasureResults` 边界与数组隔离**：空输入、未知 `block_index` 丢弃、重复 `block_index` 后写覆盖、按 `requests` 顺序输出、缺失块不伪造 0 高度占位、`line_breaks`/`line_heights` 深拷贝防外部突变污染。
- **字体测量回退与异常传播**：部分返回/空数组返回（`[]`）如实透传（对应 r75 P0 发现：`HostResults::measure` 对缺失块写 0 高度缓存隐患）；异步测量器抛错时中止流程且不调用 `commitMeasurementsAndPaginate`；空 `fontStackFingerprint` 正常走通。
- **视口与 JSON 错误边界**：`width`/`height` 为 `0`、负数、`NaN`、`±Infinity` 时前置拒绝且不调用 `computeStyleKey`；各阶段（`computeStyleKey` / `requestMeasurements` / `commitMeasurementsAndPaginate` / `setDocumentProgress`）对非法 JSON、非对象 JSON、`ok: false`（含缺失 `error` 回退为 `unknown_rust_error`）抛出带阶段前缀的错误。
- **锚点恢复与进度同步边界**：`currentAnchor` 省略/`null`、文档起点 `{ offset: 0, context: [], context_offset: 0 }`、含 CJK/emoji UTF-16 `context` 数组与非零 `context_offset` 锚点原样透传；`syncNovelAnchorProgress` 负偏移钳位至 `0`、浮点偏移向下取整并校验 `crux_event` 字段。

## 合规与约束核对

- **未修改源码**：`nsh/packages/reader-kit/src/novel_font_adapter.ts` 仅只读参考，未改动。
- **行数检查**：`nsh/workbench/App.tsx` = **437 行**（`<= 600`）；`nsh/workbench/NovelFontPaginationEdge.test.ts` = **570 行**（`<= 1000`）。
- **未触碰共享热点与子模块**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`；`git status` 仅显示新增未跟踪文件 `nsh/workbench/NovelFontPaginationEdge.test.ts`（`vendor/ptilo` 与 `vendor/rossi` 状态为既有工作区状态）。
- **未执行 `git commit`**。
- **未写入 `done_queue.jsonl`**（按任务要求写完 handoff 即结束）。

## 验证状态

- **验证结论**: **待宿主复跑（NOT VERIFIED）**
  - 当前会话沙箱仅授权 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`，拦截 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`，退出码 `126`），且环境无 `node` / `bun` / `deno` / `tsc`。
  - `/Users/glow/.local/zeron-cli/zeron status` 返回 `Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。

## 本轮实测命令与退出码

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `ls -la /Users/glow/.nsh/bin 2>&1; which nsh 2>&1; CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test NovelFontPaginationEdge.test.ts 2>&1` | `126` | `ls: /Users/glow/.nsh/bin: Operation not permitted`；`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `wc -l nsh/workbench/App.tsx nsh/workbench/NovelFontPaginationEdge.test.ts && git status --short nsh/workbench/NovelFontPaginationEdge.test.ts nsh/packages/reader-kit/src/novel_font_adapter.ts` | `0` | `437 nsh/workbench/App.tsx`；`570 nsh/workbench/NovelFontPaginationEdge.test.ts`；`?? nsh/workbench/NovelFontPaginationEdge.test.ts` |
| `which node bun deno tsc python3 2>&1; git status --short nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx nsh/packages/reader-kit/src/novel_font_adapter.ts vendor/` | `0` | 仅存在 `python3`；保护文件均无本轮改动（既有 ` ? vendor/ptilo`、` m vendor/rossi`） |

## 待宿主复跑命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test NovelFontPaginationEdge.test.ts NovelFontAdapter.test.tsx
```

## 关联文件

- 新增：`nsh/workbench/NovelFontPaginationEdge.test.ts`
- 只读依据：`nsh/packages/reader-kit/src/novel_font_adapter.ts`、`nsh/workbench/NovelFontAdapter.test.tsx`、`nsh/migration/handoffs/20261229-r75_hel-nsh46-novel.md`
- 产出 handoff：`nsh/migration/handoffs/20261229-r78_hel-nsh46-novel-test.md`
