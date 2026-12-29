---
id: 20261229-r78_hel-nsh48-storage-slice1
from: worker-r78-hel
to: coordinator
task: NSH-48
type: implementation-handoff
status: open
created: 2026-12-29 06:58
---

# V29-R78-HEL-NSH48-STORAGE-SLICE1

## 摘要

承接 `20261229-r77_hel-nsh48-storage-plan.md` 中的 **PR-1**（零风险、无共享热点冲突切片），已完成以下改动：

1. **消除 G1（`DownloadDeliveryMode` 枚举分叉）**：将 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` 中 `FreyaDownloadDeliveryMode` 从 camelCase（`"directVisible"` / `"privateWithOneWayPublish"`）对齐为 Rust `core/freya_download_core/src/roots.rs:24-30` 的 `#[serde(rename_all = "snake_case")]`（`"direct_visible"` / `"private_with_one_way_publish"`）。
2. **消除 G3（生产接口故障注入 props）**：从 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx` 移除 `simulateLocalError` 与 `simulateNetworkError` 及其分支逻辑。
3. **新增纯单测**：创建 `nsh/workbench/Nsh48StorageContract.test.ts`（`85` 行），含编译期枚举/props 契约校验及 `download_queue_adapter` 边界单测（已对照 `download_queue_adapter.ts` 源码核实每条断言）。

- **未触碰红线**：未修改 `FreyaSharedStore.test.tsx`（`git status` 显示的 `M` 为既有工作区改动，本轮未编辑）、`App.tsx`（`43` 行）、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
- **验证状态**：**待宿主复跑，不得标为 `VERIFIED`**——沙箱对 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`。

## 实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 备注 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截，待宿主复跑 `nsh test`） |
| `grep -rnE "directVisible\|privateWithOneWayPublish\|simulateLocalError\|simulateNetworkError" nsh/workbench/src/ nsh/workbench/*.test.ts nsh/workbench/*.test.tsx nsh/packages/venire-ui/src/` | `0` | 业务源码零残留；仅 `Nsh48StorageContract.test.ts:18-19` 编译期负向断言引用 `simulateLocalError` / `simulateNetworkError` |
| `wc -l nsh/workbench/src/App.tsx nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx nsh/workbench/Nsh48StorageContract.test.ts` | `0` | `App.tsx=43`、`ptilo_download_storage_panel.tsx=657`、`PtiloDownloadThumbnailAdapter.tsx=264`、`Nsh48StorageContract.test.ts=82`（修正后约 `85` 行），均远低于 `1,000` 行上限 |
| `git status --short -- nsh/packages/venire-ui/src/components/downloads/ nsh/workbench/Nsh48StorageContract.test.ts nsh/workbench/FreyaSharedStore.test.tsx nsh/workbench/src/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/` | `0` | `M PtiloDownloadThumbnailAdapter.tsx`、`M ptilo_download_storage_panel.tsx`、`?? Nsh48StorageContract.test.ts`（另有既有 `M FreyaSharedStore.test.tsx` 未动）；零共享热点改动 |

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`（修改：`directVisible` → `direct_visible`、`privateWithOneWayPublish` → `private_with_one_way_publish`）
- `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx`（修改：移除 `simulateLocalError` / `simulateNetworkError`）
- `nsh/workbench/Nsh48StorageContract.test.ts`（新建：PR-1 存储契约与 `download_queue_adapter` 纯单测）
- `nsh/migration/handoffs/20261229-r78_hel-nsh48-storage-slice1.md`（新建：本只追加 handoff）

## 需要对方处理的事项（待宿主复跑）

- [ ] 在具备 `~/.nsh` 的宿主机执行：
  - `nsh test nsh/workbench/Nsh48StorageContract.test.ts`
  - `nsh test nsh/workbench/PtiloMeDownloadQueue.test.tsx`
- [ ] 在具备 Rust 工具链的宿主机核对 `cargo test -p freya_download_core`（`DownloadDeliveryMode` serde 契约）。
- [ ] PR-2 起按 `20261229-r77_hel-nsh48-storage-plan.md` 顺序继续推进（拆分 `FreyaSharedStore.test.tsx`、收敛双份 `buildPtiloPathPreview`、接入 `sync.*` 与 `model.*`/`freya.*`）。
