# Handoff: [V29-R243T-HEL-VERIFY-NSH110] Crux 书架工作台域只读静态盘点

- **Task ID**: `NSH-110`（`backlog/tasks/nsh-110 - Crux-书架工作台域-文件夹管理-历史洞察-便携导入导出与上下文菜单引擎.md`）
- **Status / Ordinal / Milestone / Deps**: `Done` / `110000` / `m-2` / `NSH-108`, `NSH-109`
- **From**: `hel-verify-nsh110`
- **To**: `coordinator`
- **Timestamp**: `2027-01-01 19:49 -08:00`
- **Unique Marker**: `[V29-R243T-HEL-VERIFY-NSH110]`
- **Verdict**: `READONLY_AUDIT_COMPLETE / BACKEND_WIRED_UI_MISSING`（**不得标为 `VERIFIED`**）
- **Edit Boundary**: 纯只读静态盘点 + 仅新增本独立交接文件；未修改任何源码、任务卡、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`app.rs`、`lib.rs`、`effect.rs` 等）；未执行任何 Cargo/nsh 构建或截图采样。

## 1. 环境与磁盘约束实测（只读）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h / /Users/glow` | `0` | `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` total / `427Gi` used / **`5.8Gi` avail (`99%`)** |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Auth: signed in`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `vendor/rossi` HEAD | `git -C vendor/rossi log -1 --format="%ci %h %d %s"` | `0` | `2027-01-01 21:18:24 +0800 45507647 (HEAD -> venire, origin/venire) chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm` |
| 关键文件行数 | `wc -l ...` | `0` | `App.tsx`: **711**（超出 `AGENTS.md` `<= 600` 行上限，需单独拆分提醒）；`rossi_shelf.rs`: **764**；`nshm/src/rossi.rs`: **467**；`RossiBookshelfPage.tsx`: **404**；`rossiCruxBridge.ts`: **708** |
| 工作区状态 | `git status --short -- core/venire_state_core/src/domain/rossi_shelf.rs nsh/workbench/src/rossiCruxBridge.ts nsh/workbench/pages/rossi/RossiBookshelfPage.tsx nsh/workbench/ext/venire-state-nshm/src/rossi.rs` | `0` | 全部干净（无未提交改动） |

> 本机可用空间仅 `5.8Gi`（`99%`），严格遵守本轮任务禁令：**未运行 Cargo 构建、`nsh test` 或截图采样 / `compare_parity.py`**，因此本轮无新原图、无四联图、无 `MAE`/`Match(<=12)` 实测值。

## 2. 逐项静态盘点：Dart 原版 / OpenSpec vs Rust Core / nshm / NSH UI

### 2.1 原版 Dart 源码存在性与体量（`vendor/rossi` @ `45507647`）
NSH-110 卡片列出的 18 个原版 Dart 文件**全部存在**，无缺失：
- **文件夹与关联服务**：`comic_folder_service.dart` (635 行)、`comic_link_service.dart` (407 行)、`folder_cover_service.dart` (95 行)
- **历史洞察聚合**：`history_insights.dart` (384 行)、`heatmap_buckets.dart` (39 行)、`history_week_heatline.dart` (65 行)、`history_insight_activity.dart` (69 行)
- **查询与时间线**：`shelf_library_query.dart` (320 行)、`shelf_timeline.dart` (96 行)
- **便携导入导出**：`bookmark_library_portable.dart` (332 行)、`history_library_portable.dart` (451 行)
- **本地导入/导出/编辑**：`import_comic.dart` (852 行)、`local_comic_import.dart` (446 行)、`local_comic_scanner.dart` (379 行)、`export_comic.dart` (874 行)、`comic_edit_service.dart` (751 行)、`comic_edit_document.dart` (562 行)
- **上下文菜单解析器**：`context_menu_resolver.dart` (396 行)

### 2.2 OpenSpec 规格与现有截图基线
- `backlog/docs/specs/` 共 13 份规格已核对：`doc-7` (`navigation.md`) 要求顶层工作区保活切换、紧凑布局 `topBarHideOnScroll`/`bottomBarHideOnScroll`；`doc-12` (`shared-data.md`) 要求 `.freya/projects/{venire,rossi,ptilo}` 隔离。目前无专门针对 `bookshelf` / `context_menu` / `history_insights` 的独立 OpenSpec 规格文件，语义以原版 Dart 源码与 `NSH-110` 卡片为准。
- 现有截图（`nsh/migration/screenshots/`）：检索 `*shelf*` 为 **0** 张；检索 `*history*` 有 Ptilo 基线 `flutter_latest/ptilo/{desktop,mobile}/library-history.png` 与 `library-recommendHistory.png`（非 Rossi 书架专属原图）。

