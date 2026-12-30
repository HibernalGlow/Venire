# 20261231-r219b-hel-clean-detail-c

- **任务卡**: `【V29-R219B-HEL-CLEAN-DETAIL-C】详情组件禁用 NSH API 闭环清理 C（剩余文件）`
- **状态**: `BLOCKED_TEST_ENV`（本批剩余 82 个源码文件清理及静态复扫零残留已完成；`nsh test` 在当前沙盒环境返回 `error File exists (os error 17)` 未产出通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅修改本批 40 个存在残留的文件与新增本回执，保留工作区 Batch A/B 既有改动未触碰）

## 批次边界与防重叠说明

- **已由 Batch A（字母序前 8）覆盖**：`DetailGlyph.test.ts`、`DetailGlyph.tsx`、`DetailLaneBPrimitives.tsx`、`PtiloAiCompareViewer.test.tsx`、`PtiloArtistMangaSeriesSectionAdapter.tsx`、`PtiloArtistNovelSeriesSectionAdapter.tsx`、`PtiloArtistWorkspaceProfileAdapter.tsx`、`PtiloComicChaptersModule.tsx`（本轮未触碰）。
- **已由 Batch B（字母序后 8）覆盖**：`ptilo_site_detail.tsx`、`ptilo_site_detail_sections.tsx`、`ptilo_tag_category_badges.tsx`、`ptilo_tag_meaning_sheet.tsx`、`ptilo_ugoira_settings.tsx`、`reader_detail_adapter_contract.ts`、`side_detail_media_parity.tsx`、`side_detail_shell_parity.tsx`（本轮未触碰）。
- **Batch C（本批）**：`nsh/packages/venire-ui/src/components/detail/` 其余 **83 个**非测试源码文件。
- **跨包契约例外（未修改）**：`detail_tokens.ts` 导出的 `VenireDetailScheme` 接口包含 `errorContainer` / `onErrorContainer` / `outline` 字段，被 `discover/`、`reactions/`、`shaft_rank_cards/`、`search_workspace/` 等多处外部模块引用，本轮保持不改动以避免破坏跨包类型契约。

## 本批清理明细（共修改 40 个文件、169 处替换）

1. **禁用颜色 token 替换（5 文件、9 处）**
   - `ptilo_detail_bento_sections.tsx`：`s().errorContainer` → `s().error`、`s().outline` → `s().outlineVariant`（2 处）
   - `ptilo_detail_module_order_editor.tsx`：`theme().scheme.outline` → `theme().scheme.outlineVariant`（2 处）
   - `ptilo_detail_ugoira_player.tsx`：`theme().scheme.errorContainer` → `theme().scheme.error`、`theme().scheme.onErrorContainer` → `theme().scheme.onError`（2 处）
   - `ptilo_image_load_frame_settings_card.tsx`：`theme().scheme.outline` → `theme().scheme.outlineVariant`（1 处）
   - `ptilo_manga_series_workspace_host.tsx`：`theme().scheme.errorContainer` → `theme().scheme.error`、`theme().scheme.onErrorContainer` → `theme().scheme.onError`（2 处）

2. **禁用 `role=` 移除及 `<View onPress=...>` → `<View onClick=... style={{ cursor: "pointer", ... }}>` 替换（38 文件，含与上重叠的 3 文件）**
   - `PtiloDetailCommentsParts.tsx`（2）
   - `PtiloDetailMedia.tsx`（10）
   - `PtiloDetailMediaModules.tsx`（1）
   - `PtiloDetailMediaModulesParts.tsx`（2）
   - `PtiloDetailSidebarModeSwitcher.tsx`（2）
   - `PtiloDetailSidebarModes.tsx`（2）
   - `PtiloDetailSidebarResizeHandle.tsx`（10）
   - `PtiloDetailSidebarTabsAndOrder.tsx`（2）
   - `PtiloDetailTagGroupsParts.tsx`（4）
   - `PtiloDetailTranslateAction.tsx`（4）
   - `VenireDetailBentoSurface.tsx`（4）
   - `VenireDetailIdentityActionCard.tsx`（16）
   - `VenireDetailTagChip.tsx`（2）
   - `VenireDetailThumbnailDockPill.tsx`（2）
   - `bento_bookmark_cue_parity.tsx`（4）
   - `bento_detail_media_parity.tsx`（4）
   - `bento_detail_surfaces_parity.tsx`（8）
   - `ptilo_action_controls.tsx`（2）
   - `ptilo_ai_compare_viewer.tsx`（2）
   - `ptilo_ai_compare_viewer_parts.tsx`（7；含 `<Text role="header">` 1 处）
   - `ptilo_artist_hero_banner.tsx`（6）
   - `ptilo_artist_platform_identities.tsx`（5）
   - `ptilo_artist_related_sheet.tsx`（7）
   - `ptilo_artist_selection_bar.tsx`（9）
   - `ptilo_artist_workspace.tsx`（6）
   - `ptilo_detail_bento_cards.tsx`（4）
   - `ptilo_detail_bento_sections.tsx`（6）
   - `ptilo_detail_comments_pane.tsx`（2）
   - `ptilo_detail_download_feedback.tsx`（2；保留工作区既有 `M` 改动，仅移除 L169、L196 的 `role="button"`）
   - `ptilo_detail_expressive_follow_button.tsx`（1）
   - `ptilo_detail_illust_modes.tsx`（3）
   - `ptilo_detail_image_interaction_card.tsx`（1）
   - `ptilo_detail_live_host.tsx`（3）
   - `ptilo_detail_live_settings_sheet.tsx`（1）
   - `ptilo_detail_module_order_editor.tsx`（2）
   - `ptilo_detail_novel_inspector.tsx`（1）
   - `ptilo_detail_ugoira_player.tsx`（3）
   - `ptilo_detail_ugoira_player_parts.tsx`（8；含 `<Text role="status">` 1 处）

## 静态扫描复核（零残留）

扫描范围：Batch C 82 个源码文件（不含 `detail_tokens.ts` 跨包接口契约例外）。
扫描规则：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`role=`、`id=`、`errorContainer`、`onErrorContainer`、`.outline`、`fit=`、`<View>` 上 `onPress=`。

- `TOTAL RESIDUE HITS: 0`
- 裸 color token 字符串：`0`
- `<Button>` / `<Chip>` 上的 `onPress` 属 `nsh-m3` 合法 prop，保留未动。

## 定向测试与环境阻塞记录

1. **目录关联**：
   - `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`。
2. **Zeron CLI 检查**：
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）。
3. **定向 NSH 测试（`nsh/workbench` 目录）**：
   ```bash
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
   ```
   → `exit_code: 1`，stderr: `error File exists (os error 17)`（与批次 A/B 相同沙盒环境阻塞）。

## 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，不涉及 Flutter/NSH 页面视觉截图对比，未生成四联图。
- **待调度者/宿主终端补跑验证**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```
  退出码 `0` 后再由协调者决定是否标为 `VERIFIED`。
