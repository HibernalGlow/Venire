---
id: 20270101-1415_hel-to-coordinator_v29-r241c-hel-feat-nsh52
from: group-hel
to: coordinator
task: NSH-52
marker: V29-R241C-HEL-FEAT-NSH52
type: handoff
status: open
created: 2027-01-01 14:15
---

## 摘要

完成 `V29-R241C-HEL-FEAT-NSH52`（`NSH-52`：全量 Dart 业务代码盘点清单 `flutter/packages` 与 `flutter/modules` 归属标注）实时全量扫描、Rust Core/Crux 切片精确映射及架构红线核对。全程**只读盘点**，未修改任何 Flutter/Rust/NSH 业务源码、`vendor/`、`backlog/tasks/` 或共享热点文件。

### 较上一轮基线（`20261231-0912_hel-to-coordinator_v29-r237r-nsh52-dart-inventory.md`）的实测变化
- **扫描范围**：**34 个 packages**（排除 `patches/`）+ **5 个 modules**；
- **文件总数**：**756** 个 `.dart` 文件（`lib` **563** 个 / `test` **186** 个 / 非 `lib`/`test` **7** 个：2 个有效工具/hook + 5 个 `.dart_tool/flutter_build/dart_plugin_registrant.dart` 生成文件）；
- **行数增量**：`lib` 总计 **180,730** 行（`packages` **162,729** 行 + `modules` **18,001** 行），`test` **43,513** 行；
  - `venire_settings_kit`：`9,223` → **`9,306`** 行（**+83 行**，对应提交 `b382736f feat(flutter-settings): 扩展 venire_setting_entry 配置项能力`）；
  - `module_prisma`：维持 `13,801` 行（提交 `fcad8fd3` 已标注 barrel 为临时 `NSH-47` 兼容垫片）；
  - 其余 37 个单元行数无变化。
