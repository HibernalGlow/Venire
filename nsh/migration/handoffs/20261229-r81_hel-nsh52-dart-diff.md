---
id: 20261229-r81_hel-nsh52-dart-diff
from: hel-r81
to: coordinator
task: NSH-52
type: handoff
status: open
created: 2026-12-29 07:16
---

## 摘要

完成 `NSH-52` 全量只读盘点：对比 `flutter/packages/`（34 个包，不含 `patches/`，487 个 `.dart` 文件 / 162,630 行）与 `flutter/modules/`（5 个模块，76 个 `.dart` 文件 / 17,987 行）在 `core/`（17 个 Rust crate，791 个 `.rs` 文件 / 315,335 行）及 `nsh/` 侧的现有对应实现与仍仅存 Dart 的模块清单。未修改任何源码、`vendor/` 或共享热点文件（`theme.json` / `venire-ui/src/index.ts` / `ledger/`），未执行 `git commit`。

## 环境与合规核对

- **SKILL 与规范**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`backlog/tasks/nsh-52 - 全量-Dart-业务代码盘点清单-flutter-packages-与-modules-归属标注.md` 及 `nsh/migration/handoffs/TEMPLATE.md`。
- **行数红线**：`nsh/workbench/App.tsx` = **437 行**（`<= 600` 行目标合规）；`nsh/workbench/src/App.tsx` = 43 行。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → Engine `running (pid 695)`，Mode `synced`（`3090253564@qq.com`），IPC `not listening on 127.0.0.1:27654`。
- **沙箱边界**：`/Users/glow/.nsh` 访问返回 `[Errno 1] Operation not permitted`（沙箱拦截，待宿主按需复跑 NSH CLI 相关校验；本轮只读盘点无需 `~/.nsh`）。

## 盘点总览

| 范围 | 单元数 | 文件数 | 代码行数 | 说明 |
| --- | ---: | ---: | ---: | --- |
| `flutter/packages/`（不含 `patches/`） | 34 | 487 `.dart` | 162,630 | 另含 `flutter_gpui_host`（1 `.rs`）与 `venire_window_chrome`（5 `.rs`） |
| `flutter/modules/` | 5 | 76 `.dart` | 17,987 | `module_prisma` 占 61 文件 / 13,787 行（76.6%） |
| Dart 合计 | 39 | 563 `.dart` | 180,617 | 全量业务与 UI 盘点基线 |
| `core/` Rust crates | 17 | 791 `.rs` | 315,335 | 含 `ptilo_rust`（134,105 行）与 `rossi_rust`（146,728 行） |
| `nsh/packages/venire-ui/src/` | 38 目录 | 500+ TS/TSX | — | 另含 `reader-kit`、`site-shell`、`nsh/hosts/desktop-gpui`、`nsh/workbench/pages/`（29 文件） |

## 分类汇总（对应 `core/` 与 `nsh/` 现状）

1. **已在 `core/` 和/或 `nsh/` 有对应实现（可逐步收敛/退役重复 Dart，25 个）**：
   - `flutter/packages/`（21）：`flutter_gpui_host`, `venire_bento_detail`, `venire_browser`, `venire_design_system`, `venire_diagnostics`, `venire_gesture_commands`, `venire_native_drag_drop`, `venire_novel_reader`, `venire_quick_review`, `venire_search`, `venire_settings_kit`, `venire_shapes`, `venire_shared_download`, `venire_shell_ui`, `venire_side_detail`, `venire_telegram_ui`, `venire_translation`, `venire_widget_board`, `venire_widget_grid`, `venire_window_chrome`, `venire_workspace_bubbles`（注：其中部分为 UI 已映射或部分契约已建，见下表精确状态）。
   - `flutter/modules/`（4）：`module_fushi`, `module_novel`, `module_ptilo`, `module_rossi`。
   - 精确统计：**21 个包 + 4 个模块 = 25 个**（含“已有 Rust Core + NSH UI”与“部分对应/UI 先行”）。
