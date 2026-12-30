# NSH-52 全量 Dart 业务代码盘点清单（flutter/packages 与 flutter/modules）

- **任务标记**：`V29-R226-HEL-NSH52` / `NSH-52`
- **扫描模式**：纯静态只读扫描（未修改任何 Flutter / Rust / NSH 源码或共享热点文件）
- **扫描规模**：共 **39** 个单元（**34** 个 `flutter/packages/` + **5** 个 `flutter/modules/`），合计 **751** 个 `.dart` 文件（`lib` **563** 个 / `test` **186** 个 / **`lib` 代码 180,633 行**）
- **Packages 小计**：34 包，657 个 `.dart` 文件（`lib` 487 / `test` 168 / `162,646` 行）
- **Modules 小计**：5 模块，94 个 `.dart` 文件（`lib` 76 / `test` 18 / `17,987` 行）
- **排除项**：`flutter/packages/patches`（补丁目录）、`.dart_tool/`、`build/`、`.git/`、`Pods/`、`ephemeral/`。

## 一、`flutter/modules/` 全量盘点（5 个模块）

| 模块 | `.dart` (lib/test) | `lib` 行数 | 归属类别 | 目标 Rust Crate | NSH 迁移状态 | 关联任务 | 依赖边界与职责 |
| --- | ---: | ---: | --- | --- | --- | --- | --- |
| `module_prisma` | 71 (61/10) | 13,787 | Rust Core + 可删除重复实现 | `ptilo-rust / venire_source_core` | 待收敛 (Dart 运行时待退役) | NSH-47, NSH-48, NSH-49 | 多源图站、创作者归档、漫画/轻小说隔离模块（含 prisma_port 33f 与 creator_ui 9f）（通过 venire_source_contracts 向 Ptilo/Rossi 开放；无直接 internal pubspec 依赖） |
| `module_fushi` | 8 (6/2) | 2,330 | NSH UI + Platform Adapter | `venire_media_core / freya_core` | 未迁移 (隔离边界) | NSH-48 | Fushi 媒体与学习套件隔离模块（仅消费独立包，隔离 Riverpod 与 Drift 边界） |
| `module_rossi` | 9 (5/4) | 1,801 | NSH UI + Rust Core | `rossi_rust (windcore) / venire_media_core` | 部分迁移 (NSH reader-kit / rossi 组件已起步) | NSH-43, NSH-46, NSH-49 | Rossi 漫画阅读器隔离模块（BLoC、泳道工作区与 Rust windcore 边界）（隔离于 Ptilo/Fushi，依赖共享 reader/media Rust 契约） |
| `module_novel` | 2 (1/1) | 61 | NSH UI | `venire_novel_core` | 薄装配 (随 venire_novel_reader 迁移) | NSH-46 | Venire 小说阅读隔离模块（ADR-0025 §2.4）（薄装配 venire_novel_reader，明确不依赖 module_fushi） |
| `module_ptilo` | 4 (3/1) | 8 | 可删除重复实现 | `ptilo-rust / venire_state_core` | 薄壳 (源码位于 vendor/ptilo/flutter) | NSH-44, NSH-47 | Ptilo 聚合适配薄层（实际 UI 在 vendor/ptilo/flutter）（仅做聚合适配，6 行 lib 代码） |

## 二、`flutter/packages/` 全量盘点（34 个包）

