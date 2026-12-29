---
id: 20261229-r88_hel-nsh48-adapter-test
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-29 07:50
---

## 摘要

承接 `20261229-r87_hel-nsh48-wire-adapter.md`，只读 `nsh/workbench/src/downloadStorageAdapter.ts`（531 行，零改动），新增纯单元测试 `nsh/workbench/Nsh48DownloadAdapter.test.ts`（564 行）。未修改任何源码、`App.tsx`、`vendor/` 或共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`），未写 `done_queue.jsonl`，未执行 `git commit`。

## 新增测试文件

### `nsh/workbench/Nsh48DownloadAdapter.test.ts`（564 行）

- 严格只使用 `import { expect, test } from "nsh/test";` 与相对导入 `./src/downloadStorageAdapter`，零 `node:*` 导入，无任何副作用。
- 覆盖 9 个 `test(...)` 用例组，完整校验 `downloadStorageAdapter.ts` 全部导出函数与边界条件：
  1. `createInitialStoragePanelState` & `isStoragePanelBusy`：默认空态、移动端覆写、`idle|ready|error` vs `loading|mutating` 忙态判定。
  2. `unwrapStorageEnvelope`：JSON 字符串/对象、`{ ok: true, data }`（含 `data: null`）、`{ ok: true, result }`、`data: undefined` 回退 `result`、裸载荷/数组、`{ ok: false, error }` 字符串与 `{ message }` 去空格、空白/缺省错误回退文案、非法 JSON 抛错。
  3. `normalizeDeliveryMode` & `normalizeRootKind`：合法枚举保留与非法/空值钳位默认。
  4. `normalizeDownloadRootEntry`：拒绝空/`null`/空白 `rootId`，`rootId` 与 `label` trim、`label` 空白回退 `rootId`、`location` 非字符串回退 `""`、`permissionOk` 仅严格 `false` 为 `false`。
  5. `normalizeDownloadRootsSnapshot`：JSON 字符串解包、`null`/数组/原始值返回 `null`、过滤无效 `roots`、过滤 `androidMediaStoreTargets` 中非字符串项、非数组 `roots` 与非对象 targets 回退为空。
  6. `normalizeNomediaEntry` & `normalizeNomediaEntries`：过滤空 `path`、`role` 回退 `"downloads"`、支持裸数组 / `{ entries }`（优先）/ `{ items }` / JSON 字符串包裹。
  7. `mapStorageStateToPanelProps`：无 `dispatch` 时 10 个回调全为 `undefined`；`overrides`（含 `true -> false`）覆写 `isAndroid`/`isNarrow`；有 `dispatch` 时逐一触发 10 个回调并断言派发 action 对象。
  8. `resolveStorageAction`：`loading`/`mutating` 双忙态返回 `noop("busy")`；全部 10 类 action 的精确 RPC 方法/参数/notice 映射；`activateRoot` 与 `verifySaf` 的 `rootId` trim、空值 `invalid_root_id`、`already_active`、`safPermissionOk` 覆写；`toggleNomedia` 的 `locked_nomedia`（优先）与 `invalid_path` 守卫。
  9. `reduceStoragePanelState`：5 态流转（`idle | loading | ready | mutating | error`）、忙态防重入（返回原引用）、`refresh_error`/`mutation_error` 保留上次 `snapshot` 与 `nomediaEntries`、`picker_cancel` 仅在 `mutating` 生效并清空 `error`、`mutation_success` 缺省保留 vs 显式替换（含 `null`）、不可变性。

## 实测与红线检查

- **已读规范与目录**：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`20261229-r87_hel-nsh48-wire-adapter.md`、`nsh/workbench/src/downloadStorageAdapter.ts`；已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
- **行数检查（`wc -l`）**：
  - `nsh/workbench/Nsh48DownloadAdapter.test.ts`：`564` 行
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行，零改动）
  - `nsh/workbench/src/downloadStorageAdapter.ts`：`531` 行（零改动）
- **导入检查**：
  - `grep -n "node:" Nsh48DownloadAdapter.test.ts` → `NONE`
  - `grep -n "import " Nsh48DownloadAdapter.test.ts` → 仅 `nsh/test` 与 `./src/downloadStorageAdapter`
- **红线 diff 检查**：
  - `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`src/downloadStorageAdapter.ts` 均无改动。
  - `git diff --name-only` 仅见仓库既有未触动的 `vendor/rossi` 子模块状态。
- **待宿主机复跑项（沙箱拦截 `~/.nsh`）**：
  - 执行 `/Users/glow/.nsh/bin/nsh test Nsh48DownloadAdapter.test.ts` 返回 `exit_code: 126`（`Operation not permitted` / `Access denied by sandbox: Gemini cannot read /Users/glow/.nsh/bin`）。
  - 请在宿主机 `nsh/workbench` 目录复跑：`~/.nsh/bin/nsh test Nsh48DownloadAdapter.test.ts`。

## 涉及改动文件

- `nsh/workbench/Nsh48DownloadAdapter.test.ts`（新增）
- `nsh/migration/handoffs/20261229-r88_hel-nsh48-adapter-test.md`（新增，本文件）
