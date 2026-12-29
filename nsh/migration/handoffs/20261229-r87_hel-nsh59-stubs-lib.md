---
id: 20261229-r87_hel-nsh59-stubs-lib
from: group-hel-r87-nsh59
to: coordinator
task: NSH-59
type: handoff
status: completed
created: 2026-12-29
---

# V29-R87-HEL-NSH59-STUBS-LIB：PtiloLibraryPage `DEFAULT_BOOKMARKS` 合法空态兜底注释补充

- **任务编号**：`V29-R87-HEL-NSH59-STUBS-LIB-RETRY`（全新重试，替代卡住的 R78）
- **基线报告**：`nsh/migration/handoffs/20261229-r77_hel-unwired-stubs.md`（§2.1）
- **当前仓库 HEAD**：`dcefff00`（`2026-12-29 23:43:03 +0800 docs(nsh): archive completed R81-R85 handoffs`）
- **判定结论**：**合法空态兜底 / 显式 Fixture 开关**（4/4 处 `DEFAULT_BOOKMARKS` 均严格受 `useFixtures()` 门控，`props.useFixtures === true` 才启用；生产默认 `false` 返回 `null` / `[]`，不会静默注入假数据）。
- **边界与约束核查**：
  - `nsh/workbench/App.tsx`：`437` 行（符合 `<= 600` 行红线）
  - `nsh/workbench/pages/PtiloLibraryPage.tsx`：`592` 行（修改前 `590` 行，符合 `<= 600` 行）
  - 未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`AppWorkspacePages.tsx`
  - 未执行 `git commit`，未写 `done_queue.jsonl`
  - `nsh/workbench/PtiloLibraryRealData.test.tsx` 中 `grep -n "node:"` 无命中

## 1. 改动摘要

仅在 `nsh/workbench/pages/PtiloLibraryPage.tsx` 补充清晰注释（纯注释改动，零行为变更）：

| 位置 | 改动说明 |
| --- | --- |
| L58（`DEFAULT_BOOKMARKS` 导入上方） | 标注为 fixture-only 默认值，严格受 `props.useFixtures === true` 门控，生产回退空态。 |
| L134（`const useFixtures = ...` 上方） | 标注合法空态兜底开关语义：默认 `false`，不静默注入样例数据，仅测试/Harness 显式启用。 |
| L152（`highlightedId` 初始化） | 行尾注明 `// 默认 null`。 |
| L186（公开收藏 `sourceBookmarks`） | 行尾注明 `// 合法空态兜底：默认 []`。 |
| L197（Keep `keepWorks`） | 行尾注明 `// 合法空态兜底：默认 []`。 |

## 2. 自主验证与环境状态

- 已读取项目 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`。
- `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- `wc -l nsh/workbench/App.tsx nsh/workbench/pages/PtiloLibraryPage.tsx`：`437` / `592`。
- `git diff nsh/workbench/pages/PtiloLibraryPage.tsx`：确认仅 5 处注释改动（+4 / -3）。
- `nsh test PtiloLibraryRealData.test.tsx`：本轮首次调用因 `~/.nsh/bin` 尚未纳入沙箱授权目录返回 `Operation not permitted`（exit `126`）；待宿主环境或已授权目录复跑确认。

## 3. 关联待办（不越界修改）

- 依据 R77 §2.1 判定，`PtiloLibraryPage.tsx` 本身无需功能性修复；线上空态的真实缺口在调用方 `nsh/workbench/src/AppWorkspacePages.tsx:142-160`（挂载 `<PtiloLibraryPage>` 时未传入 `bookmarks` / `privateBookmarks` / `keepItems` / `curationFolders` / `historyItems` / `siteTags` / `mirrorStats` / `loadState`），建议后续独立任务补齐真实数据接线。
