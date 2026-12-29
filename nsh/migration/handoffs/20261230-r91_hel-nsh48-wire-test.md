---
id: 20261230-r91_hel-nsh48-wire-test
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-30
---

## 摘要

承接 `20261229-r89_hel-nsh48-wire-verify.md`，已完成对 `nsh/workbench/src/downloadStorageAdapter.ts`、`nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` 与 `ptilo_download_storage_tiles.tsx` 的只读契约核对，并新增纯契约与往返单测 `nsh/workbench/Nsh48WireVerify.test.ts`（492 行，零 `node:*` 导入，仅用 `nsh/test` `test`/`expect`）。未修改任何源码、未触碰 `vendor/` 或共享热点文件（`theme.json`/`venire-ui/src/index.ts`/`ledger/`）、未写 `done_queue.jsonl`、未执行 `git commit`。

## 只读契约核对结论

- **导出类型对齐**：`downloadStorageAdapter.ts` 仅通过 `import type` 引用 `ptilo_download_storage_panel.tsx`（`FreyaDownloadDeliveryMode`、`FreyaDownloadRootsSnapshot`、`PtiloDownloadStoragePanelProps`）与 `ptilo_download_storage_tiles.tsx`（`FreyaDownloadRootEntry`、`FreyaDownloadRootKind`、`FreyaNomediaEntry`），零运行时依赖。
- **`PtiloDownloadStoragePanelProps` 键集合对齐**：18/18 键（8 个状态字段 + 10 个可选回调）完全一致；未传 `dispatch` 时仅产出 8 个状态字段。
- **数据模型对齐**：`FreyaDownloadRootsSnapshot`（4/4）、`FreyaDownloadRootEntry`（6/6）、`FreyaNomediaEntry`（4/4）与对应 `normalize*` 函数完全一致。
- **边界与守卫核对**：`isAndroid` / `isNarrow` 覆盖使用 `??`（允许 `false` 覆盖 `true`）；`isStoragePanelBusy` 覆盖 `loading`/`mutating`；`activateRoot`（空 ID / 已激活）、`verifySaf`（空 ID）、`toggleNomedia`（`locked` / 空路径）均有显式 `noop` 守卫。

## 新增单测覆盖（`nsh/workbench/Nsh48WireVerify.test.ts`）

与现有 `src/downloadStorageAdapter.test.ts` 互补，聚焦跨文件类型契约与端到端回调往返：

1. **编译期 + 运行期 18/18 键对称校验**：`PanelPropsKeysMatch` 类型级双向 `Exclude` 断言、`FreyaDownloadDeliveryMode` / `FreyaDownloadRootKind` 联合值校验、`download.roots.register` RPC 形状校验、有无 `dispatch` 时的输出键集合断言。
2. **布尔 override 优先级**：验证 `isAndroid: false`、`isNarrow: false` 通过 `??` 正确覆盖状态中的 `true`。
3. **Normalizer 契约与容错**：`normalizeDeliveryMode` / `normalizeRootKind` 回退、`normalizeDownloadRootEntry` 空白 `rootId` 过滤与 `permissionOk: false` 保留、`normalizeNomediaEntry` / `normalizeNomediaEntries` 的 `result.items` 与空对象容错、`normalizeDownloadRootsSnapshot` 非法数组/非对象字段兜底。
4. **10 回调全量往返接线**：将 `mapStorageStateToPanelProps` 生成的全部 10 个回调经 `dispatch` 接入 `resolveStorageAction`，断言每一项产出准确的 `rpc` / `host_picker` / `open_migration_wizard` 描述符及 `notice`。
5. **Busy 与非法入参守卫**：覆盖 5 种 `StoragePanelPhase` 的 `isStoragePanelBusy` 返回值、busy 态阻断 `pickDesktopRoot`/`openMigrationWizard`，以及 `invalid_root_id` / `invalid_path` noop 原因。
6. **Reducer 边界状态**：`picker_cancel` 非 `mutating` 态返回原引用、重复 `refresh_start` 忽略、`refresh_error` 保留既有 `snapshot`/`nomediaEntries`、`mutation_success` 显式传 `snapshot: null` 时清空。

## 红线与验证状态

- **已读规范与目录**：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`20261229-r89_hel-nsh48-wire-verify.md`、`downloadStorageAdapter.ts`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`src/downloadStorageAdapter.test.ts`、`Nsh48StorageContract.test.ts`；已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **`node:*` 导入检查**：`grep -nE 'from\s+["\x27]node:|require\s*\(\s*["\x27]node:' Nsh48WireVerify.test.ts` 输出 `NO_NODE_IMPORTS`。
- **行数检查**：
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行，零改动）
  - `nsh/workbench/Nsh48WireVerify.test.ts`：`492` 行
- **测试运行情况**：在沙箱执行 `/Users/glow/.nsh/bin/nsh test Nsh48WireVerify.test.ts` 返回 `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（exit 126）。请在宿主机 `nsh/workbench` 目录复跑：`~/.nsh/bin/nsh test Nsh48WireVerify.test.ts`。

## 涉及改动文件

- `nsh/workbench/Nsh48WireVerify.test.ts`（新增，492 行）
- `nsh/migration/handoffs/20261230-r91_hel-nsh48-wire-test.md`（新增，本文件）
