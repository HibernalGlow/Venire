# Handoff: 20261230-r186_hel-port-prisma-ui2

- **Task**: `【V29-R186-HEL-PORT-PRISMA-UI2】` module_prisma CreatorUI 详情与账户（补发）
- **Status**: ✅ 代码已完成；`nsh check` 在沙盒 Shell 下报 `run cargo metadata: No such file or directory (os error 2)`（未找到 `cargo` 可执行文件），已通过静态规则核对。

## 改动文件
- `nsh/workbench/src/flutter_parity/module_prisma/creator_pages.tsx`（562 行，<=580）
  - 1:1 移植 `creator_profile_page.dart` 与所引用的 `creator_profile_identity_controls.dart` 辅助函数。
  - 导出：`VenireTopWorkspaceTabMode`、`VenireTopWorkspaceItemPlacement`、`VenireTopWorkspaceConfig`、`VenireTopWorkspaceTabOption`、`VenireTopWorkspaceActionSpec`、`VenireCreatorPageHost`、`resolveCreatorPixivUserId`、`creatorLinkTargetUrl`、`extractCreatorReportMetadata`、`CreatorProfileSection`、`CreatorProfilePageProps`、`CreatorProfilePage`。
  - 全量重导出 `creator_pages_part2.tsx` 的全部公开符号。
- `nsh/workbench/src/flutter_parity/module_prisma/creator_pages_part2.tsx`（466 行，<=580）
  - 1:1 移植 `creator_work_detail_page.dart` 与 `pawchive_accounts_sheet.dart`。
  - 导出：`buildCreatorWorkReaderRequest`、`CreatorWorkImageGalleryPageProps`、`CreatorWorkImageGalleryPage`、`CreatorWorkDetailPageProps`、`CreatorWorkDetailPage`（含静态 `isVideoUrl`）、`PawchiveAppSettings`、`PawchiveSyncResult`、`PawchiveAccountsStoreLike`、`PawchiveSyncServiceLike`、`PawchiveAccountsSheetProps`、`PawchiveAccountsSheetOptions`、`registerPawchiveAccountsSheetPresenter`、`showPawchiveAccountsSheet`、`PawchiveAccountsSheet`。

## API 铁律核对
1. `from "nsh"` 仅使用 `Scroll` / `View` / `Input` / `cleanup`（无 `ScrollView` / `Pressable` / `TextInput` / `onCleanup`）。
2. 引用 `@venire/ui` 均使用 4 层相对路径 `../../../../packages/venire-ui/src/...`。
3. `nsh-m3` `IconButton` 的 `accessibilityLabel` 均为 `() => string`；普通 `<View role="button">` 传 `string`；`Image` 未传 `resizeMode`；未使用 `Slider`。
4. 单文件均 `<= 580` 行（562 / 466），未删改既有 `export`，未触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`AGENTS.md` 共享热点及 `done_queue.jsonl`。

## 后续建议
- 在具备 `cargo` 的宿主终端（如 Zeron）运行：
  `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 ../../build/nsh/nsh-latest/bin/nsh check --offline --format json`
  以完成最终编译级验收（并顺便关注既存 `creator_list_and_filter.tsx` 的 3 处 `../../../packages/venire-ui` 与 `onCleanup`）。