- **架构红线漂移告警（需 `coordinator` 关注）**：
  - `nsh/workbench/App.tsx` 当前为 **711 行**（较 r237r 的 556 行增长 +155 行，**超出 `<= 600` 行红线 111 行**）；
  - `nsh/workbench/nsh.lock` 中 `nsh-m3` 当前锁定版本为 **`0.4.3`**（commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`），与任务说明/r237r 中的 `0.3.3` 基线不一致。

## 实测与验收证据

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | :-: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`（已在 `glow-air` 本地终端直接完成全部只读扫描与校验） |
| 磁盘空间 | `df -h / /Users/glow` | `0` | `/System/Volumes/Data` 可用 **`13Gi`**（已用 97%，当前高于 `<1Gi` 告警阈值，无 `no space left on device` 错误） |
| NSH-43 核心边界契约 | `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| Dart 跨层导入扫描 | Python 全量扫描 `pkg -> module` / `module -> module` | `0` | **0 违规** |
| `App.tsx` 行数 | `wc -l nsh/workbench/App.tsx` | `0` | **711 行**（超 `<= 600` 红线，告警） |
| `nsh-m3` 锁定版本 | `grep -A 3 "nsh-m3" nsh/workbench/nsh.lock` | `0` | **`0.4.3`**（commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`） |
| 四联图工具可用性 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` | `0` | 脚本可正常由 `uv` + Pillow 调用（无 `+x` 位；无参数触发预期 `IndexError: list index out of range`） |
| UI 截图 / 四联图 / `nsh test` | — | `N/A` | 本卡为纯静态代码盘点与边界清单任务，零 UI 组件修改，无原图/四联图/MAE/Match(<=12) 采样需求；**未宣称 UI 维度 `VERIFIED`** |

## 全量归属标注、Rust Core/Crux 切片映射与 NSH 迁移边界

> 架构铁律：业务状态、前后端交互逻辑、数据合并/过滤/排序/分页/手势识别/状态机/同步校验一律下沉框架无关 `core/venire_state_core`（Crux Event→Model→Effect→ViewModel）或对应领域 Rust crate；NSH TSX 仅保留绘制、布局、动画、滚动偏移、焦点、临时输入与视口缓存。

### 1. `flutter/modules/`（5 个模块，18,001 `lib` 行）

| 模块 | `lib`/`test` | `lib` 行 | FRB | UI | Plat | 归属类别 | 目标 Rust Crate / Crux `domain/` 切片 | NSH 迁移边界与落地路径 | 关联任务 |
| --- | ---: | ---: | :-: | :-: | :-: | --- | --- | --- | --- |
| `module_prisma` | 61 / 10 | 13,801 | 0 | 15 | 9 | Rust Core + 可删除重复实现 | `ptilo_rust` / `venire_source_core` + `venire_state_core/domain/{anime_pictures_site,booruflow_site,pawchive_site,site_switch}.rs` | 站点数据聚合/过滤/排序/分页全量下沉 Rust；NSH 仅留 UI（`venire-ui/src/components/{sites,x}/`） | NSH-47, NSH-48, NSH-49 |
| `module_fushi` | 6 / 2 | 2,330 | 0 | 5 | 1 | NSH UI + Platform Adapter | `venire_media_core` / `freya_core` | 扩展宿主与渲染隔离，暂未迁移 | NSH-48 |
| `module_rossi` | 5 / 4 | 1,801 | 0 | 2 | 0 | NSH UI + Rust Core | `rossi_rust` / `venire_media_core` + `venire_state_core/domain/{rossi_detail_layout,rossi_download,rossi_highlights,rossi_ocr,rossi_pages,rossi_plugins,rossi_policy,rossi_reader_session,rossi_shelf,rossi_sync_config,rossi_video_page}.rs` | 阅读会话/分页/OCR/插件策略全在 Rust；NSH 仅绘制（`nsh/packages/reader-kit/`、`venire-ui/src/components/rossi/`） | NSH-43, NSH-46, NSH-49 |
| `module_novel` | 1 / 1 | 61 | 0 | 1 | 0 | NSH UI | `venire_novel_core` + `venire_state_core/domain/novel_progress.rs` | 薄装配，随 `venire_novel_reader` 迁移 | NSH-46 |
| `module_ptilo` | 3 / 1 | 8 | 0 | 0 | 0 | 可删除重复实现 | `ptilo_rust` / `venire_state_core` | 极薄壳（主代码在 `vendor/ptilo/flutter`） | NSH-44, NSH-47 |

### 2. `flutter/packages/`（34 个包，162,729 `lib` 行，排除 `patches/`）

| 包名 | `lib`/`test` | `lib` 行 | FRB | UI | Plat | 归属类别 | 目标 Rust Crate / Crux `domain/` 切片 | NSH 迁移边界与落地路径 | 关联任务 |
| --- | ---: | ---: | :-: | :-: | :-: | --- | --- | --- | --- |
| `venire_design_system` | 165 / 66 | 67,400 | 0 | 142 | 1 | NSH UI | 无（`nsh/theme.json` + `domain/{motion_config,system_material}.rs`） | Token 与动效配置归 `theme.json`/`motion_config.rs`；绘制归 `venire-ui/src/components/{expressive,energy,icons,chrome}/` | NSH-44 |
| `venire_media_player` | 43 / 15 | 14,864 | 0 | 16 | 15 | NSH UI + Rust Core | `venire_media_core` + `venire_state_core/playback.rs` | 播放状态机与解码调度下沉 Rust；控件绘制归 `venire-ui/src/components/media/` | NSH-43, NSH-48 |
| `venire_workspace_bubbles` | 27 / 9 | 10,225 | 5 | 14 | 3 | Rust Core + NSH UI | `venire_bubbles_core` + `venire_state_core/domain/bubbles/` | FRB 剥离第一批；气泡树/选中状态下沉 Rust；NSH 仅留 `venire-bubbles-nshm/` + `venire-ui/src/components/bubbles/` | NSH-43, NSH-45 |
| `venire_settings_kit` | 29 / 10 | 9,306 | 0 | 22 | 1 | Rust Core + NSH UI | `venire_state_core/domain/{settings_activity,settings_schema,settings_search,account_sync,skwir_settings_sync}.rs` | **较 r237r +83 行**（`b382736f`）；Schema/校验/搜索/同步下沉 Crux；NSH 仅留 `venire-ui/src/components/settings/` | NSH-51, NSH-44 |
| `venire_novel_reader` | 24 / 5 | 9,039 | 5 | 13 | 5 | Rust Core + NSH UI | `venire_novel_core` + `venire_state_core/domain/novel_progress.rs` | FRB 剥离第一批；进度/分章/排版逻辑下沉 Rust；NSH 仅留 `venire-novel-nshm/` + `reader-kit/` | NSH-43, NSH-46 |
| `venire_telegram_ui` | 16 / 4 | 7,654 | 0 | 8 | 0 | NSH UI | `venire_social_core` | 会话/消息状态留 Rust（严禁触碰原生 Telegram 会话）；NSH 仅留 `venire-ui/src/components/telegram/` | NSH-48 |
| `venire_browser` | 15 / 5 | 4,557 | 0 | 6 | 5 | Platform Adapter + Rust Core | `venire_plugin_host` + `venire_state_core/domain/{skwir_archive_isolation,skwir_open,skwir_session}.rs` | 宿主会话与隔离策略下沉 Rust；NSH 仅挂 `venire-skwir-native/` | NSH-50 |
| `venire_widget_grid` | 13 / 3 | 4,446 | 0 | 12 | 0 | NSH UI + Rust Core | `venire_state_core/domain/{widget_board,widget_feed,widget_gesture,widget_settings}.rs` | 网格布局/拖拽手势/校验状态机下沉 Crux；NSH 仅留 `venire-ui/src/components/widget_board/` | NSH-51 |
| `venire_shell_ui` | 16 / 7 | 4,322 | 0 | 12 | 1 | NSH UI | `venire_state_core/domain/{mobile_adapt,scroll_chrome,top_bar_config,titlebar_gesture}.rs` | 顶栏/底栏配置与手势阈值归 Crux；NSH 仅留 `venire-ui/src/components/{sidebar,chrome,mobile}/` | NSH-44, NSH-45 |
| `venire_diagnostics` | 11 / 2 | 3,911 | 0 | 5 | 4 | Rust Core + Platform Adapter | `freya_core` / `venire_cli_core` | 诊断采集/日志归 Rust，未迁移 | NSH-48 |
| `venire_bento_detail` | 11 / 6 | 3,132 | 0 | 7 | 0 | NSH UI | `venire_state_core/domain/{detail_panel,detail_dynamic_color,image_detail}.rs` | 详情取色与状态归 Crux；纯布局归 `venire-ui/src/components/{detail,detail_real}/` | NSH-44 |
| `venire_side_detail` | 10 / 5 | 2,771 | 0 | 4 | 0 | NSH UI | `venire_state_core/domain/detail_panel/` | 纯 UI 侧栏详情，归 `venire-ui/src/components/detail/` | NSH-44 |
| `venire_gesture_commands` | 7 / 1 | 2,765 | 0 | 4 | 0 | Rust Core + Platform Adapter | `ptilo_rust` + `venire_state_core/domain/{detail_gesture,titlebar_gesture,widget_gesture,reader_wheel}.rs` | 手势识别/命令映射下沉 Crux；NSH 仅留 `venire-ui/src/components/gesture/` | NSH-50 |
| `venire_notifications` | 9 / 1 | 2,507 | 0 | 7 | 1 | Rust Core + NSH UI | `venire_state_core` | 通知队列与已读状态待切片下沉；未迁移 | NSH-44 |
| `venire_search` | 5 / 1 | 2,038 | 0 | 4 | 0 | Rust Core + NSH UI | `venire_timeline_core` + `venire_state_core/domain/settings_search.rs` | 检索合并/过滤/排序/分页下沉 Rust；NSH 仅留 `venire-ui/src/components/search_workspace/` | NSH-49 |
| `venire_quick_review` | 6 / 3 | 1,956 | 0 | 2 | 0 | NSH UI + Rust Core | `venire_timeline_core` + `venire_state_core/domain/reactions*.rs` | 快速审核队列/撤销/反应缓存归 Rust；NSH 仅留 `venire-ui/src/components/quick_review/` | NSH-49 |
| `venire_source_contracts` | 6 / 3 | 1,828 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_source_core` | 纯契约 DTO，随 NSH-47/48 收敛为单一 Rust schema | NSH-47, NSH-48 |
| `venire_window_chrome` | 15 / 1 | 1,657 | 5 | 3 | 7 | Platform Adapter | `venire_state_core/domain/titlebar_gesture.rs` + NSH 原生窗口 | FRB 剥离第一批；窗口控制走原生宿主，绘制归 `venire-ui/src/components/chrome/` | NSH-43 |
| `venire_ui_parity` | 5 / 1 | 1,403 | 0 | 2 | 1 | 可删除重复实现 | 无（工具） | 已由 `nsh/migration/tools/compare_parity.py` 替代 | — |
| `venire_swimlane` | 9 / 4 | 1,287 | 0 | 0 | 0 | NSH UI + Rust Core | `venire_timeline_core` + `venire_state_core/domain/feed_density/` | 泳道分组/分页计算下沉 Rust；未迁移 | NSH-49 |
| `venire_widget_board` | 4 / 1 | 1,067 | 0 | 0 | 0 | NSH UI + Rust Core | `venire_state_core/domain/widget_board.rs` | 已存在对应 Crux 切片，NSH 归 `venire-ui/src/components/widget_board/` | NSH-51 |
| `venire_shared_download` | 5 / 1 | 794 | 0 | 0 | 1 | Rust Core + 可删除重复实现 | `freya_download_core` + `venire_state_core/domain/download.rs` | 队列/状态机/双域路径校验归 Rust；NSH 仅留 `venire-ui/src/components/downloads/` | NSH-48 |
| `venire_shapes` | 4 / 1 | 583 | 0 | 3 | 0 | NSH UI | 无（`nsh-m3` 形状） | `venire-ui/src/components/expressive/` 已覆盖 | — |
| `venire_network_direct` | 3 / 1 | 579 | 0 | 0 | 1 | Rust Core + 可删除重复实现 | `venire_xqt_transport` / `freya_core` | 传输/重试策略全归 Rust | NSH-48 |
| `venire_contracts` | 4 / 3 | 485 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_state_core` | `nsh/workbench/ext/venire-state-nshm/` 已对接，待退役重复 Dart 模型 | NSH-43, NSH-44 |
| `venire_media_ai` | 6 / 2 | 454 | 0 | 0 | 3 | Rust Core + Platform Adapter | `venire_model_runtime` | 推理/OCR/超分调度归 Rust，未迁移 | NSH-48 |
| `venire_undo` | 4 / 1 | 341 | 0 | 1 | 0 | Rust Core | `venire_state_core/domain/undo_history.rs` | 已有 `undo_history.rs` 切片，Dart 侧待退役 | NSH-51 |
| `venire_translation` | 5 / 1 | 292 | 0 | 0 | 2 | Rust Core + 可删除重复实现 | `venire_translation_core` | 翻译引擎与缓存归 Rust | NSH-48 |
| `venire_native_drag_drop` | 2 / 1 | 283 | 0 | 2 | 1 | Platform Adapter | NSH 原生拖拽宿主 | 平台适配器，未迁移 | — |
| `flutter_gpui_host` | 3 / 1 | 273 | 0 | 1 | 2 | Platform Adapter | `venire-wulfperl-native` | 已对接 `nsh/workbench/ext/venire-wulfperl-native/` | NSH-43 |
| `venire_request_scheduler` | 1 / 1 | 241 | 0 | 0 | 0 | Rust Core + 可删除重复实现 | `venire_xqt_transport` / `venire_media_core` | 调度优先级归 Rust | NSH-48 |
| `venire_runtime` | 2 / 1 | 150 | 0 | 0 | 0 | 可删除重复实现 | `venire_state_core` | 薄运行时胶水，待退役 | NSH-44 |
| `venire_secure_store` | 1 / 1 | 83 | 0 | 0 | 1 | Platform Adapter | `freya_core` / OS Keychain | 凭据存储留平台层 | NSH-48 |
| `venire_assets` | 1 / 0 | 36 | 0 | 0 | 0 | NSH UI | 无（静态资源） | 已覆盖 | — |

### 3. 前 10 高收益切入点与 `NSH-43..NSH-51` 双向关联

按退役重复 Dart 逻辑与剥离 FRB 耦合的收益排序：
1. `venire_workspace_bubbles` → `venire_bubbles_core` + `domain/bubbles/`（`NSH-43`, `NSH-45`）
2. `module_prisma` → `ptilo_rust` / `venire_source_core`（`NSH-47`, `NSH-48`, `NSH-49`）
3. `venire_novel_reader` → `venire_novel_core` + `domain/novel_progress.rs`（`NSH-43`, `NSH-46`）
4. `venire_settings_kit`（本轮 +83 行）→ `domain/settings_*.rs`（`NSH-51`, `NSH-44`）
5. `venire_shared_download` → `freya_download_core` + `domain/download.rs`（`NSH-48`）
6. `venire_gesture_commands` → `domain/{detail,titlebar,widget}_gesture.rs`（`NSH-50`）
7. `venire_search` + `venire_quick_review` + `venire_swimlane` → `venire_timeline_core`（`NSH-49`）
8. `venire_widget_grid` + `venire_widget_board` + `venire_undo` → `domain/{widget_*,undo_history}.rs`（`NSH-51`）
9. `venire_translation` + `venire_network_direct` + `venire_request_scheduler` → `venire_translation_core` / `venire_xqt_transport`（`NSH-48`）
10. `venire_source_contracts` + `venire_contracts` → `venire_source_core` / `venire_state_core`（`NSH-43`, `NSH-44`, `NSH-47`）

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20270101-1415_hel-to-coordinator_v29-r241c-hel-feat-nsh52.md`（仅此一份独立交接文件，零业务源码与共享热点文件改动）

## 需要 `coordinator` 处理的事项

- [ ] 核查 `nsh/workbench/App.tsx` 当前 **711 行**（超出 `<= 600` 行红线 111 行），安排拆分回落至红线以内。
- [ ] 确认 `nsh/workbench/nsh.lock` 中 `nsh-m3` 版本已漂移至 **`0.4.3`**（提示基线为 `0.3.3`），统一口径或更新文档。
- [ ] 按本轮 `venire_settings_kit` +83 行增量决定是否刷新 `nsh/migration/docs/nsh-52/dart-inventory-blueprint.{json,md}` 与 `backlog/tasks/nsh-52 - ...md` 的 AC 勾选状态。

唯一标记：`V29-R241C-HEL-FEAT-NSH52`