| 包名 | `.dart` (lib/test/gen) | `lib` 行数 | FRB | 归属类别 | 目标 Rust Crate | NSH 迁移状态 | 关联任务 |
| --- | ---: | ---: | :-: | --- | --- | --- | --- |
| `venire_design_system` | 231 (165/66/0) | 67,400 | — | NSH UI | `无 (纯 UI，单源 nsh/theme.json)` | 部分迁移 (@venire/ui 已有 expressive/energy/icons/chrome 等) | NSH-44 |
| `venire_media_player` | 58 (43/15/3) | 14,864 | — | NSH UI + Rust Core | `venire_media_core` | 部分迁移 (@venire/ui/media 已建) | NSH-43, NSH-48 |
| `venire_workspace_bubbles` | 36 (27/9/3) | 10,225 | ✓ | Rust Core + NSH UI | `venire_bubbles_core` | 进行中 (已有 ext/venire-bubbles-nshm 与 @venire/ui/bubbles) | NSH-43, NSH-45 |
| `venire_settings_kit` | 39 (29/10/0) | 9,223 | — | Rust Core + NSH UI | `venire_state_core (待建 settings schema/index)` | 部分迁移 (@venire/ui/settings 已建) | NSH-51, NSH-44 |
| `venire_novel_reader` | 29 (24/5/3) | 9,039 | ✓ | Rust Core + NSH UI | `venire_novel_core` | 进行中 (已有 ext/venire-novel-nshm 与 reader-kit/novel_font_adapter.ts) | NSH-43, NSH-46 |
| `venire_telegram_ui` | 20 (16/4/0) | 7,654 | — | NSH UI | `venire_social_core` | 部分迁移 (@venire/ui/telegram 已建) | NSH-48 |
| `venire_browser` | 20 (15/5/3) | 4,557 | — | Platform Adapter + Rust Core | `venire_plugin_host / Otoban` | 未迁移 (扩展宿主边界待理清) | NSH-50 |
| `venire_widget_grid` | 16 (13/3/0) | 4,446 | — | NSH UI + Rust Core | `venire_state_core` | 部分迁移 (@venire/ui/widget_board 已建) | NSH-51 |
| `venire_shell_ui` | 23 (16/7/0) | 4,322 | — | NSH UI | `venire_state_core` | 部分迁移 (@venire/ui/sidebar, chrome, mobile 已建) | NSH-44, NSH-45 |
| `venire_diagnostics` | 13 (11/2/0) | 3,911 | — | Rust Core + Platform Adapter | `freya_core / venire_cli_core` | 未迁移 | NSH-48 |
| `venire_bento_detail` | 17 (11/6/0) | 3,132 | — | NSH UI | `无 (纯布局求解器 + 详情组件)` | 部分迁移 (@venire/ui/detail, detail_real 已建) | NSH-44 |
| `venire_side_detail` | 15 (10/5/3) | 2,771 | — | NSH UI | `无 (纯 UI 侧栏详情)` | 部分迁移 (@venire/ui/detail) | NSH-44 |
| `venire_gesture_commands` | 8 (7/1/0) | 2,765 | — | Rust Core + Platform Adapter | `ptilo-rust (ptilo-gesture)` | 部分迁移 (@venire/ui/gesture 已建) | NSH-50 |
| `venire_notifications` | 10 (9/1/0) | 2,507 | — | Rust Core + NSH UI | `venire_state_core` | 未迁移 | NSH-44 |
| `venire_search` | 6 (5/1/0) | 2,038 | — | Rust Core + NSH UI | `venire_timeline_core` | 部分迁移 (@venire/ui/search_workspace 已建) | NSH-49 |
| `venire_quick_review` | 9 (6/3/0) | 1,956 | — | NSH UI + Rust Core | `venire_timeline_core` | 部分迁移 (@venire/ui/quick_review 已建) | NSH-49 |
| `venire_source_contracts` | 9 (6/3/0) | 1,828 | — | Rust Core + 可删除重复实现 | `venire_source_core` | 待收敛 | NSH-47, NSH-48 |
| `venire_window_chrome` | 17 (15/1/3) | 1,657 | ✓ | Platform Adapter | `nsh 原生窗口 / ext` | 部分迁移 (@venire/ui/chrome 已建) | NSH-43 |
| `venire_ui_parity` | 7 (5/1/0) | 1,403 | — | 可删除重复实现 | `无 (测试/比对工具)` | 已完成/工具化 (被 compare_parity.py 替代) | — |
| `venire_swimlane` | 13 (9/4/0) | 1,287 | — | NSH UI + Rust Core | `venire_timeline_core` | 未迁移 | NSH-49 |
| `venire_widget_board` | 5 (4/1/0) | 1,067 | — | NSH UI + Rust Core | `venire_state_core` | 部分迁移 (@venire/ui/widget_board 已建) | NSH-51 |
| `venire_shared_download` | 6 (5/1/0) | 794 | — | Rust Core + 可删除重复实现 | `freya_download_core` | 部分迁移 (@venire/ui/downloads 已建) | NSH-48 |
| `venire_shapes` | 5 (4/1/0) | 583 | — | NSH UI | `无 (Canvas / nsh-m3 形状原语)` | 已覆盖 (@venire/ui/expressive) | — |
| `venire_network_direct` | 4 (3/1/0) | 579 | — | Rust Core + 可删除重复实现 | `venire_xqt_transport / freya_core` | 待收敛 | NSH-48 |
| `venire_contracts` | 7 (4/3/0) | 485 | — | Rust Core + 可删除重复实现 | `venire_state_core` | 待收敛 | NSH-43, NSH-44 |
| `venire_media_ai` | 8 (6/2/0) | 454 | — | Rust Core + Platform Adapter | `venire_model_runtime` | 未迁移 | NSH-48 |
| `venire_undo` | 5 (4/1/3) | 341 | — | Rust Core | `venire_state_core` | 未迁移 | NSH-51 |
| `venire_translation` | 6 (5/1/0) | 292 | — | Rust Core + 可删除重复实现 | `venire_translation_core` | 待收敛 | NSH-48 |
| `venire_native_drag_drop` | 3 (2/1/0) | 283 | — | Platform Adapter | `nsh 原生拖拽宿主` | 未迁移 | — |
| `flutter_gpui_host` | 4 (3/1/0) | 273 | — | Platform Adapter | `venire-wulfperl-native (GPUI Host)` | 已对接 (NSH ext/venire-wulfperl-native) | NSH-43 |
| `venire_request_scheduler` | 2 (1/1/0) | 241 | — | Rust Core + 可删除重复实现 | `venire_xqt_transport / venire_media_core` | 待收敛 | NSH-48 |
| `venire_runtime` | 3 (2/1/0) | 150 | — | 可删除重复实现 | `venire_state_core` | 待收敛 | NSH-44 |
| `venire_secure_store` | 2 (1/1/0) | 83 | — | Platform Adapter | `freya_core / OS Keychain` | 未迁移 | NSH-48 |
| `venire_assets` | 1 (1/0/0) | 36 | — | NSH UI | `无 (静态资源)` | 已覆盖 | — |

