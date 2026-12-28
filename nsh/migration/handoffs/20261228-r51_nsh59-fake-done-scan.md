---
id: 20261228-r51_nsh59-fake-done-scan
from: group-audit-r51
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-28 18:55
---

## 摘要

完成 `backlog/tasks/nsh-59`（R51 巡检）：对 `nsh/workbench/pages/`（10 个非测试文件）与 `nsh/packages/venire-ui/src/components/`（537 个非测试文件，含子目录共 544 个文件）执行源码级静态扫描，精准定位空/缺失 `onPress` 回调、静态假数据兜底/未接入报错遮蔽、未接 `~/.freya/` 持久化与零 Rust/`nshm`/`venire_state_core` 直连、33 个遗留 `.gen.tsx`（含 255 行 `bulk_emit` / `⟦nX⟧` 占位），以及 4 个超过 `AGENTS.md` 1000 行上限的页面文件。

> 注：本轮为只读源码巡检，未修改任何源码文件，未执行 `git commit`。由于本次未触发 UI 修改且 `/Users/glow/.local/zeron-cli/zeron status` 返回引擎未启动，故本轮不标记 `VERIFIED`，仅提交可执行缺陷清单供总控拆回对应任务卡。

## 实测与环境证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）— `Mode: local only`，`Engine: not running`，`IPC: not listening on 127.0.0.1:27654`；WARN：`cannot read the IPC token path=/Users/glow/.zeron/ipc-token error=Operation not permitted (os error 1)`。
- **扫描范围**：`547` 个非测试 `.ts/.tsx` 源码文件（`pages`: 10，`components`: 537）。
- **核心量化指标**：
  - 引用 `nshm` / `venire_state_core` / `PtiloBackend` / `invokeRust` / `rustRpc` / `rpcClient` 的文件数：**`0 / 547`**（页面层仅通过 `../src/ptiloBackend` / `../src/freyaSharedStore` 桥接，组件层零 Rust Core 直连）。
  - 引用 `~/.freya/` / `freyaSharedStore` / `freya_defaults` 的文件数：`39`（pages `6`、components `33`），但 `PtiloLibraryPage.tsx` 默认仍依赖静态 fixtures。
  - 空回调（`() => {}` / `undefined` / `null` / `void 0`）：**`3` 处**（均在 `PtiloQuickReviewPageAdapter.tsx`）。
  - 缺失 `onPress` 的可点击 `IconButton`：**`6` 处**（已逐行实读复核，剔除正则误报）。
  - 遗留 `.gen.tsx` 文件：**`33` 个**（非测试），共含 **`255` 行** `bulk_emit` / `⟦nX⟧` 占位桩。
  - 超过 `AGENTS.md` 1000 行上限的页面：**`4` 个**。
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（纯只读源码巡检任务 `NSH-59`）。

## 一、P0：空回调与缺失 `onPress`（死按钮）

