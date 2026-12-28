# [V28-PREP-DETAIL-NEON-R1] 图片详情页组件（含自定义、桌面+移动双端）只读深度预审计

- **任务编号**：`V28-PREP-DETAIL-NEON-R1`
- **角色**：`group-page-me` → `coordinator` / `Neon`
- **状态**：`COMPLETE`（只读预审计，未修改任何业务代码）
- **基线时间**：2026-12-28 12:55（对应 13:57 额度恢复后 `Neon` 开工）
- **边界核查**：仅新增本 handoff 文件；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 及任何业务代码；未执行 `git commit`。

---

## 一、全量代码与基线资产盘点

### 1.1 NSH `detail/`（`nsh/packages/venire-ui/src/components/detail/`）
- **手写核心文件（15 个）**：
  | 文件 | 行数 | 职责 |
  | --- | ---: | --- |
  | `PtiloImageDetailPage.tsx` | 404 | 独立图片详情页壳（含 `wideLayout` 双栏/单栏切换） |
  | `VenireDetailIdentityActionCard.tsx` | 399 | 标题/作者胶囊/Pixiv 跳转/关注/系列 pill/ConnectedButtonGroup/翻译 pill |
  | `VenireDetailBentoSurface.tsx` | 360 | Bento 卡片容器、Canvas 领结徽章（`sunny` / `clover4Leaf`）、折叠标题栏、`VenireDetailCollapsePill` |
  | `VenireDetailTagChip.tsx` | 140 | 四态语义圆角标签芯片（`favorite`/`accent`/`normal`/`blocked`） |
  | `VenireDetailThumbnailDockPill.tsx` | 99 | 移动端缩略图 Dock pill + `1/N` 计数器 |
  | `DetailGlyph.tsx` | 41 | 轻量自绘矢量图标封装（待迁移 `nsh-m3/icons/rounded`） |
  | `DetailLaneBPrimitives.tsx` | 412 | Lane B 基础原语 |
  | `detail_tokens.ts` | 433 | 详情页配色方案与 `detailHexAlpha`/`detailHeartBounceScale`（含 **79** 个硬编码 hex 色值） |
  | `PtiloDetailTranslateAction.tsx` | 120 | 翻译动作按钮 |
  | `PtiloArtistMangaSeriesSectionAdapter.tsx` | 224 | 画师漫画系列区块 |
  | `PtiloArtistNovelSeriesSectionAdapter.tsx` | 479 | 画师小说系列区块 |
  | `PtiloArtistWorkspaceProfileAdapter.tsx` | 428 | 画师工作区资料卡 |
  | `PtiloMangaSeriesWorkspaceAdapter.tsx` | 805 | 漫画系列工作区 |
  | `PtiloNovelExternalOpenAdapter.tsx` | 508 | 小说外部打开适配 |
  | `index.ts` | 35 | barrel 导出 |
- **生成脚手架（59 个 `.gen.tsx`）**：含 `ptilo_detail_module_order_editor.gen.tsx` (51L)、`ptilo_detail_spatial_dock.gen.tsx` (146L)、`ptilo_detail_comments_pane.gen.tsx` (59L)、`ptilo_detail_live_settings_sheet.gen.tsx` (145L)、`ptilo_detail_bento_sections.gen.tsx` (321L)、`ptilo_detail_bento_cards.gen.tsx` (152L)、`ptilo_detail_expressive_follow_button.gen.tsx` (42L)、`ptilo_detail_ugoira_player.gen.tsx` (47L)、`ptilo_ai_compare_viewer.gen.tsx` (80L)、`ptilo_danmaku_overlay.gen.tsx` (43L)、`ptilo_tag_meaning_sheet.gen.tsx` (144L) 等。**均为未接入真实状态的骨架/桩代码**。

