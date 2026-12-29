---
id: 20261229-r87_hel-nsh44-crux-test
from: hel-r87
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2026-12-29 07:47
---

## 摘要

已承接 `20261229-r85_hel-nsh44-crux-audit.md`，在不修改任何源码、不碰 `vendor/` 与共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，新增纯契约单测 `nsh/workbench/Nsh44CruxStateContract.test.ts`（`424` 行，零 `node:*` 导入，仅使用 `nsh/test` `test`/`expect` 与无原生依赖的 `download_queue_adapter.ts`）。锁定 `Revisioned<VenireViewModel>` 状态快照字段（含新发现的 `reader_progress` 9 键 vs 旧 8 键漂移）、`VenireEvent` / `HostOperation` / `StateCommand` / `StateFacade` 事件与响应信封序列化、以及 `download_queue_adapter` 只读回退与数值钳位边界。未执行 `git commit`，未写入 `done_queue.jsonl`。

## 实测与验收证据

- **规则与技能核对**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`20261229-r85_hel-nsh44-crux-audit.md`，并对照 `core/venire_state_core/src/app.rs`、`core/venire_state_core/src/effect.rs`、`nsh/workbench/ext/venire-state-nshm/src/lib.rs`、`nsh/workbench/StateNshmPoc.test.tsx`、`nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts` 与 `nsh/workbench/Nsh48StorageContract.test.ts`。
- **`App.tsx` 与新增文件行数**：
  - `nsh/workbench/App.tsx`：`437` 行（符合 `<= 600` 行目标红线）。
  - `nsh/workbench/Nsh44CruxStateContract.test.ts`：`424` 行（符合 `<= 1000` 行上限）。
- **零 `node:*` / 零原生依赖核查**：
  - `import` 仅含 `import { expect, test } from "nsh/test"` 与 `../packages/venire-ui/src/components/me/download_queue_adapter`（纯函数与类型，无 `venire-state-nshm` / `venire-ptilo-native` 运行时加载，无 `.describe.lock` 竞争）。
  - `grep -nE 'node:' nsh/workbench/Nsh44CruxStateContract.test.ts` 仅命中第 16 行注释说明，零真实 `node:*` 导入。
- **Zeron CLI 连接检查**：
  - 命令：`timeout 5 /Users/glow/.local/zeron-cli/zeron status`（exit code `0`）
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **沙箱拦截与待宿主复跑项**：
  - 沙箱对 `/Users/glow/.nsh/bin` 返回 `Operation not permitted`，`/bin/sh: nsh: command not found`；未修改环境、未绕过沙箱。
  - 请在宿主终端复跑：`cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r87-nsh44 nsh test --offline Nsh44CruxStateContract.test.ts`
- **4-Panel Parity / Motion Filmstrip**：`N/A`（纯 TS 契约单测，无 UI 改动）。

## 单测覆盖清单（5 个 `test` 用例）

1. **`Revisioned<VenireViewModel>` snapshot schema locks keys and excludes UI transients**：锁定根信封 `["data", "revision"]`、非负整数 `revision`、当前 `app.rs` 的 9 域键（含 `reader_progress`）并显式记录与旧 8 键测试的差异；禁止泄漏 `items` / `waterfall` / `hover` / `popover` / `scroll` / `draft_input`。
2. **`VenireEvent` serde tagged envelope round-trips cleanly across core domains**：锁定 `#[serde(tag = "domain", content = "payload", rename_all = "snake_case")]` 在 `account_sync`、`library_guard`、`download`、`novel_progress`、`reader_progress`、`artist_workspace` 六个域的 JSON 往返保真。
3. **`HostOperation`, `StateCommand`, and facade response envelopes enforce snake_case contract**：锁定 12 个 `HostOperation` `op`、5 个 `StateCommand` `kind`、`SubscribeResult` 无变更时省略 `view_model`、以及错误 `DispatchResult`（`ok: false` / `changed: false` / `revision` 不变 / 无 `effects`）的原子性契约。
4. **`download_queue_adapter` mirrors `VenireDownloadStatus` and clamps numeric fields**：锁定 6 个 `VenireDownloadStatus` 枚举归一化（`cancelled` 与未知态返回 `null`）、空白 ID 过滤、`completed` 强制 `progress: 1`、字节取整与负数/`NaN`/`Infinity` 安全钳位。
5. **read-only queue projection falls back cleanly on null, empty, and malformed inputs**：锁定 `projectVenireDownloadQueue(null | undefined | malformed)` 与 `projectFreyaDownloadList(null)` 的空只读回退、`overall_progress > 1` 钳位至 `100`、`NaN` 回退任务均值、`[0,1]` 比例换算整型百分比。

## 关键发现（只读观察，未改源码）

- **契约漂移提示（`reader_progress`）**：`core/venire_state_core/src/app.rs` 中 `VenireViewModel` 已新增 `#[serde(default)] pub reader_progress: crate::reader_source::ReaderProgressView`（共 `9` 个顶层键），而 `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 内的 Rust 单测与 `nsh/workbench/StateNshmPoc.test.tsx` 仍断言旧的 `8` 键集合（缺少 `"reader_progress"`）。后续在宿主复跑 `StateNshmPoc.test.tsx` / `venire-state-nshm` 单测时需同步更新该断言集合。

## 涉及改动文件

- `nsh/workbench/Nsh44CruxStateContract.test.ts`（新增纯契约单测，`424` 行）
- `nsh/migration/handoffs/20261229-r87_hel-nsh44-crux-test.md`（新增本交接记录）

## 需要对方处理的事项

- [ ] 在宿主终端复跑 `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r87-nsh44 nsh test --offline Nsh44CruxStateContract.test.ts`，确认 `5/5` 退出码 `0`。
- [ ] 同步核查 `ext/venire-state-nshm/src/lib.rs` 单测与 `StateNshmPoc.test.tsx` 对 `reader_progress` 的 9 键断言漂移。
