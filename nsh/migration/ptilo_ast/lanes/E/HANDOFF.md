# Group E (`library` & `me`) 交接记录

状态：**PARTIAL**（已登记 Backlog.md 任务卡 `NSH-9` 并投递 `nsh/migration/handoffs/20261227-2125_group-e-to-coordinator_me-and-library-wave1.md`；已完成 `MeTinyBadge` 兼容入口复用、收藏分段、下载摘要、9 个 Me 小组件 + `MeFrequentSettingsWidget` 及 4 个 `library/` 核心视图适配器，离线无头测试 **12 / 12 passed**；因沙箱禁止调用 `/Users/glow/.local/zeron-cli/zeron` 与绑定本地 dev server 端口，macOS 无头截图受阻，且 `library/` 其余 19 个文件与 `ptilo_me_page.dart` 父级编排尚未接线，保持 PARTIAL）。

## 1. 源与目标路径

### 源（只读）
- `vendor/ptilo/flutter/lib/features/me/{ptilo_me_widgets,ptilo_me_content_widgets,ptilo_me_downloads_widget,ptilo_download_active_strip,ptilo_me_control_widgets}.dart`
- `vendor/ptilo/flutter/lib/features/library/{ptilo_following_quick_filter_strip,ptilo_watch_later_view,ptilo_library_keep_section,ptilo_library_sections}.dart`
- `nsh/packages/venire-ui/src/components/me/MeTinyBadge.gen.tsx`（直接复用生成产物，未修改）
- `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-me.png`

### 修改 / 新增的 E 组独立适配器
- `nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`（325 行）
- `nsh/packages/venire-ui/src/components/me/PtiloDownloadActiveStrip.tsx`（271 行）
- `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgets.tsx`（665 行）
- `nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`（395 行）
- `nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx`（698 行）— 覆盖 `PtiloFollowingQuickFilterStripAdapter`、`PtiloWatchLaterTriageListAdapter`、`PtiloLibraryKeepHeaderAdapter`、`PtiloLibraryHistoryListAdapter`。

### 隔离测试、Backlog.md 与 Handoff 产物
- `nsh/migration/ptilo_ast/lanes/E/{nsh.json,tsconfig.json,theme.json,App.tsx,LaneE.test.tsx,BaselineAuditApp.tsx,BaselineAudit.test.tsx,LibraryApp.tsx,LibraryAdapters.test.tsx,capture_runner.tsx,capture.sh,HANDOFF.md}`
- `backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`
- `nsh/migration/handoffs/20261227-2125_group-e-to-coordinator_me-and-library-wave1.md`

## 2. 可复现命令

```sh
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh build --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline
# 无头 macOS 截图（需在允许 Zeron CLI 与本地端口绑定的终端运行）：
./capture.sh
```

## 3. 分别计数（结构 / 行为 / 视觉）

- **结构（E 组 33 文件）**：
  - `bulk-coverage.jsonl` 基线：`me/`（10 文件：`implemented: 2`、`structural: 213`、`unresolved: 589`）；`library/`（23 文件：`structural: 290`、`unresolved: 1252`）。
  - 本轮独立适配器已覆盖 `me/` 全部 12 组 `reviewCallbacks`（9 个小组件 + `PtiloDownloadActiveStrip` + `MeFrequentSettingsWidget`）及 `library/` 4 个核心组件（关注快捷筛选条、稍后再看分拣列表、本地留存头部、浏览历史列表）。
- **行为**：
  - `nsh check --offline`：**0 type errors**
  - `nsh build --offline`：**成功**（89.6 KB js / 284.0 KB bytecode）
  - `nsh test --offline`：**12 / 12 passed, 0 failed**（`BaselineAudit.test.tsx` 2/2、`LaneE.test.tsx` 7/7、`LibraryAdapters.test.tsx` 3/3）。
- **视觉**：
  - **0 / 4 张 macOS 无头截图通过（受阻）**：沙箱内执行 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`，执行 `./capture.sh` 返回 `cannot start a dev server: Operation not permitted (os error 1)`；未绕过权限。

## 4. 未接线父节点与排除边界

- **未接线父节点 / 待后续补齐**：
  - `ptilo_me_page.dart`（`ptilo_me_page.gen.tsx` 父级看板编排）、`me/` 对话框（`ptilo_me_dialogs`、`ptilo_following_users_dialog`、`ptilo_me_profile_dialogs`）及 `library/` 其余 19 个文件（`ptilo_library_and_following_views`、`ptilo_following_view`、`ptilo_keep_view`、`ptilo_curation_folders_view`、`ptilo_similarity_page`、`ptilo_site_tag_panel` 等）。
- **严格只读未改动**：
  - 图片详情完整调用链、`*.gen.tsx`、公共 `index.ts`、生成器、宿主 `nsh/workbench/`、其他分组、其他 `backlog/tasks/nsh-[1-8].md` 与 `vendor/ptilo`，未执行 `git commit`。