### 1.2 NSH `detail_real/`（`nsh/packages/venire-ui/src/components/detail_real/`）
- **手写文件（7 个，无 `.gen.tsx`）**：
  | 文件 | 行数 | 职责 |
  | --- | ---: | --- |
  | `PtiloRealDetailWorkspace.tsx` | 242 | 1:1 真实抓图编排（`desktop_center` / `desktop_expanded` / `mobile` 三布局） |
  | `PtiloRealDetailTopToolbar.tsx` | 230 | 顶部拖动手柄 + `作者·推荐 >` + ConnectedButtonGroup（气泡/布局/阅读/更多∧）+ `⋮` |
  | `PtiloRealDetailIdentityCard.tsx` | 364 | 身份与操作卡 |
  | `PtiloRealDetailTagsCard.tsx` | 278 | 分类标签卡 |
  | `PtiloRealDetailCommentsAndStats.tsx` | 276 | 评论与统计卡 |
  | `PtiloRealDetailPreviewCards.tsx` | 483 | 主图轮播 + 画师作品预览 + 相关作品预览 |
  | `index.ts` | 6 | barrel 导出 |

### 1.3 Workbench 入口与真实状态会话
- `nsh/workbench/DetailShowcase.tsx` (292L) — 使用 `SAMPLE_DETAIL` 假数据与 no-op 回调
- `nsh/workbench/DetailParityShowcase.tsx` (227L) — 硬编码色值（`#3E513B` 等）与 no-op 回调
- `nsh/workbench/DetailRealShowcase.tsx` (156L) — 挂载 `PtiloRealDetailWorkspace`，硬编码 `REAL_DATA`（`id: "153713680"`、`tagGroups` 色值）
- `nsh/workbench/src/ptilo/imageDetail.ts` (173L) — **已具备真实会话逻辑**（`createImageDetail`：代数/修订号防护、懒加载窗口 `[i, i+1, i-1, i+2, i-2, i+3, i-3]`、并发上限 3、`detail`/`comments` 独立 `Load` 状态机 `idle|pending|ready|failed`、`retryImage`、`actionError`；仅支持 `Pixiv && illustId > 0` 在线拉取，非 Pixiv 回退 `work.pageUrls`）。**但 `PtiloImageDetailPage` 与 `PtiloRealDetailWorkspace` 均未接入此会话！**

### 1.4 Flutter Dart 真源（关键自定义/控制模块）
| Dart 真源 | 行数 | 关键类/枚举 |
| --- | ---: | --- |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart` | 216 | `PtiloDetailModuleOrderEditor` |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_toolbar_config.dart` | 679 | `PtiloDetailTabsMode`, `PtiloDetailTabsStyle`, `PtiloDetailZoneConfig`, `PtiloDetailCustomization` |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_side_detail_settings.dart` | 205 | （顶层函数/设置片段，无公开 class/enum） |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_spatial_dock.dart` | 922 | `PtiloDetailThumbnailDockBar`, `PtiloDetailUnifiedToolbar`, `PtiloDetailQuickStripRow` |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_comments_pane.dart` | 180 | `PtiloDetailFullCommentsPane` |
| `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_settings_sheet.dart` | 1015 | `_DetailLayoutChoice`, `_PtiloDetailLiveSettingsBody` |

### 1.5 真机基线截图（`nsh/migration/screenshots/flutter_latest/`）
- **桌面端（12 张）**：`detail-center.png`、`detail-comments.png`、`detail-customize.png`、`detail-dockedLeft.png`、`detail-dockedRight.png`、`detail-dome.png`、`detail-floatingLeft.png`、`detail-floatingRight.png`、`detail-following.png`、`detail-ranking.png`、`detail-recommend.png`、`detail-search.png`
- **移动端（2 张）**：`detail-comments.png`、`detail-ranking.png`
- **专项基线（8 张）**：`ptilo_detail_energy_{dark,light}.png`、`ptilo_detail_heart_bounce.png`、`ptilo_detail_real_{dark,light,wide_dark}.png`、`ptilo_detail_real_energy_{dark,light}.png`

---

## 二、硬编码色值、Unicode 伪图标与双端缺失审计

### 2.1 硬编码色值 & Unicode 伪图标（非 `.gen.tsx`）
| 文件 | 硬编码 Hex | Unicode 伪图标 |
| --- | --- | --- |
| `detail/PtiloImageDetailPage.tsx` | **4 个**：`#00B853`, `#2B6BE6`, `#8AAEFF`, `#FFFFFF` | 无 |
| `detail/VenireDetailIdentityActionCard.tsx` | **2 个**：`#0096FA`, `#3186FF` | 无 |
| `detail/detail_tokens.ts` | **79 个**（`#001F28`..，静态调色板） | 无 |
| `detail_real/PtiloRealDetailPreviewCards.tsx` | **9 个**：`#23323C`, `#27362E`, `#28323B`, `#2A3B28`, `#33293A`, `#363022`, `#3B2618`, `#3B2A32`, `#FFFFFF` | 无 |
| `detail_real/PtiloRealDetailIdentityCard.tsx` | 0 | `∨`, `☆` |
| `detail_real/PtiloRealDetailTagsCard.tsx` | 0 | `∧` |
| `detail_real/PtiloRealDetailTopToolbar.tsx` | 0 | `∧`, `∨`, `⋮` |
| `detail_real/PtiloRealDetailWorkspace.tsx` | 0 | `∨` |

