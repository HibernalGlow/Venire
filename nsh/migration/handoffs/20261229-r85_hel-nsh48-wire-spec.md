---
id: 20261229-r85_hel-nsh48-wire-spec
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-29 07:38
---

## 摘要

已完成只读核对：`PtiloMePage.tsx`（424 行）接入 `ptilo_download_storage_panel.tsx`（654 行）的最小接线方案（精确 props、回调来源、状态机与单测清单）。本轮未修改任何源码、热点文件、`vendor/`、`App.tsx` 或 `done_queue.jsonl`，未执行 `git commit`。

承接基线：
- `nsh/migration/handoffs/20261229-r81_hel-nsh48-dl-panel-test.md`（宿主机已 `7/7 PASS`）
- Commit `f81ef5d30e1c87c97b35f8e89c92e8c33c973b21`（清除存储面板与瓷砖 141 个 TS 错误）

## 实测与红线检查

- **已读规范与源码**：`.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`、`PtiloMePage.tsx`、`ptilo_me_page_types.ts`、`ptilo_me_page_sections.tsx`、`ptilo_me_page_board.tsx`、`AppWorkspacePages.tsx`、`App.tsx`、`ptiloDownloadQueue.ts`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`ext/venire-ptilo-native/src/facades.rs`、`src/ptilo/catalog.gen.ts`。
- **Zeron 连接状态**：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
- **行数与红线核对**：
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行，本轮无需改动）
  - `nsh/workbench/pages/PtiloMePage.tsx`：`424` 行
  - `nsh/workbench/pages/ptilo_me_page_types.ts`：`134` 行
  - `nsh/workbench/pages/ptilo_me_page_sections.tsx`：`693` 行
  - `nsh/workbench/pages/ptilo_me_page_board.tsx`：`495` 行
  - `nsh/workbench/src/AppWorkspacePages.tsx`：`237` 行
  - `nsh/workbench/src/ptiloDownloadQueue.ts`：`113` 行
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`：`654` 行
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx`：`573` 行
- **热点/隔离检查**：未改动 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`，未执行 `git commit`。
- **NSH CLI 执行说明**：本轮为纯只读接线规范，未修改 TSX/Rust 源码与测试，未触发 `~/.nsh/bin/nsh`；`r81` 单测已由宿主机确认 `7/7 PASS`。

---

## 现状差距（关键结论）

1. **`PtiloMePage.tsx` 尚未挂载 `PtiloDownloadStoragePanel`**：当前 `PtiloMePage` 仅通过 `MeDownloadStatusAndAuthBanners`（`ptilo_me_page_sections.tsx`）和 `MeDownloadsWidget`（`ptilo_me_page_board.tsx`）消费下载队列摘要（`downloadTasks` / `downloadQueueView` / `downloadQueueError`），无存储域/根目录/nomedia props 或面板入口。
2. **`PtiloDownloadFacade` 尚未暴露存储域 RPC**：`ext/venire-ptilo-native/src/facades.rs:261-277` 当前仅有 2 个方法：
   - `booru_download_list()` → `booru_download.list`
   - `booru_download_resume(canonical_key)` → `booru_download.resume`
   而 `catalog.gen.ts:123-137` 已定义完整底层 RPC 契约（`download.roots.*`、`download.nomedia.*`、`download.migration.*`），需通过薄适配扩展 `PtiloDownloadFacade`（禁止 TSX 拼接 `~/.freya/` 路径或直写文件系统）。
3. **两套组件命名共存**：`downloads/` 目录下同时存在 `ptilo_download_storage_panel.tsx`（本规范目标，R81 已 `7/7 PASS`）与 `PtiloDownloadStorageAdapter.tsx`。最小接线直接引用 `ptilo_download_storage_panel.tsx`，不经 `venire-ui/src/index.ts`（避免碰共享热点）。

---

## 最小接线方案

### 1. 挂载位置与最小改动面

| 文件 | 改动职责 |
|---|---|
| `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（前置/Rust） | 扩展 `PtiloDownloadFacade`，暴露 `download.roots.*` 与 `download.nomedia.*`（及按需 `download.migration.*`） |
| `nsh/workbench/src/ptiloDownloadStorage.ts`（建议新增薄 RPC 客户端） | 参照 `ptiloDownloadQueue.ts` 封装 `fetchDownloadStorageSnapshot` 与各变更动作，统一解包 `{"ok":true,"data":...}` / `{"ok":false,"error":...}` |
| `nsh/workbench/pages/ptilo_me_page_types.ts` | 新增可选 `storagePanel?: PtiloDownloadStoragePanelProps`（或显式字段组，见下文） |
| `nsh/workbench/pages/PtiloMePage.tsx` | 仅在 `showAllWidgets()`（展开工作台）或显式 `storagePanel` 传入时渲染 `<PtiloDownloadStoragePanel {...props.storagePanel} isNarrow={isPhone()} />`，默认紧凑看板不增高 |
| `nsh/workbench/src/AppWorkspacePages.tsx` | 持有存储状态 signal 与回调，仅在 `selectedNav() === "me"` 且 `backendReady()` 时懒加载快照并传给 `PtiloMePage` |
| `nsh/workbench/App.tsx` | **零改动**（维持 437 行） |

