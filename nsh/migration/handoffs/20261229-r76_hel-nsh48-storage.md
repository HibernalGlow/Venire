---
id: 20261229-r76_hel-nsh48-storage
from: worker-r76-hel
to: coordinator
task: NSH-48
type: audit-handoff
status: open
created: 2026-12-29 04:12
---

# V29-R76-HEL-NSH48-STORAGE-AUDIT

## 摘要

以只读方式完成 `NSH-48`（下载、同步与 Freya 存储统一后端接入 NSH）的阶段性复核，覆盖 `PtiloMeDownloadQueue.test.tsx`、`download_queue_adapter.ts`、`ptiloDownloadQueue.ts`、`freyaSharedStore*.ts` 四分片、`syncCompat.ts` 及剩余存储/同步缺口。未修改任何业务源码、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`
  - 状态：`To Do`；优先级：`medium`；前置依赖：`NSH-44`
  - AC #1–#3 仍均未勾选 `[ ]`。
- **行数约束核对（`AGENTS.md`）**：
  - `nsh/workbench/src/App.tsx`: `43` 行（<=600）
  - `nsh/workbench/src/freyaSharedStore.ts`: `558` 行（<=600）
  - `nsh/workbench/src/freyaSharedStoreHelpers.ts`: `545` 行（<=600）
  - `nsh/workbench/src/freyaSharedStorePersistence.ts`: `575` 行（<=600）
  - `nsh/workbench/src/freyaSharedStoreTypes.ts`: `165` 行
  - `nsh/workbench/PtiloMeDownloadQueue.test.tsx`: `134` 行
  - `nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts`: `236` 行
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（只读审计任务，无 UI 改动）。
- **验证状态**：**不得标为 `VERIFIED`**——宿主机已报告 `PtiloMeDownloadQueue.test.tsx` `3/3 PASS`，但本沙箱访问 `/Users/glow/.nsh/bin/nsh` 受限（退出码 `126`），未能独立复跑 `nsh test`。

## 一、命令、退出码与结果

| 命令 | 退出码 | 结果 / 备注 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `ls -la /Users/glow/.nsh/bin 2>&1; nsh test nsh/workbench/PtiloMeDownloadQueue.test.tsx 2>&1 \|\| /Users/glow/.nsh/bin/nsh test nsh/workbench/PtiloMeDownloadQueue.test.tsx 2>&1` | `126` | 阻塞：`Operation not permitted`（沙箱未开放 `/Users/glow/.nsh/bin`），待宿主复跑 |
| `wc -l nsh/workbench/src/freyaSharedStore*.ts nsh/workbench/PtiloMeDownloadQueue.test.tsx nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts nsh/workbench/src/App.tsx` | `0` | 全部分片 <=575 行，`App.tsx` 为 43 行 |
| `ls -1 core/ \| grep -E "freya\|venire"` | `0` | 六大目标 crate（`freya_core`、`freya_download_core`、`venire_source_core`、`venire_sync_core`、`venire_translation_core`、`venire_model_runtime`）及 `venire_state_core` 均在 `core/` |
| `grep -nE '^  "(model\|freya)\.' nsh/workbench/src/ptilo/catalog.gen.ts` | `0` | 输出 `NONE`（仍缺 `model.*` 与 `freya.*` RPC） |
| `grep -nE "buildPtiloPathPreview\|simulateLocalError\|simulateNetworkError\|directVisible\|privateWithOneWayPublish" nsh/packages/venire-ui/src/components/downloads/*.tsx` | `0` | 命中 r56 既有 P0/P1 缺口（详见下文第三节） |
| `grep -nE "ptiloDownloadQueue\|fetchLiveDownloadQueue\|retryFailedDownloadTasks\|download_queue_adapter" nsh/workbench/src/*.ts nsh/workbench/src/*.tsx nsh/packages/venire-ui/src/components/me/*.tsx` | `0` | `ptiloDownloadQueue.ts` 已在 `AppWorkspacePages.tsx:21-24,71,84` 接线 |
| `git status --short -- flutter vendor nsh/workbench/src/freyaSharedStore*.ts nsh/workbench/PtiloMeDownloadQueue.test.tsx` | `0` | 仅既有子模块状态 `? vendor/ptilo`、` m vendor/rossi`，审计目标零改动 |

## 二、`PtiloMeDownloadQueue.test.tsx` 与 `freyaSharedStore*.ts` 复核结论

### 1. `PtiloMeDownloadQueue.test.tsx`（134L，宿主机 `3/3 PASS`）
- 覆盖 `download_queue_adapter.ts` 的 3 条纯函数路径：
  1. `normalizeDownloadStatus` 状态归一化（`queued`/`pending`/`running`/`downloading`/`paused`/`completed`/`succeeded`/`failed`/`error`/`cancelled`/`unknown`）。
  2. `projectVenireDownloadQueue`（`venire_state_core::DownloadQueueView`）：空态、运行/失败/完成/取消混排、progress `[0,1]` clamp、空 `task_id` 过滤。
  3. `projectFreyaDownloadList`（`booru_download.list`）：记录映射、错误消息保留、空 `canonicalKey` 过滤与 `summarizeDownloadTasks` 回退进度计算。
- **进展确认**：相比 r56，`ptiloDownloadQueue.ts` 现已通过 `PtiloDownloadFacade.booruDownloadList` / `booruDownloadResume` 接入 `AppWorkspacePages.tsx`（`71`、`84` 行），零 TSX 文件系统直写。
- **剩余测试覆盖缺口**：未覆盖 `ptiloDownloadQueue.ts` 的 `parseDownloadQueuePayload`（envelope `{ ok, data, result }` 解包与异常分支）、`fetchLiveDownloadQueue` 失败降级、`retryFailedDownloadTasks` 顺序重试；也未覆盖 `normalizeDownloadStatus("done" | "in_progress")` 与 `overall_progress > 1` 百分比分支。

### 2. `freyaSharedStore*.ts`（4 分片，共 1,843L）
- 拆分清晰，职责边界明确：
  - `freyaSharedStore.ts`（558L）：响应式信号、主题种子优先级、桌面/移动端 Dock & TopBar 解析、启动 Tab 解析与持久化组合。
  - `freyaSharedStoreTypes.ts`（165L）：契约接口与 `DEFAULT_ADAPTER`。
  - `freyaSharedStoreHelpers.ts`（545L）：纯函数解析、KV 扁平化、工作区权限过滤、Schema v1 导入迁移。
  - `freyaSharedStorePersistence.ts`（575L）：KV 读取器、卡片读者、`hydrate`、写回 setter、会话持久化、customizers 导出/导入。
- **单一真源与安全边界合规**：读写全部经 `FreyaBackendAdapter` 走 `settings.export(false)` / `settings.set` / `workspace.*` RPC，`ptiloAccount` 在 `applySnapshot`、`flattenKv`、`parseCustomizersImportPayload` 三处均无条件剥离；`FREYA_PTILO_DEFAULTS` 仅作离线/缺失键回退。
- **轻量风险提示**：
  - `setShapeConfig` 与 `setCardDensityConfig` 使用 `Promise.all(writes)` 并发写入多键，若单键失败无回滚，内存信号可能与后端短时不一致。
  - `switchActiveWorkspace` 对 `saveSession` / `switchWorkspace` / `fetchWorkspaceSession` 失败采用静默 `catch` 回退，适合容错但后续可补齐诊断日志或错误提示。

## 三、NSH-48 剩余同步与存储缺口清单

1. **`catalog.gen.ts` 缺命名空间（P0）**：
   - `model.*`（对接 `core/venire_model_runtime::ModelStore`）与 `freya.*`（`freya.status` / `freya.storage_capabilities`）仍为 `0` 个方法，导致 AC #3 与根目录健康检查无法经 RPC 驱动。
2. **`nsh/packages/venire-ui/src/components/downloads/` 既有缺口未清（P0/P1，与 r56 一致）**：
   - `PtiloDownloadPathPlannerAdapter.tsx:138-139,215` 与 `ptilo_download_path_planner_card.tsx:56,315` 仍保留双份 `buildPtiloPathPreview` TSX 侧路径拼接。
   - `PtiloDownloadThumbnailAdapter.tsx:50-51,150-157` 生产接口仍暴露 `simulateLocalError` / `simulateNetworkError`。
   - `ptilo_download_storage_panel.tsx:16-17,225,231,238,246` 仍使用 camelCase `"directVisible"` / `"privateWithOneWayPublish"`，与 Rust `freya_download_core` snake_case 不一致。
3. **同步层（`syncCompat.ts`）**：
   - 已具备纯三路合并 `mergeSyncSnapshotsCompat`（保留未知字段、防空远端覆盖本地、剥离敏感凭据）与 `validateSingleFreyaDataRoot`（约束 `~/.freya/` 单一数据根）。
   - 下一步仍需将 `ptilo_sync_settings_pane.tsx` 与 `sync.*` RPC（`sync.config.save` / `sync.test` / `sync.status` / `sync.now`）完整串联。
4. **验证待办**：
   - 待宿主环境复跑 `nsh test nsh/workbench/PtiloMeDownloadQueue.test.tsx` 与 6 个目标 Rust crate 的 `cargo test`。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r76_hel-nsh48-storage.md`（新建只追加交接报告）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 `~/.nsh` 与 Rust 工具链的宿主机复跑 `PtiloMeDownloadQueue.test.tsx` 与 `core/` 六大 crate 单测，补齐证据前保持 `NSH-48` 非 `VERIFIED`。
- [ ] `coordinator` 安排清理 `downloads/` 下双份 `buildPtiloPathPreview`、`simulate*Error` props 及 camelCase 枚举分叉。
- [ ] 后续在 `ptilo-engine` / `catalog.gen.ts` 补齐 `model.*` 与 `freya.*` RPC，并为 `ptiloDownloadQueue.ts` 增补 envelope 解包与重试单测。