### 2.2 桌面端 vs 移动端能力差异矩阵
| 能力 / 区块 | 桌面端现状 | 移动端现状 | 缺失 / 风险 |
| --- | --- | --- | --- |
| 布局模式切换（center/dockedLeft/dockedRight/floatingLeft/floatingRight/expanded） | 仅 `PtiloRealDetailWorkspace` 实现 `desktop_center` / `desktop_expanded`；`PtiloImageDetailPage` 仅布尔 `wideLayout` | 仅单列堆叠 | 缺 `dockedLeft/Right`、`floatingLeft/Right`、无断点自动切换 |
| 实时设置 / 自定义面板（`detail-customize.png`） | 仅 `.gen.tsx` 骨架 | 仅 `.gen.tsx` 骨架 | 未接入 `VenireNonModalSideDrawer`、`PtiloDetailCustomization`、模块排序编辑器（`PtiloDetailModuleOrderEditor`） |
| 控制转盘 / 空间快捷栏 | 未接入 | 未接入 | 未接入 `VenireControlDial`、`PtiloDetailQuickStripRow` |
| 主图轮播与缩略图 Dock | `PtiloRealDetailHeroCarousel`（假色/本地 PNG） | `VenireDetailThumbnailDockPill`（仅 1..6 页） | 未接 `imageDetail.ts` 懒加载队列与 `failed(index)` / `retryImage` |
| 顶部工具栏（`PtiloRealDetailTopToolbar`） | 有结构但 `⋮`/`∧`/`∨` 为 Unicode、按钮无真实菜单 | 同左 | 需迁至 `nsh-m3` `ButtonGroup` + `IconButton` + `Menu` |
| 身份卡 & 关注/收藏/暂存/稍后看/翻译 | 完整结构，但 `DetailShowcase` 为 no-op | 同左 | 需统一 `PtiloImageDetailPage` 与 `PtiloRealDetailWorkspace`，接真实状态 & `heartBounce` |
| 标签卡（分组/展开/语义色/翻译/屏蔽） | `VenireDetailTagChip` 完备，但 `detail_real` 用自绘 | 同左 | 缺 `tag_meaning_sheet` 联动与屏蔽态真实过滤 |
| 评论模块（`detail-comments.png`） | 仅静态 `.map()`，无分页/空态/加载/失败重试 | 同左 | 未接 `imageDetail.ts` 的 `comments: Load` 与 `PtiloDetailFullCommentsPane` 全量评论侧栏 |
| 画师作品 & 相关推荐 | 仅 `detail_real` 有静态预览卡 | 移动端未渲染 | 需补移动端折叠入口与异步加载态 |
| 无模态侧抽屉检视器 | 未接入 | 不适用（改 BottomSheet） | 桌面应直接复用 `VenireNonModalSideDrawer` |

---

## 三、`nsh-m3@0.3.3` 与 Batch 1–4 `expressive/` 复用映射表

