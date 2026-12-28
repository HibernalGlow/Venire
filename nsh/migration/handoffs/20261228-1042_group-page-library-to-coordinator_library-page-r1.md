---
id: 20261228-1042_group-page-library-to-coordinator_library-page-r1
from: group-page-library
to: coordinator
task: V28-PAGE-LIBRARY-N1
type: handoff
status: open
created: 2026-12-28 10:42
---

## 摘要

已完成独立 Ptilo 「收藏 / 书库（library）」页面组件 `nsh/workbench/pages/PtiloLibraryPage.tsx` 及独立验证目录 `nsh/migration/screenshots/group_page_library/`，彻底脱离 `nsh/workbench/App.tsx` 的统一网格占位实现。组件已通过 `nsh check --offline`（0 type errors）、`nsh test --offline` 全部交互断言（子分区切换、公开/私密切换、标签筛选条、批量操作工具条、历史时间筛选、站点标签库）。因当前沙箱环境限制 macOS GUI XPC 连接（`nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`），且本机 Zeron CLI IPC 未监听 `127.0.0.1:27654`，**桌面 `1920×1209` 与移动 `585×1209` 截图与 4-Panel 对比尚未完成**，如实标记为 **`PARTIAL`**。

## 真实 Flutter 基线与源码核对

- `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`
- 已核对基线截图：
  - 桌面：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png`（1920×1209）
  - 移动：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png`（585×1209）
- 已对照 Dart 真源：
  - `ptilo_library_sections.dart`
  - `ptilo_library_bookmarks.dart`
  - `ptilo_library_filter_and_grid.dart`
  - `ptilo_curation_folders_view.dart`
  - `ptilo_keep_view.dart` / `ptilo_library_keep_section.dart`
  - `ptilo_library_history_filter.dart`
  - `ptilo_site_tag_panel.dart`
  - `ptilo_bookmark_mirror_panel.dart` / `ptilo_library_and_following_views.dart`

## 已还原区块

1. **顶栏与 5 分区 Connected Group 切换**：支持 `bookmarks`（收藏镜像）、`curation`（策展夹）、`keep`（Keep 暂存）、`history`（历史记录）、`cache`（本地缓存）切换，桌面单行、移动双行（对齐 `tab-library.png`）。
2. **收藏镜像控制卡**：公开/私密切换（`公开收藏`/`私密收藏`）、同步状态与时间戳（`未校准完 · 本地 1980 件`、`上次同步 ...`）、在线/本地切换、刷新按钮、搜索输入框、排序胶囊、标签筛选入口。
3. **筛选与整理工具条**：站点锁定胶囊（`仅看 Pixiv`）、`筛选`、`排序 ▾`、`多选作品`、`整理收藏与标签`。
4. **可折叠标签筛选条**与**批量操作工具条**：高频标签计数筛选；多选模式下支持全选/反选、批量移入策展夹、批量加入 Keep、批量取消收藏。
5. **多列瀑布流书签网格**：桌面 5 列 / 移动 2 列自适应，角标（页数、`系列`、`R-18`、`AI`）、高亮边框、底部渐暗遮罩、标题、`#tag`、画师头像与名称、收藏数、快捷收藏心形按钮。
6. **其余 4 个专属子分区**：策展画单（搜索、分组 chips、新建画单、文件夹卡片）、Keep 暂存（独立说明卡、排序、移出 Keep）、浏览历史（搜索、时间筛选 `全部时间/今天/昨天/近 7 天/更早`、画廊/列表切换、清空历史）、本地缓存与站点标签面板（镜像统计卡、收藏/屏蔽/白名单正则模式、添加与移除标签）。
7. **共享配置兼容**：导出与 `FreyaSharedStore` / `LivePtiloArtwork` 结构兼容的 `LibrarySharedStoreLike` 与 `LibraryArtworkItem` 接口，避免独立验证目录引入原生 FFI 依赖 `venire-ptilo-native`。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` -> 退出码 `0`（`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_library/`）-> 退出码 `0`（`✓ No type errors in .`）
- `nsh test --offline` -> 退出码 `1`（2 tests: `1 passed, 1 failed`；交互测试 **PASS**，截图测试提示 `a screenshot needs a real platform, which draws the app: run the test with --target`）
- `nsh test --offline --target macos --headless` -> 沙箱阻塞（macOS XPC `Connection Invalid error for service com.apple.hiservices-xpcservice`，`nsh-macos-host` 60s 超时）

## 涉及改动文件

- `nsh/workbench/pages/PtiloLibraryPage.tsx`（新建）
- `nsh/migration/screenshots/group_page_library/{nsh.json,tsconfig.json,App.tsx,LibraryPage.test.tsx,assets/art_*.jpg}`（新建独立验证目录）
- `nsh/migration/handoffs/20261228-1042_group-page-library-to-coordinator_library-page-r1.md`（本文件）

## 阻塞与后续步骤（供 coordinator / 非沙箱终端执行）

1. 未触碰 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
2. 请在允许 macOS GUI XPC 的非沙箱本地终端运行：
   ```sh
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_library
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
     nsh/library_desktop_r1.png compare/library_desktop_4panel.png "Ptilo Library Desktop"
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png \
     nsh/library_mobile_r1.png compare/library_mobile_4panel.png "Ptilo Library Mobile"
   ```
3. 补齐 4-Panel `MAE` 与 `Match(<=12)` 后再由 `coordinator` 决定是否合入 `nsh/workbench/App.tsx` 与更新 `nsh/migration/ledger/`。
