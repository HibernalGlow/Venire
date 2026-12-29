# NSH-54 R77 — Align `QuickReviewPresentationMode` `"grid"` Mode in `PtiloQuickReviewPageAdapter.tsx`

- **Task**: `V29-R77-HEL-NSH54-GRID-MODE`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Preceding Handoff**: `nsh/migration/handoffs/20261229-r76_hel-nsh54-qr-ui.md`
- **Date**: `2026-12-29`
- **Mode**: Helium (`--neon-limited`)
- **Status**: `PARTIAL`（代码修改与 `git diff` / 行数检查已完成；因沙箱拦截 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126 Operation not permitted`，且无本地 `node_modules/.bin/tsc`，未实跑 `nsh check --offline` / `nsh test` / 四联图，**不得标为 `VERIFIED`**）

## 1. 改动范围与实现说明

仅修改 **`nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx`**（`532` 行，`<= 1000`），未改动 `App.tsx`、`venire-ui/src/index.ts`、`theme.json`、`ledger/` 或 `vendor/`，未执行 `git commit`。

1. **单一真源类型对齐**：移除本地重复定义 `export type QuickReviewPresentationMode = "masonry" | "social" | "stack"`，改为从 `./ptilo_quick_review_models` 导入并 `export type { QuickReviewPresentationMode }`（包含 `"stack" | "masonry" | "grid" | "social"` 4 种模式）。
2. **补全穷举 `switch` 辅助函数**：
   - `presentationLabel(mode)`: `"stack"` → `布局：卡片栈`、`"social"` → `布局：信息流`、`"grid"` → `布局：网格`、`"masonry"` → `布局：瀑布流`。
   - `nextPresentationMode(mode)`: `masonry -> grid -> social -> stack -> masonry`，供 `cycleLayout()` 调用。
3. **补全 `"grid"` 渲染分支**：在 `quick_review_feed_list`（`activePresentation() !== "stack"`）中，当 `activePresentation() === "grid"` 时切换容器为 `flexDirection: "row"`, `flexWrap: "wrap"`, `columnGap: 8`, `rowGap: 8`，并将卡片宽度设为 `props.isPhone?.() ? "48%" : "31%"`（与 `ptilo_quick_review_page.tsx` 一致）；`"social"` 与 `"masonry"` 保持纵向单列 `100%` 宽度。

## 2. 命令执行、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | `0` | `App.tsx`: **437 行**（`<= 600`）；`PtiloQuickReviewPageAdapter.tsx`: **532 行** |
| `git status --short PtiloQuickReviewPageAdapter.tsx App.tsx index.ts theme.json` | `0` | 仅 `M nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` |
| `/Users/glow/.nsh/bin/nsh check --offline`（cwd: `nsh/workbench`） | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh/bin`） |
| `ls -la nsh/packages/venire-ui/node_modules/.bin/tsc nsh/workbench/node_modules/.bin/tsc` | `0` | 两者均不存在（`No such file or directory`） |

## 3. 待宿主机复跑项（缺证据不标 `VERIFIED`）

1. `cd nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline`（确认零 TS error）
2. `cd nsh/workbench && /Users/glow/.nsh/bin/nsh test QuickReviewDial.test.tsx PtiloQuickReviewDeadButtons.test.tsx`
3. 视需要补充 `PtiloQuickReviewPageAdapter` 在 `"masonry" | "grid" | "social" | "stack"` 四种模式下的切换与渲染单测。