### 2.3 Rust Core 与 `nshm` 下沉边界（现状）

| 能力域 | Rust Core (`core/venire_state_core/src/domain/rossi_shelf.rs`, 764 行) | HostOperation 接线 (`src/app/rossi_shelf.rs` + `src/effect.rs:73-98`) | `nshm` 薄适配 (`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`, 467 行) | NSH TS 桥接 (`nsh/workbench/src/rossiCruxBridge.ts`) | NSH 真实 UI 消费点 |
| --- | --- | --- | --- | --- | --- |
| 1. 文件夹与关联管理 | ✅ 已有 `ShelfFolderSummary`、`HydrateFolders` / `CreateFolder` / `RenameFolder` / `DeleteFolder` / `LinkComicToFolder` / `UnlinkComicFromFolder`；⚠️ **缺** `sort_order` 重排事件、**缺** `folder_cover_service` 多图封面解析 | ✅ `PersistRossiFolderOp` (`create`/`rename`/`delete`)、`PersistRossiFolderLink` (`linked: bool`) | —（走 `StateFacade::dispatch`） | ⚠️ 仅 `hydrateRossiShelfFolders`；**缺** CRUD/关联/重排类型化封装 | ⚠️ `RossiBookshelfPage.tsx:117` 仅同步 `folders.list` + 渲染只读筛选 `Chip`；**无**新建/重命名/删除/排序/关联/取消关联/多图封面 UI |
| 2. 书架查询与时间线 | ⚠️ 仅有基础 `matches_shelf_query`（基于 `fold_zh_lower`）；**缺** `shelf_timeline.dart` 时间线分组排序投影 | — | —（未暴露查询 op） | ❌ 无封装 | ⚠️ 列表仍直接走 Breeze FFI `loadRossiShelf(...)`（line 132） |
| 3. 历史洞察纯聚合 | ✅ `build_history_insights`（7 日趋势、连续阅读天数、7×24=168 热力图、来源分布排序，含 `is_local_comic_source` 归并）；⚠️ **缺** `history_week_heatline.dart` / `heatmap_buckets.dart` 分桶映射辅助 | — | ✅ `RossiQuery::HistoryInsights` | ❌ **无 TS 包装** | ❌ **全仓零 UI 消费** |
| 4. 便携 JSON 导入导出 | ✅ `export_portable_library` / `import_portable_library`（兼容 `snake_case`/`camelCase`、`unique_key` 去重与跳过原因报告） | — | ✅ `RossiQuery::PortableExport` / `PortableImport` | ❌ **无 TS 包装** | ❌ **全仓零 UI 消费** |
| 5. 本地导入/导出/元数据编辑 | ✅ 事件与 `active_job` 状态占位（`RequestLocalImport`、`RequestComicExport`、`SaveComicMetadataEdit`） | ✅ `RunRossiLocalImport`、`RunRossiComicExport`、`PersistRossiComicMetadata` | — | ❌ **无 TS 包装** | ❌ **全仓零 UI 消费** |
| 6. 上下文菜单解析器 | ✅ `materialize_context_menu_layout` + `resolve_context_menu`（`MAX_CONTEXT_MENU_STRIP_ITEMS = 6`、能力降级、坏配置兜底） | —（偏好写 `SetContextMenuLayout` 留内存，**未**发持久化 HostOperation） | ✅ `RossiQuery::ResolveContextMenu` | ✅ `resolveRossiShelfContextMenu`（含无 Facade 透传 fallback） | ❌ `RossiBookshelfPage.tsx:139-157` 定义 `resolveMenuActions` 后 **`void resolveMenuActions; void dispatchRossiDomainEvent;`** 丢弃，零挂载 UI |

