# Handoff: [V29-R239J-HEL-VERIFY-NSH-110] Crux 书架工作台域切片真实 UI 落地只读复核

- **Task ID**: `NSH-110`（`backlog/tasks/nsh-110 - Crux-书架工作台域-文件夹管理-历史洞察-便携导入导出与上下文菜单引擎.md`，Status: `Done`，Ordinal: `110000`，Milestone: `m-2`，Dependencies: `NSH-108`, `NSH-109`）
- **From**: `hel-verify-nsh110`
- **To**: `coordinator`
- **Timestamp**: `2027-01-02 02:56`
- **Unique Marker**: `[V29-R239J-HEL-VERIFY-NSH-110]`
- **Verdict**: `PARTIAL_BACKEND_ONLY / MISSING_REAL_UI`（**不得标为 `VERIFIED`**）
- **Edit Boundary**: 只读复核 + 仅新增本独立 handoff；未修改任何源码、任务卡或共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`app.rs`、`lib.rs`、`effect.rs` 等）。

## 1. 核心结论（防返工）

`NSH-110` 的 **Rust Crux 域切片与 `venire-state-nshm` 薄适配层已完成非占位实现**，但 **NSH UI 侧仅有 `hydrateRossiShelfFolders` 一处真实运行时同步调用**；上下文菜单渲染、历史洞察可视化、便携 JSON 导入导出、文件夹 CRUD 与本地导入/导出/元数据编辑在 `venire-ui` 与 `RossiBookshelfPage.tsx` 中 **均无真实 UI 落地**。

此外，`rossiCruxBridge.test.ts:255` 存在**假阳性断言**：它仅做源码字符串包含检查（`toContain("resolveRossiShelfContextMenu")`），而 `RossiBookshelfPage.tsx` 内定义该函数包装后直接用 `void resolveMenuActions;` 丢弃。

## 2. 逐层核查证据

### 2.1 Rust Crux 域切片（非占位，已接线）
- `core/venire_state_core/src/domain/rossi_shelf.rs`（1057 行，无 `std::fs`/`std::net`/`tokio`）：
  - `resolve_context_menu` / `materialize_context_menu_layout`（`MAX_CONTEXT_MENU_STRIP_ITEMS = 6`）
  - `build_history_insights`（7 日趋势、连续阅读天数、7×24=168 热力图、来源分布排序）
  - `export_portable_library` / `import_portable_library`（兼容 `snake_case`/`camelCase`，含跳过原因报告）
  - `matches_shelf_query`（基于 `fold_zh_lower`）
  - `RossiShelfEvent` / `RossiShelfState`（`validate`/`apply`/`view`）/ `RossiShelfView`
- `core/venire_state_core/src/app.rs`：已接线 `VenireEvent::RossiShelf`、`model.rossi_shelf`、`view.rossi_shelf` 及 `HostOperation::{PersistRossiFolderOp,PersistRossiFolderLink,RunRossiLocalImport,RunRossiComicExport,PersistRossiComicMetadata}`。
- `core/venire_state_core/src/lib.rs:47`：已重导出 `RossiShelfEvent`、`RossiShelfView`。
- 单测现状：`rossi_shelf.rs` `mod tests` 内含 8 条 `#[test]`（其中 line 1053 已为 `app.view(&model).data.rossi_shelf.active_job`）。

### 2.2 NSH 原生适配层（已暴露只读查询）
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（252 行）：通过 `RossiQuery` 暴露 `ResolveContextMenu`、`HistoryInsights`、`PortableExport`、`PortableImport`。
- `nsh/workbench/ext/venire-state-nshm/src/lib.rs:216`：暴露 `StateFacade::rossi_query`。

### 2.3 TS 桥接层（仅部分封装 + 含假阳性测试）
- `nsh/workbench/src/rossiCruxBridge.ts`：
  - 已封装：`resolveRossiShelfContextMenu`（`StateFacade` 缺失时退化为透传 fallback）、`hydrateRossiShelfFolders`。
  - **缺失封装**：无 `history_insights`、`portable_export`、`portable_import` 的 TS 包装函数；无文件夹 CRUD / 关联 / 本地导入导出 / 元数据保存的类型化 dispatch 封装。
- `nsh/workbench/src/rossiCruxBridge.test.ts:255`：仅静态断言 `RossiBookshelfPage.tsx` 包含 `"resolveRossiShelfContextMenu"` 字符串，未验证实际挂载与渲染。