> 注：把存储面板放在 `showAllWidgets()` 分支（或独立折叠抽屉/子卡片）可避免破坏默认桌面紧凑看板 `MeDesktopCompactBoard` 的 338dp 高度对齐。

### 2. 精确 Props 映射

直接透传 `PtiloDownloadStoragePanelProps`（来自 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`），避免在 `PtiloMePageProps` 复制 14 个零散字段。

在 `ptilo_me_page_types.ts` 增加单一可选字段：

```ts
readonly storagePanel?: PtiloDownloadStoragePanelProps;
```

各字段来源与默认值：

| Prop | 类型 | 必填 | 来源 / 默认值 |
|---|---|---|---|
| `snapshot` | `FreyaDownloadRootsSnapshot \| null` | 否 | `download.roots.get` 返回并经薄适配归一化；未加载时为 `null` |
| `nomediaEntries` | `readonly FreyaNomediaEntry[]` | 否 | `download.nomedia.list` 返回；未加载时为 `[]` |
| `loading` | `boolean` | 否 | 初始/刷新请求进行中为 `true`，完成/失败后置 `false` |
| `mutating` | `boolean` | 否 | 任一写操作（切换模式、切根、SAF 校验、nomedia 切换）进行中为 `true`；面板内所有操作按钮据此禁用 |
| `isAndroid` | `boolean` | 否 | 宿主 `platform() === "android"` |
| `isNarrow` | `boolean` | 否 | `PtiloMePageInner` 传入 `isPhone()` |
| `error` | `string \| null` | 否 | 最近一次 RPC 失败的可读错误文案；新操作开始时清空 |
| `statusNotice` | `string \| null` | 否 | 最近一次写操作成功的简短提示（如「已切换下载根目录」）；新操作开始时清空 |

`FreyaDownloadRootsSnapshot` 字段契约（已与 `ptilo_download_storage_panel.tsx` 对齐）：
- `deliveryMode`: `"direct_visible" | "private_with_one_way_publish"`
- `androidUnifiedDownloads`: `boolean`
- `androidMediaStoreTargets`: `Readonly<Record<string, string>>`（key 已知映射：`image`→图片、`video`→视频、`document`→文档/其他）
- `roots`: `readonly FreyaDownloadRootEntry[]`（`rootId`, `label`, `kind`, `location`, `isActive`, `permissionOk`）

`FreyaNomediaEntry` 字段契约：
- `role`: `string`（已知映射：`app_data` / `downloads` / `models` / `cache`，其余透传）
- `path`: `string`
- `hasNomedia`: `boolean`
- `locked`: `boolean`（`true` 时面板锁定只读，不触发 `onToggleNomedia`）

### 3. 精确回调来源与 RPC 映射

基于 `nsh/workbench/src/ptilo/catalog.gen.ts:123-137` 与 `ext/venire-ptilo-native/src/facades.rs` 约定：

| 回调 Prop | 签名 | 目标 RPC（`catalog.gen.ts`） | 参数载荷 | 备注 |
|---|---|---|---|---|
| `onRefresh` | `() => void` | `download.roots.get` + `download.nomedia.list` | `{}` / `{}` | 并行拉取两份数据，任一失败写入 `error` |
| `onChangeDeliveryMode` | `(mode: FreyaDownloadDeliveryMode) => void` | `download.roots.set_delivery_mode` | `{ mode }` | 成功后刷新 `roots.get` 并设 `statusNotice` |
| `onChangeAndroidUnified` | `(unified: boolean) => void` | `download.roots.set_android_unified` | `{ unified }` | 成功后刷新 `roots.get` |
| `onCreateUnifiedDirectory` | `() => void` | `download.roots.set_android_unified`（或宿主补充 `ensure` 方法） | `{ unified: true }` | 仅 Android / 存在 `androidMediaStoreTargets` 时可见；当前 `catalog.gen.ts` 无独立 `create_unified_dir` RPC，需总控确认是否复用或新增 |
| `onActivateRoot` | `(root: FreyaDownloadRootEntry) => void` | `download.roots.set_active` | `{ rootId: root.rootId }` | 成功后刷新 `roots.get` 与 `nomedia.list` |
| `onVerifySaf` | `(root: FreyaDownloadRootEntry) => void` | `download.roots.update_health` | `{ rootId: root.rootId, permissionOk }` | `permissionOk` 须由 Android 宿主实测 SAF 授权状态后传入 |
| `onPickDesktopRoot` | `() => void` | 桌面系统目录选择器 → `download.roots.register` | `{ rootId, location, kind: "fsPath", permissionOk: true, setActive: true }` | 仅 `!isAndroid` 时显示；取消选择则静默返回，不置 `error` |
| `onPickSafRoot` | `() => void` | Android SAF 选择器 → `download.roots.register` | `{ rootId, location: treeUri, kind: "androidSafTree", permissionOk: true, setActive: true }` | 仅 `isAndroid` 时显示；取消选择则静默返回 |
| `onOpenMigrationWizard` | `() => void` | 打开迁移向导（向导内调 `download.migration.plan` / `download.migration.execute`） | `{ targetRootId, deleteSourceAfterVerify, resumeFromCheckpoint }` | 当前最小接线仅需触发打开动作；无可用目标根目录时可使用已有导出组件 `Tree__PtiloDownloadStoragePanelState__openMigrationWizard` 提示 |
| `onToggleNomedia` | `(entry: FreyaNomediaEntry, hidden: boolean) => void` | `download.nomedia.set` | `{ path: entry.path, hidden, force: false }` | `entry.locked === true` 时瓷砖不触发；成功后刷新 `nomedia.list` |

**未就绪时的安全降级**：在 `PtiloDownloadFacade` 尚未合入上述 `download.roots.*` / `download.nomedia.*` 方法前，禁止在 TSX 中直接调用 `catalog.gen.ts` 或伪造本地状态；`AppWorkspacePages` 不传 `storagePanel`（或仅传 `error` / `loading: false`），`PtiloMePage` 保持现有行为零回退。

### 4. 状态机设计（`AppWorkspacePages` / `ptiloDownloadStorage.ts`）

状态集合（最小 5 态，单向流转）：

```ts
type StoragePanelPhase = "idle" | "loading" | "ready" | "mutating" | "error";
```

| 当前态 | 触发事件 | 条件 | 目标态 | 副作用 |
|---|---|---|---|---|
| `idle` | 进入 `me` 页且 `backendReady()` | `!requested` | `loading` | 置 `requested=true`，并行调用 `roots.get` + `nomedia.list`；清空 `error` |
| `loading` | 全部成功 | — | `ready` | 写入 `snapshot` + `nomediaEntries`，`loading=false` |
| `loading` | 任一失败 | — | `error` | 保留旧 `snapshot`（若有），写 `error`，`loading=false` |
| `ready` / `error` | `onRefresh()` | `!mutating && !loading` | `loading` | 清空 `error` / `statusNotice`，重拉 `roots.get` + `nomedia.list` |
| `ready` | 任一写回调触发 | `!mutating && !loading` | `mutating` | 清空 `error` / `statusNotice`，置 `mutating=true`，调用对应写 RPC |
| `mutating` | 写 RPC 成功 | — | `ready` | 设 `statusNotice`，刷新受影响快照（`roots.get` 和/或 `nomedia.list`），置 `mutating=false` |
| `mutating` | 写 RPC 失败 | — | `error` | 保留上次有效 `snapshot`，写 `error`，置 `mutating=false` |
| `mutating` | 系统选择器用户取消 | — | `ready` | 不调 RPC、不写 `error`，直接置 `mutating=false` |

**并发保护**：
- `loading` 或 `mutating` 期间忽略重复的写回调与刷新请求（面板层已有 `if (!isBusy())` / `if (!isMutating())` 双重门禁）。
- 若 `me` 页切走后再返回，允许通过 `onRefresh` 手动刷新；无需轮询定时器。
- 若 Rust 侧返回 `ok: false`，统一提取 `error.message`（或字符串 `error`）落入 `error` state，禁止吞错。

### 5. 待补单测清单

在 `f81ef5d3` + `r81`（`DownloadStoragePanel.test.tsx` 7/7 PASS）基础上，接线实施后建议补以下最小单测（不改动现有 `DownloadStoragePanel.test.tsx`）：

1. **`ptiloDownloadStorage.test.ts`（薄 RPC 解包与状态机）**
   - `download.roots.get` 合法信封 / 裸对象 / `ok:false` 错误信封解包
   - `download.nomedia.list` 空数组 / 含 `locked: true` 项解包
   - 写操作（`set_delivery_mode`、`set_active`、`nomedia.set`）在 `mutating` 期间防重入
   - 写操作失败时保留上次有效 `snapshot` 并写入 `error`
   - 桌面/SAF 选择器取消时回到 `ready` 且 `error === null`
2. **`PtiloMePageStorageWire.test.tsx`（页面级最小接线契约）**
   - 未传 `storagePanel` 时 `PtiloMePage` 正常渲染，不挂载存储面板（零回归）
   - `showAllWidgets: false`（默认紧凑看板）时不破坏 `MeDesktopCompactBoard` 布局
   - `showAllWidgets: true` 且传入 `storagePanel` 时正确透传 `isNarrow: isPhone()` 与全部回调
   - `locked: true` 的 `.nomedia` 条目与 `mutating: true` 时面板不误触写回调
3. **Rust 侧 Facade 单测（`ext/venire-ptilo-native/src/facades.rs`）**
   - `download.roots.*`、`download.nomedia.*` 参数编码与空/非法参数拦截（`INVALID_ARGUMENT`）
   - 信封归一化（`normalize_rpc_envelope`）对裸对象与已包装信封保持一致

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r85_hel-nsh48-wire-spec.md`（新增，本文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 总控确认 `onCreateUnifiedDirectory` 是否新增独立 RPC 或复用 `download.roots.set_android_unified({ unified: true })`。
- [ ] Rust 侧在 `ext/venire-ptilo-native/src/facades.rs` 按需补齐 `PtiloDownloadFacade` 的 `download.roots.*` 与 `download.nomedia.*` 方法（建议独立提交）。
- [ ] 前端侧按本规范新增 `ptiloDownloadStorage.ts` 并在 `ptilo_me_page_types.ts` / `PtiloMePage.tsx` / `AppWorkspacePages.tsx` 最小接线（无需碰 `App.tsx` 与 `venire-ui/src/index.ts`）。