2. **仅存 Dart（或仅在 `core/` 存在概念重叠但 NSH 侧无直接模块实现，14 个）**：
   - `flutter/packages/`（13）：`venire_assets`, `venire_contracts`, `venire_media_ai`, `venire_media_player`（仅设置面板与 `media_player_controls_contract.ts` 契约，缺完整播放器实现）, `venire_network_direct`, `venire_notifications`（仅 X 通知行 UI，缺通用通知中心）, `venire_request_scheduler`, `venire_runtime`, `venire_secure_store`, `venire_source_contracts`, `venire_swimlane`, `venire_ui_parity`, `venire_undo`。
   - `flutter/modules/`（1）：`module_prisma`（61 个 `.dart` 文件 / 13,787 行，NSH 侧尚无独立 `module_prisma` 运行时，仅在 `venire-ui` 有部分站点/创作者 UI 适配，待 `NSH-47` 收敛至 `ptilo_rust`）。

> 注：以上分类按**模块级现状**区分“已建立对应实现（完整/部分）”与“仍主要仅存 Dart（含零实现或仅零星契约占位）”，具体逐项见下两表。

## `flutter/packages/` 全量归属清单（34 项）

| Package | Dart 文件 / 行数 | 现状分类 | 对应 `core/` crate | 对应 `nsh/` 实现 | 建议归属 | 关联任务 |
| --- | ---: | --- | --- | --- | --- | --- |
| `flutter_gpui_host` | 3 / 273（+1 `.rs`） | 已有对应（部分） | `rossi_rust` / `ptilo_rust` | `nsh/hosts/desktop-gpui` | Platform Adapter | NSH-43 |
| `venire_assets` | 1 / 36 | 仅存 Dart | — | `nsh/packages/venire-ui/src/components/icons/`（13 文件替代矢量图标） | NSH UI | NSH-52 |
| `venire_bento_detail` | 11 / 3,132 | 已有对应 | `venire_state_core` | `venire-ui/src/components/detail/`（80 文件）、`detail_real/`（7 文件） | NSH UI + Rust Core（布局状态） | NSH-53 |
| `venire_browser` | 15 / 4,557 | 已有对应（部分） | `venire_plugin_host`（边界） | `venire-ui/src/components/web_media/`（7 文件，含 `ptilo_web_media_browser.tsx`） | Platform Adapter + NSH UI | NSH-50 |
| `venire_contracts` | 4 / 485 | 仅存 Dart（契约待统一） | `venire_state_core`（`nshm`） | `nsh/packages/site-shell/src/types.ts`、`ptiloBindings.ts` | Rust Core（契约真源） | NSH-43, NSH-44 |
| `venire_design_system` | 165 / 67,400 | 已有对应（迁移中） | — | `venire-ui/src/components/expressive/`（22）、`chrome/`（9）、`cards/`（6）、`energy/`（4）+ `nsh-m3 0.3.3` | NSH UI | NSH-52 |
| `venire_diagnostics` | 11 / 3,911 | 已有对应（UI 先行） | `ptilo_rust` / `rossi_rust` | `settings/ptilo_diagnostics_center_pane.tsx`、`ptilo_fushi_video_diagnostic_*.tsx` | Rust Core（采集）+ NSH UI | NSH-48, NSH-51 |
| `venire_gesture_commands` | 7 / 2,765 | 已有对应（部分） | `ptilo_rust`（待拆 `ptilo-gesture`） | `venire-ui/src/components/gesture/`（2 文件） | Rust Core（识别）+ NSH UI | NSH-50 |
| `venire_media_ai` | 6 / 454 | 仅存 Dart | `venire_model_runtime`（4 / 750） | 0 对应文件（仅 `detail/ptilo_ai_compare_viewer.tsx` 对比 UI） | Rust Core | NSH-48 |
| `venire_media_player` | 43 / 14,864 | 仅存 Dart（仅契约） | —（待评估复用原生/Skwir） | `components/media/media_player_controls_contract.ts` + `settings/ptilo_fushi_media_player_pane.tsx` | Platform Adapter + NSH UI | NSH-52 |
| `venire_native_drag_drop` | 2 / 283 | 已有对应（薄壳） | — | `venire-ui/src/core/ptilo_native_drag.tsx` | Platform Adapter | NSH-50 |
| `venire_network_direct` | 3 / 579 | 仅存 Dart | `venire_xqt_transport` / `ptilo_rust` | 0 对应文件 | Rust Core / 可删除重复实现 | NSH-48 |
| `venire_notifications` | 9 / 2,507 | 仅存 Dart | `venire_state_core` | 0 通用实现（仅 `components/x/` 下 2 个 X 通知行文件） | Rust Core（状态）+ Platform Adapter | NSH-44 |
| `venire_novel_reader` | 24 / 9,031 | 已有对应 | `venire_novel_core`（13 / 2,478） | `nsh/packages/reader-kit/src/reader/ptilo_novel_*.tsx` + `novel_font_adapter.ts` | Rust Core（分页解析）+ NSH UI | NSH-46 |
| `venire_quick_review` | 6 / 1,956 | 已有对应 | `venire_state_core` | `venire-ui/src/components/quick_review/`（12 文件，含 control dial） | NSH UI + Rust Core（队列状态） | NSH-54 |
| `venire_request_scheduler` | 1 / 241 | 仅存 Dart | `ptilo_rust` / `freya_download_core` | 0 对应文件 | Rust Core / 可删除重复实现 | NSH-48 |
| `venire_runtime` | 2 / 150 | 仅存 Dart | `venire_state_core` | 0 对应文件 | Platform Adapter / 可删除重复实现 | NSH-43, NSH-44 |
| `venire_search` | 5 / 2,038 | 已有对应 | `venire_timeline_core`（4 / 1,509）+ `ptilo_rust` | `venire-ui/src/components/search_workspace/`（56 文件） | Rust Core（解析/游标）+ NSH UI | NSH-49 |
| `venire_secure_store` | 1 / 83 | 仅存 Dart | `freya_core`（10 / 3,848） | 0 对应文件 | Platform Adapter / Rust Core | NSH-48 |
| `venire_settings_kit` | 29 / 9,223 | 已有对应 | `freya_core` + `venire_state_core` | `venire-ui/src/components/settings/`（92 文件） | Rust Core（Schema/索引）+ NSH UI | NSH-51 |
| `venire_shapes` | 4 / 583 | 已有对应 | — | `venire-ui/src/components/expressive/`（M3E shapes）+ `nsh-m3 0.3.3` | NSH UI | NSH-52 |
| `venire_shared_download` | 5 / 794 | 已有对应 | `freya_download_core`（9 / 2,647） | `venire-ui/src/components/downloads/`（22 文件）+ `workbench/src/ptiloDownloadQueue.ts` | Rust Core / 可删除重复实现 | NSH-48 |
| `venire_shell_ui` | 16 / 4,322 | 已有对应 | `venire_state_core` | `nsh/packages/site-shell/src/shell/` + `components/sidebar/`（9 文件） | NSH UI | NSH-44, NSH-53 |
| `venire_side_detail` | 10 / 2,771 | 已有对应 | `venire_state_core` | `workbench/src/DesktopDetailSidebarHost.tsx` + `components/detail/PtiloDetailSidebar*.tsx` | NSH UI | NSH-53 |
| `venire_source_contracts` | 6 / 1,828 | 仅存 Dart | `venire_source_core`（9 / 2,180） | 0 对应文件 | Rust Core（单一真源） | NSH-48 |
| `venire_swimlane` | 9 / 1,287 | 仅存 Dart | `venire_timeline_core`（4 / 1,509） | 0 对应文件 | NSH UI + Rust Core（游标/布局） | NSH-49 |
| `venire_telegram_ui` | 16 / 7,654 | 已有对应 | `venire_social_core`（9 / 2,427） | `venire-ui/src/components/telegram/`（16 文件） | NSH UI + Rust Core | NSH-48, NSH-49 |
| `venire_translation` | 5 / 292 | 已有对应 | `venire_translation_core`（6 / 1,464） | `components/detail/translation/`（6 文件） | Rust Core | NSH-48 |
| `venire_ui_parity` | 5 / 1,403 | 仅存 Dart | — | 迁移校验工具独立于 `nsh/migration/tools/` | 可删除重复实现（测试工具） | NSH-52 |
| `venire_undo` | 4 / 341 | 仅存 Dart | `venire_state_core`（待接入） | 0 对应文件 | Rust Core | NSH-51 |
| `venire_widget_board` | 4 / 1,067 | 已有对应 | `venire_state_core`（待接入） | `venire-ui/src/components/widget_board/`（9 文件） | Rust Core（布局状态）+ NSH UI | NSH-51 |
| `venire_widget_grid` | 13 / 4,446 | 已有对应（部分） | `venire_state_core` | `widget_board/grid_layout.ts`、`settings_bento_layout.ts` | NSH UI + Rust Core（网格算法） | NSH-51 |
| `venire_window_chrome` | 15 / 1,657（+5 `.rs`） | 已有对应（部分） | — | `settings/ptilo_settings_window_chrome.tsx` + `nsh/hosts/desktop-gpui` | Platform Adapter | NSH-52 |
| `venire_workspace_bubbles` | 27 / 10,217 | 已有对应 | `venire_bubbles_core`（9 / 3,422） | `venire-ui/src/components/bubbles/`（6）+ `workbench/src/appBubblesController.ts` + `site-shell/workspace/` | Rust Core / 可删除重复 Controller | NSH-45 |

