---
id: 20261229-r83_hel-fix-nsh49-test
from: helium
to: coordinator
task: NSH-49
type: handoff
status: open
created: 2026-12-29 07:30
---

## 摘要

已核对 `normalizeTagList` 真实返回契约并修复 `nsh/workbench/Nsh49TimelineCursor.test.ts` 第 172 行断言（仅改测试文件，未改源码，未 `git commit`）。

## 实测与验收证据

- **返回契约核对**（`nsh/workbench/search/searchBackendHelpers.ts` L169-197、`nsh/workbench/search/searchBackendTypes.ts` `AutocompleteTagItem`）：
  - 字符串项：推入 `{ name }`（不含 `translatedName` 键）。
  - 对象项（含有效 `name` 或 `tag`）：始终推入 `{ name, translatedName: translated }`，其中无有效 `translatedName` / `translated_name` 时固定为 `null`。
- **修复内容**：`nsh/workbench/Nsh49TimelineCursor.test.ts` L172：
  - 修改前：`expect(normalizeTagList({ items: [{ name: "c" }] })).toEqual([{ name: "c" }]);`
  - 修改后：`expect(normalizeTagList({ items: [{ name: "c" }] })).toEqual([{ name: "c", translatedName: null }]);`
- **Zeron 状态检查**：`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 695)`，Mode `synced`，IPC 未监听 `127.0.0.1:27654`。
- **测试命令与结果**：当前沙箱拦截 `~/.nsh`（`/Users/glow/.nsh/bin/nsh --version` 返回 `Operation not permitted`，`nsh: command not found`），未在沙箱内执行 `nsh test Nsh49TimelineCursor.test.ts`——**待宿主复跑**：
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh && nsh test workbench/Nsh49TimelineCursor.test.ts`

## 约束遵守

- 未修改任何源码文件、`vendor/`、`App.tsx` 及共享热点（`theme.json`、`venire-ui/src/index.ts`、`ledger/`）。
- 未执行 `git commit`。
- 未写入 `done_queue.jsonl`（按本轮指令）。

## 涉及改动文件

- `nsh/workbench/Nsh49TimelineCursor.test.ts`（仅 L172 断言对齐）
- `nsh/migration/handoffs/20261229-r83_hel-fix-nsh49-test.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主环境复跑 `nsh test Nsh49TimelineCursor.test.ts` 确认通过。