### 2.4 NSH 真实 UI 消费点（主要缺口）
- `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx`（存在未提交本地修改 `M`，本次未触碰）：
  - **唯一真实运行时调用**：lines 117–125 在 `effect()` 内调用 `hydrateRossiShelfFolders(...)`，将 `queryBookshelf("folders.list", ...)` 结果同步进 Crux。
  - **死代码**：lines 139–157 定义 `resolveMenuActions` 调用 `resolveRossiShelfContextMenu(...)`，随后第 156 行 `void resolveMenuActions;`，第 157 行 `void dispatchRossiDomainEvent;`——**没有任何上下文菜单组件或交互触发点消费该计划**。
  - 书架列表数据源仍走 Breeze FFI `loadRossiShelf(...)`（line 132），文件夹区域仅渲染只读筛选 `Chip`（无新建/重命名/删除/排序/关联/取消关联/多图封面 UI）。
- `nsh/packages/venire-ui/src/components/rossi/`：仅含 `BreezeSchemeRenderer.tsx` 与 `wnacg/`，无书架上下文菜单、历史洞察热力图/趋势卡片、便携导入导出面板、或文件夹管理组件。
- `nsh/workbench/App.tsx`：43 行（符合 `AGENTS.md` `<= 600` 行要求）。
- 全仓 `git grep`（`nsh/packages`、`nsh/workbench/src`、`nsh/workbench/pages`）确认无任何页面或组件消费 `HistoryInsights`、`PortableExport`、`PortableImport`。

## 3. 已执行命令与退出码

| 命令 | 退出码 | 结果 / 关键输出 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in as 3090253564@qq.com`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_shelf --offline` | `1` | 沙箱未关联 `.rustup`/`.cargo`：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `bun test nsh/workbench/src/rossiCruxBridge.test.ts` | `127` | `/bin/sh: bun: command not found` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WorkspaceContent.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `git status --short -- core/venire_state_core/src/domain/rossi_shelf.rs nsh/workbench/src/rossiCruxBridge.ts nsh/workbench/pages/rossi/RossiBookshelfPage.tsx nsh/workbench/ext/venire-state-nshm/src/rossi.rs` | `0` | 仅 `M nsh/workbench/pages/rossi/RossiBookshelfPage.tsx`（原有本地改动，本任务零改动） |

## 4. 缺失的真实 UI 落地证据与回退/补齐路径

### 4.1 缺失证据清单
1. **上下文菜单真实 UI**：需在 `venire-ui` 新增按 `ContextMenuPlan`（`top_strip` / `top_rows` / `list` / `collapsed` / `bottom_rows` / `bottom_strip` / `ephemeral`）渲染的桌面 Popover / 移动 BottomSheet 组件，并在 `RossiBookshelfPage.tsx` 中替换 `void resolveMenuActions;` 为真实点击/长按/右键菜单。
2. **历史洞察真实 UI**：需在 `rossiCruxBridge.ts` 补齐 `history_insights` 包装，在 `venire-ui` 落地 7 日趋势、连续阅读天数、7×24 热力图与来源分布卡片，并接入 `RossiBookshelfPage`（`history` tab）。
3. **便携 JSON 导入导出 UI**：需在 `rossiCruxBridge.ts` 补齐 `portable_export` / `portable_import` 包装，并在书架工具栏或设置弹窗提供导出、导入校验与跳过原因展示。
4. **文件夹管理 & 本地漫画导入/导出/元数据编辑 UI**：需补齐 `create_folder` / `rename_folder` / `delete_folder` / `link_comic_to_folder` / `unlink_comic_from_folder` / `request_local_import` / `request_comic_export` / `save_comic_metadata_edit` 的桥接与交互入口。
5. **可执行测试与四联图截图证据**：
   - 修复 `nsh` 工具链版本不一致（`nsh 0.11.1` vs `nsh-m3` 要求 `nsh-core 0.12.0`）。
   - 将 `rossiCruxBridge.test.ts:255` 升级为真实 NSH 组件交互测试（断言菜单项、折叠区与动作派发）。
   - 补齐真实 Flutter 与 NSH 同尺寸同主题同状态的桌面/移动端原图与 `compare_parity.py` 四联图（`MAE` / `Match(<=12)`）。

### 4.2 建议回退路径（防返工）
- 若短期不立即补齐上述 UI，建议在 `nsh/migration/ledger/` 与 `NSH-110` 卡片中显式区分：**Crux/Rust 后端契约已就绪（AC #1–#3）** vs **NSH UI 落地待独立新卡承接**，避免后续并行任务误以为 `RossiBookshelfPage.tsx` 已完成上下文菜单与工作台分析 UI 迁移。
- **本轮无原图、无四联图、无 `MAE`/`Match(<=12)` 数值**；缺真实测试与截图证据，不得宣称 `VERIFIED`。