### 2.4 单测与假阳性问题
- `core/venire_state_core/src/domain/rossi_shelf/tests.rs` 已包含 **8 条** `#[test]`（含坏配置、空历史/断签、便携导入去重、繁简查询、状态不变量与 Crux revision/HostOperation 断言）。
- `nsh/workbench/src/rossiCruxBridge.test.ts:478` 仍为**假阳性静态字符串断言**：`expect(read("../pages/rossi/RossiBookshelfPage.tsx")).toContain("resolveRossiShelfContextMenu");`，未验证任何真实挂载与渲染。（注：相对旧交接 `r239j` 所记行号 255，当前实际行号已移至 **478**。）
- `nsh/packages/venire-ui/src/components/rossi/` 仅含 `BreezeSchemeRenderer.tsx` 与 `wnacg/`，无书架上下文菜单、热力图/趋势卡片、便携导入导出面板、或文件夹管理组件。

## 3. 可派发任务清单（按依赖与文件边界拆解）

1. **[P1 · Rust Core 补齐] 书架重排、封面解析与时间线分组（`core/venire_state_core/src/domain/rossi_shelf.rs` + `rossi_shelf/tests.rs`）**
   - 依据：`comic_folder_service.dart` (635 行)、`folder_cover_service.dart` (95 行)、`shelf_timeline.dart` (96 行)、`heatmap_buckets.dart` (39 行)、`history_week_heatline.dart` (65 行)。
   - 内容：补齐 `ReorderFolders` 事件与校验、多图封面解析纯函数、时间线分组排序、热力图分桶等级函数及 `SetContextMenuLayout` 持久化 HostOperation 评估；补对应 Rust 单测。
2. **[P1 · TS 桥接补齐] `rossiCruxBridge.ts` 补齐 `NSH-110` 全部类型化 API**
   - 依据：`nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 与 `nsh/workbench/src/rossiCruxBridge.ts`。
   - 内容：新增 `getHistoryInsights`、`exportPortableLibrary`、`importPortableLibrary`、`createRossiFolder` / `renameRossiFolder` / `deleteRossiFolder` / `linkComicToFolder` / `unlinkComicFromFolder`、`requestRossiLocalImport` / `requestRossiComicExport` / `saveRossiComicMetadataEdit` 封装，替换 `rossiCruxBridge.test.ts:478` 的假阳性字符串断言为真实行为断言。
3. **[P1 · UI 组件沉淀] `venire-ui` 落地上下文菜单与历史洞察组件（复用 `nsh-m3@0.3.3`）**
   - 依据：`context_menu_resolver.dart` (396 行)、`history_insights.dart` (384 行)。
   - 内容：在 `nsh/packages/venire-ui/src/components/rossi/` 新增 `RossiContextMenu`（按 `ContextMenuPlan` 渲染 `top_strip`/`top_rows`/`list`/`collapsed`/`bottom_rows`/`bottom_strip`/`ephemeral`，桌面 Anchored Popover + 移动 BottomSheet）与 `RossiHistoryInsightsCard`（7 日趋势、连续天数、7×24 热力图、来源分布）。
4. **[P2 · 页面接线] `RossiBookshelfPage.tsx` 移除死代码并接入真实交互**
   - 依据：`nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:139-157`、`bookmark_library_portable.dart` (332 行)、`history_library_portable.dart` (451 行)、`import_comic.dart` (852 行)、`export_comic.dart` (874 行)、`comic_edit_service.dart` (751 行)。
   - 内容：替换 `void resolveMenuActions;` 为真实右键/长按/菜单按钮触发；在 `history` tab 挂接历史洞察卡片；提供文件夹 CRUD/关联入口、便携 JSON 导入导出及跳过原因报告弹窗、本地导入/导出/元数据编辑入口。
5. **[P2 · 基线与验证] 磁盘清理后补齐 Rossi 书架真实截图与单测验收**
   - 阻塞：当前 `/System/Volumes/Data` 仅剩 `5.8Gi`（`99%`），需先释放空间至安全水位再执行 `cargo test --lib rossi_shelf --offline`、`nsh test` 及真实 Flutter/NSH 四联图对比（`compare_parity.py`）。
   - 顺带提醒：`nsh/workbench/App.tsx` 当前 **711 行**，已超出 `AGENTS.md` 的 `<= 600` 行约束，建议协调独立瘦身卡处理。

## 4. 变更 / 交接 / 截图文件清单

- **新增交接文件**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1949_hel-verify-nsh110-to-coordinator_v29-r243t-static-audit.md`
- **源码改动**：无（纯只读盘点）
- **截图 / 四联图产物**：无（本轮明确禁止构建与截图采样，磁盘仅余 `5.8Gi` / `99%`）