## `flutter/modules/` 全量归属清单（5 项）

| Module | Dart 文件 / 行数 | 现状分类 | 对应 `core/` crate | 对应 `nsh/` 实现 | 建议归属 | 关联任务 |
| --- | ---: | --- | --- | --- | --- | --- |
| `module_fushi` | 6 / 2,330 | 已有对应（部分） | `rossi_rust` / `ptilo_rust` | `settings/ptilo_fushi_*.tsx`、`reader-kit/` | NSH UI + Platform Adapter | NSH-52 |
| `module_novel` | 1 / 61 | 已有对应 | `venire_novel_core` | `reader-kit/src/reader/ptilo_novel_*.tsx` | Rust Core + NSH UI | NSH-46 |
| `module_prisma` | 61 / 13,787 | 仅存 Dart（待收敛） | `ptilo_rust` / `venire_social_core` / `venire_source_core` | 仅零星 `components/sites/` 与 `detail/ptilo_artist_*` 适配；无独立 NSH 运行时 | Rust Core（逐步退役 Dart shim 23 文件） | NSH-47 |
| `module_ptilo` | 3 / 8 | 已有对应（薄壳） | `ptilo_rust`（298 / 134,105） | `nsh/workbench/pages/`（29 文件）+ `venire-ui/` | 可删除重复实现（仅 i18n/locale host） | NSH-44 |
| `module_rossi` | 5 / 1,801 | 已有对应 | `rossi_rust`（366 / 146,728） | `nsh/packages/reader-kit/src/rossi/`（18 文件含测试） | NSH UI + Rust Core | NSH-43 |

