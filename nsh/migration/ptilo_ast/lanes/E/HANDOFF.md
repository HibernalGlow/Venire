# Group E (`library` & `me`) 交接记录

状态：**PARTIAL**（已完成 `MeTinyBadge` 兼容入口复用验证、收藏分段、下载摘要与 9 个 Me 小组件 + `MeFrequentSettingsWidget` 的交互回调/空态/状态切换/跳转参数补齐，以及离线无头行为测试 9/9 通过；未修改生成物、共享出口、宿主、其他分组或图片详情调用链；macOS 无头截图因沙箱禁止绑定本地 dev server 端口受阻，且 `library/` 23 个文件与 `ptilo_me_page.dart` 父级编排尚未接线，故保持 PARTIAL）。

## 1. 源与目标路径

### 源（只读）
- `vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart`
- `vendor/ptilo/flutter/lib/features/me/ptilo_me_content_widgets.dart`
- `vendor/ptilo/flutter/lib/features/me/ptilo_me_downloads_widget.dart`
- `vendor/ptilo/flutter/lib/features/me/ptilo_download_active_strip.dart`
- `vendor/ptilo/flutter/lib/features/me/ptilo_me_control_widgets.dart`
- `nsh/packages/venire-ui/src/components/me/MeTinyBadge.gen.tsx`（直接复用生成产物，未修改）
- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`

### 修改的 E 组独立适配器（`nsh/packages/venire-ui/src/components/me/`）
- `PtiloMeWidgetShell.tsx` — 保持 `MeTinyBadge` 对 `./MeTinyBadge.gen` 的兼容复用（透传 `testID`）；补齐 `PtiloMeWidgetCardShell`（`onCardTap`、`onOpenFullView`、`testID`）、`MeSelectablePill`（`onTap` + `onPress` + `accessibilityState.selected`）、`MeSegmentedGroup`（`testIDPrefix` + `accessibilityState.selected`）、`MeMiniToggle`（`testID` + `accessibilityState.checked`）。
- `PtiloDownloadActiveStrip.tsx` — 移除非响应式的提前 `return null`，改为 JSX 条件渲染以响应空数组与任务状态切换；补充 `testIDPrefix` 供行/重试/打开按钮确定性测试。
- `PtiloMeContentWidgets.tsx` — 补齐：
  - `MeLibraryWidget`：收藏(0)/稍后(1)/历史(2) 响应式分段切换；点击已选中分段、右侧 `›` 按钮或尾卡 `全部` 触发 `onOpenLibrarySection(0|2|3)`（缺省回退 `onOpenLibrary`）；点击预览卡触发 `onOpenDetail(item)`；空数据展示 Dart 对齐空态文案与 `打开收藏库（收藏/稍后再看/历史）` 按钮；1×1 紧凑态复用 `MeTinyBadge` 并绑定 `onCardTap -> onOpenLibrary`。
  - `MeDownloadsWidget`：自动由 `tasks` 推导完成/进行中/失败数与百分比（兼容旧 props）；嵌入 `PtiloDownloadActiveStrip` 并透传 `onOpenTask`/`onRetryTask`；底部复用 `MeTinyBadge` 覆盖 `完成`/`进行中`/`失败` 分支；补齐 `目录`(`onOpenDirectory`)、`刷新`(`onRefresh`)、`重试`(`onRetryAllFailed`) / `队列`(`onOpenDownloads`) 回调及空队列 `100% / 完成 0` 态。
  - `MeQuickReviewWidget`：补齐 `堆叠卡片`(`stack`) / `标准瀑布`(`masonry`) 切换回调 `onChangeLayout` 与 `开始` 按钮 `onOpenQuickReview`。
  - `MeStatisticsWidget` / `MeFollowingArtistsWidget`：补齐整卡与头部跳转回调 `onOpenStats`、`onOpenFollowingUsers` 及零值空态。
- `PtiloMeControlWidgets.tsx` — 补齐：
  - `MeCardStyleWidget`：比例切换（`masonry`/`square`/`portrait`/`landscape`）实时更新标题与 `onChangeAspectMode`，头部触发 `onOpenCardSettings`。
  - `MeAppearanceWidget`：主题模式切换（`system`/`light`/`dark`）实时更新标题与 `onChangeThemeMode`，头部触发 `onOpenThemeSettings`。
  - `MeDockNavWidget`：标签策略切换（`always`/`selected`/`none`）触发 `onChangeLabelDisplayMode`，2 行高度下展示 `MeMiniToggle` 触发 `onToggleSidebarExpanded`，头部触发 `onOpenNavSettings`。
  - `MeSystemQuickWidget`：图床切换（`PIXIV`/`PIXIV_CAT`/`PIXIV_RE`/`PIXIV_NL`）触发 `onChangeImageHostMode`，标题反映 `directConnect`，头部触发 `onOpenNetworkSettings`。
  - `MeFrequentSettingsWidget`：支持 `rows`（空数组展示 `暂无常用设置`）、单行点击 `onSelectRow(id, label)` 及头部 `onOpenSettings`。

### 新增隔离测试与脚本（`nsh/migration/ptilo_ast/lanes/E/`）
- `nsh.json`, `tsconfig.json`, `theme.json -> ../../../../theme.json`
- `App.tsx`, `LaneE.test.tsx`
- `BaselineAuditApp.tsx`, `BaselineAudit.test.tsx`（保留并验证通过）
- `capture_runner.tsx`, `capture.sh`（无头截图脚本，当前沙箱端口绑定受阻）
- `HANDOFF.md`

## 2. 可复现命令

```sh
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh build --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline
# 无头 macOS 截图（需在允许绑定本地端口的环境中执行）：
./capture.sh
```

## 3. 分别计数（结构 / 行为 / 视觉）

- **结构（E 组共 33 个 Dart 文件）**：
  - `bulk-coverage.jsonl` 基线：`me/`（10 文件）`implemented: 2`（`MeTinyBadge`）、`structural: 213`、`unresolved: 589`；`library/`（23 文件）`structural: 290`、`unresolved: 1252`。
  - `manual-ast-audit.json` 中 `me/` 全部 12 组 `reviewCallbacks`（`onCardTap`, `onOpenFullView`, `onTap`, `onOpenLibrary`, `onOpenLibrarySection`, `onOpenDetail`, `onOpenDownloads`, `onOpenQuickReview`, `onOpenStats`, `onOpenFollowingUsers`, `onOpenCardSettings`, `onOpenThemeSettings`, `onToggleSidebarExpanded`, `onOpenNavSettings`, `onOpenNetworkSettings`）均已在独立适配器层补齐，未修改 `.gen.tsx` 或生成器。
- **行为**：
  - `nsh check --offline`：**0 type errors**
  - `nsh build --offline`：**成功**（89.6 KB js / 284.0 KB bytecode）
  - `nsh test --offline`：**9 / 9 passed, 0 failed**（`BaselineAudit.test.tsx` 2/2 + `LaneE.test.tsx` 7/7，覆盖 `MeTinyBadge` 兼容入口复用、收藏分段切换与二次点击跳转参数、下载摘要 4 态与焦点优先级、全部 9 个 Me 小组件 + `MeFrequentSettingsWidget` 回调与空态、浅深主题响应、390px 窄屏边界）。
- **视觉**：
  - **0 / 4 张 macOS 无头截图完成（受阻）**：执行 `./capture.sh`（`nsh test --offline --target macos --headless`）返回 `open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`，因当前沙箱禁止绑定本地 dev server 端口，未绕过权限。
  - 对照真机基线 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 的静态核对差异：
    1. 离线测试使用渐变色块替代真实远程封面图；
    2. `MeAppearanceWidget` 在 Flutter 原图存在底部 8px 溢出，NSH 适配器通过 `overflow-hidden` 与紧凑行距避免复刻该缺陷；
    3. 未包含 `PtiloMePage` 顶部账号卡（`PtiloMeAccountHeader`）和底部导航栏的整页合图。

## 4. 未接线父节点与排除边界

- **未接线父节点 / 待后续补齐**：
  - `ptilo_me_page.dart`（`ptilo_me_page.gen.tsx` 中 `n57` 等父级看板节点）尚未把 9 个小组件接入主页面；
  - `me/` 其余对话框与组件：`ptilo_me_dialogs.dart`、`ptilo_following_users_dialog.dart`、`ptilo_me_profile_dialogs.dart`、`PtiloMotionShowcaseView`、`PtiloDownloadTaskCard`；
  - `library/` 全部 23 个文件（`ptilo_library_and_following_views.dart`、`ptilo_following_view.dart`、`ptilo_watch_later_view.dart`、`ptilo_keep_view.dart`、`ptilo_curation_folders_view.dart`、`ptilo_similarity_page.dart` 等）仅有 `.gen.tsx`，尚无独立适配器。
- **严格只读未改动**：
  - 图片详情完整调用链、`*.gen.tsx`、公共 `index.ts`、`emit.dart`/生成器、宿主 `nsh/workbench/`、其他分组与 `vendor/ptilo`，且未执行 `git commit`。