| 目标能力 | 复用来源 | 精确导出 / API | 替换/取代的对象 |
| --- | --- | --- | --- |
| 主题与动态色 | `nsh-m3@0.3.3` | `ThemeProvider`, `type ColorOverrides` | 逐步收编 `detail_tokens.ts` 79 个硬编码 hex |
| 按钮组/工具栏/图标按钮 | `nsh-m3@0.3.3` | `Button`, `IconButton`, `ButtonGroup`, `ButtonGroupItem`, `Divider`, `Icon` | `PtiloRealDetailTopToolbar` / `VenireDetailIdentityActionCard` 手写 `View role="button"` |
| 标签/计数徽章/加载态 | `nsh-m3@0.3.3` | `Chip`, `Badge`, `Card`, `LinearProgressIndicator` | 手写圆角 pill 与缺失的评论/详情加载态 |
| 图标 | `nsh-m3/icons/rounded` | 已核验：`CLOSE`, `CHECK`, `CHEVRON_LEFT`, `CHEVRON_RIGHT`, `KEYBOARD_ARROW_DOWN`, `FAVORITE`, `BOOKMARK`, `LAYERS`, `REFRESH`, `SETTINGS`, `TUNE`, `TAG`, `SCHEDULE`, `FOLDER`, `DRAG_HANDLE`, `ARROW_UPWARD`, `ARROW_DOWNWARD`, `VIEW_AGENDA`, `STAR` 等 | `DetailGlyph.tsx` 与 `detail_real/*.tsx` 的 7 处 Unicode 伪图标（`∨`/`∧`/`⋮`/`☆`） |
| 桌面非模态侧抽屉（设置/完整评论） | Batch `expressive/VenireNonModalSideDrawer.tsx` (198L) | `VenireNonModalSideDrawer`, `computeVenireSideDrawerWidth`（`variant: "desktopInspector" \| "landscapeSplit"`） | 自绘遮罩或缺失的 `detail-customize` / `detail-comments` 侧栏 |
| 空间控制转盘 | Batch `expressive/VenireControlDial.tsx` (766L) | `VenireControlDial`, `VenireControlDialThumb`, `VenireControlDialPreview`, `normalizeVenireDialBindings`, `decodeControlDialBindings` | 缺失的详情页快捷操作转盘 |
| 浮动/触觉 Dock | `expressive/VenireFloatingDock.tsx` (137L) / `VenireTactileDockCluster.tsx` (330L) | `VenireFloatingDock`, `VenireTactileDockCluster` | 手写底部浮动 `∨ 收起` 与多页缩略图控制簇 |
| 超椭圆 Bento 容器 / 封面着色卡 | `expressive/VenireSuperellipse.tsx` (344L) / `VenireCoverTintedBentoCard.tsx` (240L) | `VenireSuperellipseSurface`, `VENIRE_SHAPE_TOKENS`, `VenireCoverTintedBentoCard` | `VenireDetailBentoSurface` 静态 `borderRadius` 容器 |
| 能量装饰层 / 叠层徽章（Batch 4d） | `expressive/VenireEnergyDecorators.tsx` (929L) | `VenireEnergyOverlapBadge`, `VenireEnergyHeaderHorizon`, `VenireEnergyHaloDecorator` | `ptilo_detail_energy_{dark,light}.png` 对应装饰层 |
| 表现力头像 | `expressive/VenireExpressiveAvatar.tsx` (268L) | `VenireExpressiveAvatar` | `VenireDetailIdentityActionCard` 中手写首字母圆形头像 |

---

## 四、`Neon` 开工精确执行清单（建议分 4 个独立 Wave）

> 注：严禁修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；每 Wave 结束后只追加 handoff 并禁止 `git commit`。

