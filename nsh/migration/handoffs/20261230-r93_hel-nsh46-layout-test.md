---
id: 20261230-r93_hel-nsh46-layout-test
from: r93-hel-nsh46-layout-test
to: coordinator
task: NSH-46
type: unit-test-handoff
status: open
created: 2026-12-29 08:15
---

## 摘要

承接 `20261229-r75_hel-nsh46-novel.md` 与 `20261229-r78_hel-nsh46-novel-test.md`，仅以只读方式核对：
- `core/venire_novel_core/src/prefs.rs`（`Preferences::normalized`）
- `core/venire_novel_core/src/anchor.rs`（`Anchor::at` / `Anchor::resolve`）
- `nsh/packages/reader-kit/src/novel_font_adapter.ts`
- `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx`
- `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`

未修改任何源码，新增纯单测 `nsh/workbench/Nsh46LayoutBounds.test.ts`（**531 行**，零 `node:*` 导入，仅使用 `nsh/test` 与内存 `NovelFacadePort` 桩对象），锁定小说阅读器排版参数钳制与进度锚点恢复边界：

- **Core 排版参数钳制（`Preferences::normalized` 契约）**：
  - `fontSize` 钳制 `[12, 48]`（默认值/非有限值回退 `20`）
  - `lineHeight` 钳制 `[1.0, 2.8]`（回退 `1.65`）
  - `paragraphSpacing` 钳制 `[0.0, 3.0]`（回退 `0.6`）
  - `horizontalMargin` 钳制 `[0.0, 96.0]`（回退 `24.0`）、`verticalMargin` 钳制 `[0.0, 96.0]`（回退 `20.0`）
  - `maxWidth` 钳制 `[280, 1600]`（回退 `800`）、`letterSpacing` 钳制 `[-0.5, 4.0]`（回退 `0.0`）
  - 整数及辅助参数：`indent` `[0, 4]`、`weight` `[100, 900]`、`eyeBreakMinutes` `[0, 120]`、`brightness` `[-1.0, 1.0]`、`autoScrollSpeed` `[4.0, 150.0]`、`speechRate` `[0.5, 3.0]`、`speechPitch` `[0.5, 2.0]`
  - 非有限值（`NaN`、`±Infinity`）回退与枚举白名单（`font` / `mode` / `theme`）校验。
- **NSH 回退阅读器 UI 边界（`ptilo_novel_reader_view.tsx` 契约）**：
  - `fontSize` 钳制 `[12, 28]`（默认 `16`，步长 `±2`，为 Core `[12, 48]` 的严格子集）
  - `lineHeight = Math.round(fontSize * 1.75)`（`12→21`、`16→28`、`28→49`）
  - `chapterIndex` 钳制 `[0, Math.max(0, total - 1)]`（含空章节列表保护）
  - `safeAreaBottom` 下限 `Math.max(10, inset ?? 0)`。
- **有效视口扣减边距与 `maxWidth` 边界**：
  - 移动端/宽屏桌面端扣减 `horizontalMargin * 2`、`verticalMargin * 2` 并受 `maxWidth` 上限约束。
  - 当边距耗尽视口导致有效宽高 `<= 0` 时，`runNovelFontPaginationCycle` 前置拒绝且不调用 `computeStyleKey`。
- **进度锚点采集与恢复边界（`Anchor::at` / `Anchor::resolve` + `novel_font_adapter`）**：
  - `[-16, +32]` UTF-16 码元上下文窗口、文件头/尾越界钳制与 `context_offset` 校验（含 CJK + emoji UTF-16 代理对 `"汉a😀"`）。
  - 空 `context` 直接回退钳制偏移；重复片段场景按距保存偏移最近候选恢复；无匹配上下文时回退钳制偏移。
  - 通过内存 `NovelFacadePort` 验证 `runNovelFontPaginationCycle` 透传扣减后视口与 `currentAnchor`、`syncNovelAnchorProgress` 对负偏移钳位至 `0` 及浮点偏移向下取整。

## 合规与约束核对

- **未修改源码**：仅新增 `nsh/workbench/Nsh46LayoutBounds.test.ts` 与本 handoff 文件。
- **零 `node:*` 导入**：`grep -n 'node:' nsh/workbench/Nsh46LayoutBounds.test.ts` 输出 `ZERO_NODE_IMPORTS`。
- **行数检查**：`nsh/workbench/App.tsx` = **437 行**（`<= 600`）；`nsh/workbench/Nsh46LayoutBounds.test.ts` = **531 行**（`<= 1000`）。
- **未触碰共享热点与子模块**：未改动 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`；`git status` 中 `nsh/packages/reader-kit/src/rossi/*` 及 `vendor/ptilo`/`vendor/rossi` 均为既有工作区状态。
- **未执行 `git commit`**。
- **未写入 `done_queue.jsonl`**（按任务要求写完 handoff 即结束）。

## 验证状态

- **验证结论**: **待宿主复跑（NOT VERIFIED）**
  - 当前会话沙箱仅主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`，执行 `/Users/glow/.nsh/bin/nsh test Nsh46LayoutBounds.test.ts` 被沙箱拦截（`Operation not permitted`，退出码 `126`）。
  - `/Users/glow/.local/zeron-cli/zeron status` 显示 `Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。

## 本轮实测命令与退出码

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `wc -l nsh/workbench/App.tsx nsh/workbench/Nsh46LayoutBounds.test.ts && (grep -n 'node:' nsh/workbench/Nsh46LayoutBounds.test.ts \|\| echo "ZERO_NODE_IMPORTS") && git status --short ...` | `0` | `437 nsh/workbench/App.tsx`；`531 nsh/workbench/Nsh46LayoutBounds.test.ts`；`ZERO_NODE_IMPORTS`；`?? nsh/workbench/Nsh46LayoutBounds.test.ts`（保护文件无本轮改动） |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test Nsh46LayoutBounds.test.ts 2>&1` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `/Users/glow/.local/zeron-cli/zeron status 2>&1` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |

## 待宿主复跑命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test Nsh46LayoutBounds.test.ts NovelFontPaginationEdge.test.ts
```

## 关联文件

- 新增：`nsh/workbench/Nsh46LayoutBounds.test.ts`
- 只读依据：`core/venire_novel_core/src/prefs.rs`、`core/venire_novel_core/src/anchor.rs`、`nsh/packages/reader-kit/src/novel_font_adapter.ts`、`nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx`、`nsh/workbench/ext/venire-novel-nshm/src/lib.rs`、`nsh/migration/handoffs/20261229-r78_hel-nsh46-novel-test.md`
- 产出 handoff：`nsh/migration/handoffs/20261230-r93_hel-nsh46-layout-test.md`