## 三、前 10 个迁移收益最高切入点（AC #2）

| 排序 | 目标包/模块组 | 规模 | 关联任务 | 切入理由 |
| ---: | --- | --- | --- | --- |
| 1 | `venire_workspace_bubbles` | 10,225 L / 27 lib | NSH-45, NSH-43 | 已有 venire_bubbles_core 与 FRB/NSHM 双绑定，最先退役重复 Dart 状态栈 |
| 2 | `module_prisma` | 13,787 L / 61 lib | NSH-47, NSH-48 | 体量最大业务模块，按站点逐步收敛至 ptilo-rust + venire_source_core |
| 3 | `venire_novel_reader` | 9,039 L / 24 lib | NSH-46, NSH-43 | 已有 venire_novel_core + NSHM，优先完成宿主字体测量闭环 |
| 4 | `venire_settings_kit` | 9,223 L / 29 lib | NSH-51, NSH-44 | 零内部依赖、高内聚，Schema/索引 Rust 化收益高 |
| 5 | `venire_shared_download` | 794 L / 5 lib | NSH-48 | 体量小、ROI 高，可直接收敛至 freya_download_core 退役重复队列 |
| 6 | `venire_gesture_commands` | 2,765 L / 7 lib | NSH-50 | 零内部依赖，识别与冲突裁决下沉 ptilo-gesture 后双端共享 |
| 7 | `venire_search + venire_quick_review + venire_swimlane` | 5,281 L / 20 lib | NSH-49 | 三包同域内聚，统一走 venire_timeline_core 查询解析与分页游标 |
| 8 | `venire_widget_grid + venire_widget_board + venire_undo` | 5,854 L / 21 lib | NSH-51 | 看板与撤销重做栈高内聚，收敛至 venire_state_core |
| 9 | `venire_translation + venire_network_direct + venire_request_scheduler` | 1,112 L / 9 lib | NSH-48 | 薄胶水层，最适合直接由已有 Rust crate 接管并退役重复逻辑 |
| 10 | `venire_source_contracts + venire_contracts` | 2,313 L / 10 lib | NSH-43, NSH-47 | 解耦关键路径，收敛契约可解锁并行派单 |