## 前 10 个迁移收益最高、最先退役重复 Dart 逻辑的切入点（AC #2）

1. **`flutter/modules/module_prisma`（61 文件 / 13,787 行，含 `prisma_port/shim/` 23 文件）** → 收敛至 `ptilo_rust` + `venire_source_core`（`NSH-47`），一次性退役最大块 Dart 运行时 shim。
2. **`flutter/packages/venire_workspace_bubbles`（27 文件 / 10,217 行）** → 已有 `venire_bubbles_core`（3,422 行），退役重复 Dart/TS Controller 同步逻辑（`NSH-45`）。
3. **`flutter/packages/venire_novel_reader`（24 文件 / 9,031 行）** → 已有 `venire_novel_core`（2,478 行）与 `reader-kit`，将分页/解析完全下沉 Rust，Dart 仅留薄渲染（`NSH-46`）。
4. **`flutter/packages/venire_settings_kit`（29 文件 / 9,223 行）** → 已有 NSH `settings/`（92 文件），将通用设置 Schema/索引/活动统计下沉 `freya_core` + `venire_state_core`（`NSH-51`）。
5. **`flutter/packages/venire_shared_download` + `venire_request_scheduler` + `venire_network_direct`（9 文件 / 1,614 行）** → 已存在 `freya_download_core`（2,647 行）与 `venire_xqt_transport`（3,905 行），合并为统一 Rust 下载/请求调度真源（`NSH-48`）。
6. **`flutter/packages/venire_source_contracts`（6 文件 / 1,828 行）** → 已有 `venire_source_core`（2,180 行），消除双份契约定义（`NSH-48`）。
7. **`flutter/packages/venire_search` + `venire_swimlane`（14 文件 / 3,325 行）** → 收敛至 `venire_timeline_core`（1,509 行）统一查询解析与分页游标（`NSH-49`）。
8. **`flutter/packages/venire_widget_grid` + `venire_widget_board` + `venire_undo`（21 文件 / 5,854 行）** → NSH 已有 `widget_board/`，将网格布局算法与撤销栈移入 `venire_state_core`（`NSH-51`）。
9. **`flutter/packages/venire_gesture_commands`（7 文件 / 2,765 行）** → 与 `venire_plugin_host`（2,554 行）边界同步拆解为 `ptilo-gesture` Rust Core（`NSH-50`）。
10. **`flutter/packages/venire_media_player`（43 文件 / 14,864 行）** → 仅留 `media_player_controls_contract.ts` 契约，需尽快决策是下沉至 Skwir/原生宿主适配器还是保留平台插件，避免 NSH 侧重写 1.4 万行 Dart 播放器逻辑。

