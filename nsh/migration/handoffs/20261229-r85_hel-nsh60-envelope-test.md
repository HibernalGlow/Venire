---
id: 20261229-r85_hel-nsh60-envelope-test
from: helium
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-29 07:37
---

## 摘要

已完成 `V29-R85-HEL-NSH60-ENVELOPE-TEST`：在 `nsh/workbench/Nsh60EnvelopeContract.test.ts` 新增纯单元测试（未改动任何源码），锁定 `decodeReply` 对 `{"ok":true,"data":...}`、`{"ok":false,"error":...}`、裸 JSON 及非法 JSON 的边界与错误处理契约。本机沙箱拦截了 `/Users/glow/.nsh/bin/nsh`，已记录待宿主复跑命令。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已先读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`；核对 `nsh/workbench/src/ptiloBackend.ts`（`decodeReply` 实现，L201–L224）与既有 `nsh/workbench/PtiloNshmFacade.test.tsx`，补充其未覆盖的信封边界用例。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：`N/A`（纯单测合同任务，无 UI 改动）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`。
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status`：exit 0，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/.nsh/bin/nsh test Nsh60EnvelopeContract.test.ts`：exit 126，`Operation not permitted`（沙箱未连接 `/Users/glow/.nsh/bin`，**待宿主复跑**）。
  - 静态导入与约束校验（`python3` + `grep`）：
    - `IMPORTS`: `['nsh/test', './src/ptiloBackend']`（确认零 `node:*` 导入，仅使用 `nsh/test` 的 `test`/`expect`）。
    - `TEST_COUNT`: `5` 个用例，`LINES`: `180` 行。
    - `nsh/workbench/App.tsx`: `437` 行（满足 `<= 600` 行红线）。
    - `git status --short`：仅新增 `nsh/workbench/Nsh60EnvelopeContract.test.ts`（及本 handoff）；未改动 `nsh/workbench/src/ptiloBackend.ts`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`（`vendor/ptilo` 与 `vendor/rossi` 为仓库既有状态，本次未动）。
  - 未执行 `git commit`，未写 `done_queue.jsonl`。

## 覆盖契约清单（5 个用例）

1. `ok: true` + `data` 解包：普通对象、`null`、`false`、`0`、`""`、`[]`，以及外层 `ok: true` 包裹内层 `{ ok: false, error: ... }` 时不误抛。
2. `ok: true` 缺少 `data` 及非布尔 `ok`（`"true"` / `0` / `"false"`）：保持严格布尔判断，原样透传不解包、不误抛。
3. `ok: false` 错误优先级与兜底：`error.message` > 顶层 `message` > `ptilo-engine error on <method>`；`error` 为 `null` / 字符串 / 仅含 `code` / 空字符串；同时存在 `data` 时仍优先抛错。
4. 裸 JSON 透传：`null`、`true`、`false`、`0`、`42`、`string`、数组、空数组，以及仅含 `error` 字段但无 `ok: false` 的对象。
5. 非法 JSON 抛错格式：空串、纯空白、截断 JSON，以及超长输入截断到 `raw.slice(0, 160)` 并包含方法名。

## 涉及改动文件

- `nsh/workbench/Nsh60EnvelopeContract.test.ts`（新增，180 行）
- `nsh/migration/handoffs/20261229-r85_hel-nsh60-envelope-test.md`（新增）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待宿主环境复跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  /Users/glow/.nsh/bin/nsh test Nsh60EnvelopeContract.test.ts
  ```
- [ ] 无共享热点文件变更需求。