| # | 文件与行号 | 现状代码 / 问题 | 原版 Dart 对照 | 建议归属任务卡 |
|---|-----------|----------------|---------------|---------------|
| 1 | `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx:312` | `onNextBatch={() => {}}` 空回调 | `vendor/ptilo/flutter/lib/features/quick_review/ptilo_scoped_quick_review.dart` | `NSH-54` |
| 2 | `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx:313` | `onPreviousBatch={() => {}}` 空回调 | `vendor/ptilo/flutter/lib/features/quick_review/ptilo_scoped_quick_review.dart` | `NSH-54` |
| 3 | `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx:318` | `onOpenSettings={() => {}}` 空回调 | `vendor/ptilo/flutter/lib/features/quick_review/ptilo_scoped_quick_review.dart` | `NSH-54` |
| 4 | `nsh/workbench/pages/PtiloLibraryPage.tsx:524` | 左侧窄轨 `railItems.map` 的 `<IconButton accessibilityLabel={it.label}>` 无 `onPress` | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-40` |
| 5 | `nsh/workbench/pages/PtiloLibraryPage.tsx:533` | `<IconButton accessibilityLabel="快捷设置">` 无 `onPress` | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-40` |
| 6 | `nsh/workbench/pages/PtiloLibraryPage.tsx:536` | `<IconButton accessibilityLabel="展开侧栏">` 无 `onPress` | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-40` |
| 7 | `nsh/workbench/pages/PtiloLibraryPage.tsx:591` | 移动端顶栏 `<IconButton accessibilityLabel="设置">` 无 `onPress` | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-40` |
| 8 | `nsh/workbench/pages/PtiloLibraryPage.tsx:594` | 移动端顶栏 `<IconButton accessibilityLabel="多窗口">` 无 `onPress` | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-40` |
| 9 | `nsh/workbench/pages/PtiloDiscoverPage.tsx:358` | 顶栏 `<IconButton accessibilityLabel="更多" variant="tonal">` 无 `onPress` | `vendor/ptilo/flutter/lib/features/discover/ptilo_discover_view.dart` | `NSH-13` / `NSH-40` |

## 二、P0：静态假数据兜底 / 明确未接入后端或 `~/.freya/`

| # | 文件与行号 | 现状问题 | 原版 Dart / 契约对照 | 建议归属任务卡 |
|---|-----------|---------|---------------------|---------------|
| 1 | `nsh/workbench/pages/PtiloLibraryPage.tsx:79-94` + `ptilo_library_page_fixtures.tsx`（392L） | 导入并默认使用 `DEFAULT_BOOKMARKS` / `DEFAULT_FOLDERS` / `DEFAULT_GROUPS` / `DEFAULT_HISTORY` / `DEFAULT_MIRROR_STATS` / `DEFAULT_PRIVATE_BOOKMARKS` / `DEFAULT_SITE_TAGS` 静态样例数据 | `vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart` | `NSH-9` / `NSH-48` |
| 2 | `nsh/workbench/pages/PtiloMePage.tsx:746` | 显式文案 `"暂无下载任务 · 未接入实时下载队列"` | 下载队列需接真实 Rust / `~/.freya/` 状态 | `NSH-48` |
| 3 | `nsh/workbench/pages/ptilo_me_page_parts.tsx:244` | 断开状态徽章显式文案 `"未接入"` | 需接入真实站点/账号状态 | `NSH-9` / `NSH-48` |
| 4 | `nsh/workbench/pages/PtiloRecommendPage.tsx:1646` | 空态提示 `"当前未接入实时数据流，点击刷新拉取推荐批次"` | 推荐页实时流与自动刷新 | `NSH-14` / `NSH-32` |
| 5 | `nsh/workbench/pages/PtiloSettingsPage.tsx`（1034L） | `backend=False`（未直连 `ptiloBackend` / `nshm`），仅引用 `freyaSharedStore` / `freya_defaults` | 需接 Rust 设置 Schema 与 `~/.freya/` 写回校验 | `NSH-51` / `NSH-58` |
| 6 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:204` | 未传 `ensureBody` 时返回 `{ read: null, error: "未接入 novel.read" }` | `NSH-46` / `NSH-60`（`venire_novel_nshm`） | `NSH-46` / `NSH-60` |
| 7 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:59` | 默认提示 `"当前宿主尚未接入 Otoban WebView 扩展，可在桌面或已集成环境使用。"` | Otoban WebView 扩展宿主 | `NSH-50` |
| 8 | `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:336` | 默认提示 `"当前分区尚未接入数据源，请通过 bodySlot 传入视图内容或点击刷新。"` | `vendor/ptilo/flutter/lib/features/x/` | `NSH-29` |
| 9 | `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx:322` | `catch { return [...defaults]; }` 静默吞掉 JSON 解析错误并回退默认模块顺序（无错误日志/上报） | `~/.freya/` 持久化配置校验 | `NSH-53` / `NSH-58` |
| 10 | `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx:370` | `catch { return { available: false, theme: { cssVars: { ...buildStaticFallbackCssVars(...) } } }; }` 吞掉 `M3.theme()` 异常并回退静态变量（仅注释说明 test runner 场景） | `nsh-m3 0.3.3` 运行时主题桥接 | `NSH-36` / `NSH-37` |
| 11 | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter.ts:75` | `catch { return undefined; }` 静默吞掉读取/解析异常 | `~/.freya/` 设置读写校验 | `NSH-51` / `NSH-58` |
| 12 | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx:98` | 注释注明无 resolver 时把 `file://` 当 `mock-local` 同步接受 | 下载缩略图真实本地解析 | `NSH-48` |
| 13 | `nsh/packages/venire-ui/src/components/x/ptilo_x_flare_home.tsx:129,170` | 注释仍标明 X 帖子详情 / 用户主页为 `stub` | X 分区详情与主页 | `NSH-29` |

## 三、P0：遗留 `.gen.tsx` 占位壳（33 个非测试文件 / 255 行 `bulk_emit` 或 `⟦nX⟧`）

按目录分布：

- `nsh/packages/venire-ui/src/components/settings/`：**20 个 `.gen.tsx`（206 行占位）**
  - `ptilo_settings_ai_translate_live_stage.gen.tsx`（127L / 12 stub）— 对照 `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_ai_translate_live_stage.dart`
  - `ptilo_settings_ai_translate_stage_canvas.gen.tsx`（117L / 14 stub）— 对照 `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_ai_translate_stage_canvas.dart`
  - `ptilo_settings_appearance_live_stage.gen.tsx`（174L / 17 stub）
  - `ptilo_settings_bento_home.gen.tsx`（245L / 13 stub）
  - `ptilo_settings_bento_interaction_tiles.gen.tsx`（155L / 13 stub）
  - `ptilo_settings_bento_visual_tiles.gen.tsx`（272L / 16 stub）
  - `ptilo_settings_bookmark_novel_download_stage.gen.tsx`（155L / 10 stub）
  - `ptilo_settings_browse_stage.gen.tsx`（136L / 8 stub）
  - `ptilo_settings_cards_live_stage.gen.tsx`（92L / 4 stub）
  - `ptilo_settings_control_stage.gen.tsx`（30L / 2 stub）
  - `ptilo_settings_danmaku_shape_stage.gen.tsx`（154L / 11 stub）
  - `ptilo_settings_detail_scaffold.gen.tsx`（109L / 1 stub）
  - `ptilo_settings_download_live_stage.gen.tsx`（165L / 14 stub）
  - `ptilo_settings_download_workbenches.gen.tsx`（89L / 5 stub）
  - `ptilo_settings_extra_dialog_parts.gen.tsx`（108L / 18 stub）
  - `ptilo_settings_feature_dialog_parts.gen.tsx`（290L / 30 stub）
  - `ptilo_settings_l10n.gen.tsx`（31L / 6 stub）
  - `ptilo_settings_mute_live_stage.gen.tsx`（72L / 3 stub）
  - `ptilo_settings_navigation_glyphs.gen.tsx`（66L / 1 stub）
  - `ptilo_settings_navigation_live_stage.gen.tsx`（183L / 8 stub）
  - **建议归属**：`NSH-37` / `NSH-51` / `NSH-65`（l10n）