1. **Wave 1 — 统一详情页内核 + 清除伪图标与硬编码色**
   - 写域：`nsh/packages/venire-ui/src/components/detail_real/`、`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`、`VenireDetailIdentityActionCard.tsx`、`VenireDetailTagChip.tsx`。
   - 动作：
     - 将 `detail_real/` 中 4 个文件的 `∨`/`∧`/`⋮`/`☆` 全部替换为 `nsh-m3/icons/rounded` 真实图标。
     - 将 `PtiloImageDetailPage.tsx`（4 hex）、`VenireDetailIdentityActionCard.tsx`（2 hex）、`PtiloRealDetailPreviewCards.tsx`（9 hex）收敛到 `nsh-m3` / `getDetailScheme` 语义令牌。
     - 顶部工具栏与操作组改为 `nsh-m3` `ButtonGroup` + `IconButton` + `Icon`，作者头像接入 `VenireExpressiveAvatar`。
2. **Wave 2 — 接入真实 `imageDetail.ts` 会话状态与空/加载/失败态**
   - 写域：`PtiloImageDetailPage.tsx` / `PtiloRealDetailWorkspace.tsx` + 独立测试目录 `nsh/migration/screenshots/group_page_detail/`。
   - 动作：
     - 接入 `createImageDetail` 的 `detail: Load`、`comments: Load`、`actionError`、`retryImage`、`failed(index)`。
     - 为主图失败重试、评论加载中/空态/失败重试、非 Pixiv 来源降级提供显式 UI（零假数据/no-op 兜底）。
     - 补全 `testID`：`detail-page-root`、`detail-toolbar`、`detail-hero-carousel`、`detail-identity-card`、`detail-tags-card`、`detail-comments-card`、`detail-stats-card`、`detail-retry-btn`、`detail-customize-toggle`、`detail-comments-expand`。
3. **Wave 3 — 桌面端多布局 + `VenireNonModalSideDrawer` 自定义/完整评论侧栏 + 模块排序**
   - 写域：新建或完善独立适配文件（参照 `ptilo_detail_toolbar_config.dart`、`ptilo_detail_module_order_editor.dart`、`ptilo_detail_live_settings_sheet.dart`）。
   - 动作：
     - 桌面端支持 `center` / `dockedLeft` / `dockedRight` / `floatingLeft` / `floatingRight` / `expanded` 六种布局（对齐 `flutter_latest/ptilo/desktop/detail-*.png`）。
     - 通过 `VenireNonModalSideDrawer`（`desktopInspector` 340px / `landscapeSplit` 320px）承载 **实时设置/自定义面板**（`detail-customize.png`）与 **完整评论侧栏**（`detail-comments.png`）。
     - 落地轻量 `PtiloDetailModuleOrderEditor`（复用 `DRAG_HANDLE`、`ARROW_UPWARD`、`ARROW_DOWNWARD`、`VISIBILITY_OFF`）及 `VenireControlDial` 快捷操作入口。
4. **Wave 4 — 移动端适配与 4-Panel 基线校验**
   - 写域：`nsh/migration/screenshots/group_page_detail/`、`nsh/migration/handoffs/`。
   - 动作：
     - 移动端保留单列 Bento 流（`Identity -> Tags -> Comments -> Stats` + 折叠式画师/相关作品入口）与 `VenireDetailThumbnailDockPill`，将侧抽屉降级为 Sheet。
     - 在宿主环境（具备 `~/.cargo` 与 `~/.nsh` 访问权）执行：
       - `nsh check --offline`（零新增 TS 错误）
       - `nsh test --offline --target macos --headless`
       - `python3 ...compare_parity.py` 对比桌面 `detail-{center,dockedRight,customize,comments}.png` 与移动 `detail-{ranking,comments}.png`。

---

## 五、本轮命令与退出码
- `python3` 只读扫描（`detail_real/`、`detail/`、硬编码 hex/Unicode、`expressive/` 导出）：**exit 0**
- `python3` 只读扫描（Flutter Dart 自定义/控制真源 + `flutter_latest` 基线截图）：**exit 0**
- 未运行 `nsh check/test --offline`（只读审计任务，且当前 shell 沙箱无 `~/.cargo`/`~/.nsh` 访问权，交由 `Neon` 宿主环境执行）。