## 与 `NSH-43..NSH-51` 双向关联（AC #3）

- **NSH-43**（Core 与绑定层解耦）：`flutter_gpui_host`, `venire_contracts`, `venire_runtime`, `module_rossi`
- **NSH-44**（Crux `venire_state_core`）：`venire_contracts`, `venire_runtime`, `venire_notifications`, `venire_shell_ui`, `module_ptilo`
- **NSH-45**（工作区气泡后端化）：`venire_workspace_bubbles`
- **NSH-46**（小说阅读器 Rust Core）：`venire_novel_reader`, `module_novel`
- **NSH-47**（Prisma/外部站点收敛）：`module_prisma`
- **NSH-48**（下载/同步/Freya/翻译/模型）：`venire_shared_download`, `venire_request_scheduler`, `venire_network_direct`, `venire_secure_store`, `venire_source_contracts`, `venire_translation`, `venire_media_ai`, `venire_diagnostics`, `venire_telegram_ui`
- **NSH-49**（时间线/搜索/筛选）：`venire_search`, `venire_swimlane`, `venire_telegram_ui`
- **NSH-50**（手势与插件宿主）：`venire_gesture_commands`, `venire_browser`, `venire_native_drag_drop`
- **NSH-51**（设置 Schema/统计/撤销/小组件看板）：`venire_settings_kit`, `venire_diagnostics`, `venire_undo`, `venire_widget_board`, `venire_widget_grid`
- 关联后续 UI 复原卡：`NSH-53`（详情侧栏/轮播/壳层）、`NSH-54`（`venire_quick_review`）。

## 涉及改动文件

- 新增 `nsh/migration/handoffs/20261229-r81_hel-nsh52-dart-diff.md`（本报告，只读盘点，未改任何源码、`backlog/`、`vendor/` 或热点文件，未 `git commit`）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] `coordinator` 复核本盘点后，决定是否将 `backlog/tasks/nsh-52 - *.md` 的 AC #1/#2/#3 勾选并推进至下一状态（本轮严格只读，未改任务卡本身）。
- [ ] 宿主侧如需补跑涉及 `~/.nsh` 的验证命令，可在解除沙箱拦截后复跑。
- [ ] 对 `venire_media_player`（14,864 行）单独拍板 NSH 宿主方案（Skwir/原生播放视图 vs 仅契约适配）。