## 四、`NSH-43..NSH-51` 双向关联矩阵（AC #3）

| 任务 ID | 关联 `flutter/packages` 与 `flutter/modules` |
| --- | --- |
| `NSH-43` | `flutter_gpui_host`, `venire_contracts`, `venire_media_player`, `venire_novel_reader`, `venire_window_chrome`, `venire_workspace_bubbles`, `module_rossi` |
| `NSH-44` | `venire_bento_detail`, `venire_contracts`, `venire_design_system`, `venire_notifications`, `venire_runtime`, `venire_settings_kit`, `venire_shell_ui`, `venire_side_detail`, `module_ptilo` |
| `NSH-45` | `venire_shell_ui`, `venire_workspace_bubbles` |
| `NSH-46` | `venire_novel_reader`, `module_novel`, `module_rossi` |
| `NSH-47` | `venire_source_contracts`, `module_prisma`, `module_ptilo` |
| `NSH-48` | `venire_diagnostics`, `venire_media_ai`, `venire_media_player`, `venire_network_direct`, `venire_request_scheduler`, `venire_secure_store`, `venire_shared_download`, `venire_source_contracts`, `venire_telegram_ui`, `venire_translation`, `module_fushi`, `module_prisma` |
| `NSH-49` | `venire_quick_review`, `venire_search`, `venire_swimlane`, `module_prisma`, `module_rossi` |
| `NSH-50` | `venire_browser`, `venire_gesture_commands` |
| `NSH-51` | `venire_settings_kit`, `venire_undo`, `venire_widget_board`, `venire_widget_grid` |

## 五、按内聚包派单建议与 Flutter 兼容边界

- **第一批（FRB 解耦与已有 Rust Core 收敛）**：`venire_workspace_bubbles`、`venire_novel_reader`、`venire_window_chrome`（剥离 FRB 绑定，复用 `venire_bubbles_core` / `venire_novel_core`）与 `venire_source_contracts` / `venire_contracts`。
- **第二批（薄胶水退役重复 Dart 逻辑）**：`venire_shared_download`、`venire_translation`、`venire_network_direct`、`venire_request_scheduler`、`venire_runtime`、`module_ptilo`。
- **第三批（高内聚业务域派单）**：
  - 站点域：`module_prisma`（按站点分批切到 `ptilo-rust`）。
  - 设置与看板域：`venire_settings_kit` + `venire_widget_grid` + `venire_widget_board` + `venire_undo`。
  - 检索与泳道域：`venire_search`（注意 GPL-3.0 边界）+ `venire_quick_review` + `venire_swimlane`。
  - 手势与扩展域：`venire_gesture_commands` + `venire_browser`（Otoban `extension_host`）。
- **第四批（UI 原语与平台适配器维持兼容）**：`venire_design_system`、`venire_shapes`、`venire_bento_detail`、`venire_side_detail`、`venire_telegram_ui`、`venire_shell_ui`、`venire_media_player`、`venire_diagnostics`、`venire_notifications`、`venire_native_drag_drop`、`venire_secure_store`、`flutter_gpui_host`。

## 六、结构化数据与自检

- 原始扫描数据：`nsh/migration/docs/nsh-52/dart_inventory_raw.json`
- 完整蓝图 JSON：`nsh/migration/docs/nsh-52/dart-inventory-blueprint.json`
- 本盘点报告：`nsh/migration/docs/nsh-52/dart-inventory-blueprint.md`