- `nsh/packages/venire-ui/src/components/detail/translation/`：**6 个 `.gen.tsx`（34 行占位）**
  - `ptilo_content_translation.gen.tsx`（49L / 2 stub）
  - `ptilo_detail_translation_action.gen.tsx`（57L / 5 stub）
  - `ptilo_detail_translation_credentials.gen.tsx`（26L / 4 stub）
  - `ptilo_detail_translation_scope.gen.tsx`（59L / 1 stub）
  - `ptilo_detail_translation_settings.gen.tsx`（115L / 11 stub）
  - `ptilo_translation_route_editor.gen.tsx`（79L / 11 stub）— 对照 `vendor/ptilo/flutter/lib/features/detail/translation/ptilo_translation_route_editor.dart`
  - **建议归属**：`NSH-57`
- `nsh/packages/venire-ui/src/components/detail/`：**5 个 `.gen.tsx`（6 行占位）**
  - `ptilo_detail_expressive_follow_button.gen.tsx`（42L / 2 stub）— 对照 `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_expressive_follow_button.dart`
  - `ptilo_detail_illust_danmaku.gen.tsx`（14L / 1 stub）
  - `ptilo_detail_illust_modes.gen.tsx`（129L / 1 stub）— 对照 `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart`
  - `ptilo_detail_image_interaction_card.gen.tsx`（18L / 1 stub）
  - `ptilo_detail_live_host.gen.tsx`（40L / 1 stub）
  - **建议归属**：`NSH-4` / `NSH-53`
- `nsh/packages/venire-ui/src/components/dialogs/iqdb/`：**1 个 `.gen.tsx`（7 行占位）**
  - `ptilo_iqdb.gen.tsx`（67L / 7 stub）— 对照 `vendor/ptilo/flutter/lib/features/dialogs/iqdb/ptilo_iqdb.dart`
- `nsh/packages/venire-ui/src/components/shaft_rank_cards/`：**1 个 `.gen.tsx`（0 行占位，但未去 `.gen` 后缀）**
  - `PtiloShaftRankBadge.gen.tsx`（21L / 0 stub）
- 另：`nsh/packages/venire-ui/src/components/search_workspace/` 仍有 **2 行** `bulk_emit` / `⟦` 残留（待核销到 `NSH-56`）。

## 四、P1：超过 `AGENTS.md` 1000 行红线的页面文件

| 文件 | 行数 | 超限 |
|------|------|------|
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | `1993` | +993 |
| `nsh/workbench/pages/PtiloFollowingPage.tsx` | `1844` | +844 |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | `1768` | +768 |
| `nsh/workbench/pages/PtiloSettingsPage.tsx` | `1034` | +34 |

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261228-r51_nsh59-fake-done-scan.md`
- 未改动任何源码文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/` 或 `*.gen.ts`。

## 需要对方处理的事项 / 建议拆分顺序

- [ ] **立即补齐死按钮**：优先派修 `PtiloQuickReviewPageAdapter.tsx:312-318`（`NSH-54`）、`PtiloLibraryPage.tsx:524,533,536,591,594`（`NSH-9`）与 `PtiloDiscoverPage.tsx:358`（`NSH-13`）。
- [ ] **清零 33 个 `.gen.tsx`**：优先波次 `settings/`（20 个）→ `detail/translation/`（6 个，`NSH-57`）→ `detail/`（5 个，`NSH-53`）→ `iqdb` 与 `PtiloShaftRankBadge.gen.tsx`。
- [ ] **剥离静态 fixtures 与显式“未接入”**：将 `PtiloLibraryPage.tsx` 默认数据源从 `ptilo_library_page_fixtures.tsx` 切换为真实后端 + `~/.freya/`；推进 `NSH-48`（下载队列/Freya 存储）、`NSH-46`/`NSH-60`（`novel.read`）、`NSH-51`（Settings 后端）。
- [ ] **拆解超 1000 行页面**：按模块化红线拆分 `PtiloDiscoverPage.tsx`、`PtiloFollowingPage.tsx`、`PtiloRecommendPage.tsx`、`PtiloSettingsPage.tsx`。
