# Handoff: [V28-R65-NEON-NSH67-DETAIL-CLOSURE] 详情页全目录动态取色、AMOLED 纯黑与交互闭环清扫

- **Task**: `NSH-67` (`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`)
- **Card Dependencies**: `NSH-53`, `NSH-37`
- **Round**: `R65` (`r65-neon-nsh67-detail`)
- **From**: `worker (gemini-nsh-dispatch / neon)`
- **To**: `coordinator`
- **Commit**: 未执行 `git commit`（严格遵守任务约束）
- **Status**: `CODE_READY / SANDBOX_TEST_BLOCKED`（源码深度清扫、AMOLED 全量三参透传、`PtiloRealDetailWorkspace` 编译阻断修复与占位按钮接线全部完成；但本会话沙盒未放行 `/Users/glow/.nsh/bin/nsh` 且 Zeron IPC 未监听 `127.0.0.1:27654`，未能执行 `nsh test --offline` 与四联图截图对比，**不标为 `VERIFIED`**）

## 1. 全目录深度审计结果（93 个非测试 TS/TSX 文件）

对 `nsh/packages/venire-ui/src/components/detail/` 与 `nsh/packages/venire-ui/src/components/detail_real/` 全部 **93** 个非测试 `.ts`/`.tsx` 文件逐文件扫描并清扫后的实测指标：

| 审计项 | 清扫前 | 清扫后 |
| :--- | :---: | :---: |
| `detail_tokens.ts` 外硬编码 hex / `rgba()` | 0 | **0** |
| 硬编码 Tailwind 颜色类（`bg-black`/`text-white`/`bg-gray-*` 等） | 0 | **0** |
| 空箭头回调 `() => {}` / `TODO` / `FIXME` | 0 | **0** |
| `detailSchemeFromExpressiveColors(...)` 缺省第 3 参数 `amoledBlack` | **40**（横跨 13 文件） | **0**（52/52 全量三参） |
| `getDetailScheme(...)` 未叠加 `applyDetailAmoledOverride(...)` | **2**（`VenireDetailBentoSurface.tsx`） | **0**（5/5 全量叠加） |
| `detail_real/` 严重编译/运行阻断（未定义变量 `mode`/`palette`） | **1 处（8 个子组件引用）** | **已修复** |
| `detail_real/` & `detail/` 占位按钮 / 漏接线交互回调 | **11 处** | **已全部真实接线** |

## 2. 本轮具体修复清单（21 个文件，均 `<= 750` 行）

### 2.1 修复 `detail_real/` 严重引用错误与全部占位按钮闭环（4 文件）
1. **`detail_real/PtiloRealDetailWorkspace.tsx`（297 行）**：
   - 修复 R61 重构遗留的 `mode` / `palette` 未定义变量阻断（8 处子组件透传），恢复从 `props.themeMode` / `expressiveTheme().isEnergy` 派生 `mode` 与透传 `palette`。
   - 补齐并向后兼容透传 20 个交互回调：`onOpenArtist`、`onOpenSeries`、`onDownload`、`onOpenReader`、`onOpenInBrowser`、`onOpenTranslateMenu`、`onOpenReactionWheel`、`onAddReaction`、`onTapTag`、`onToggleMultiSelect`、`onToggleTagsCollapsed`、`onOpenAllComments`、`onOpenOriginalUrl`、`onOpenArtistHome`、`onSelectArtistWork`、`onSelectRelatedWork`、`onOpenArtistRecommend`、`onPinBubble`、`onChangeLayout`、`onOpenMoreMenu`、`onOpenExternal`。
2. **`detail_real/PtiloRealDetailPreviewCards.tsx`（590 行）**：
   - `PtiloRealDetailHeroCarousel`：左右偷窥预览卡接入 `role="button"` + `onPress` 翻页；桌面端顶栏与移动端缩略图胶囊右侧 `openExternal` 图标接入 `onOpenExternal`。
   - `PtiloRealDetailArtistWorksCard`：「自动」密度胶囊接入真实 `compactMode` signal 切换（「自动」↔「紧凑」，5/6 卡片与 92/78px 高度联动）+ `onToggleDensity`；全部作品缩略图接入 `onSelectWork(w.id)`。
   - `PtiloRealDetailRelatedWorksCard`：清扫 3 个静态占位胶囊（「放大」↔「标准」118/156px、「自动」↔「紧凑」4/6 列、「收起」↔「展开」真实折叠网格），接入 `signal` 本地闭环与可选受控回调；全部推荐作品卡片接入 `onSelectWork(w.id)`。
3. **`detail_real/PtiloRealDetailTagsCard.tsx`（323 行）**：
   - 为「多选 / 完成」、「分类中 / 按分类」、「收起 / 展开」补齐受控优先 + 非受控 `signal` 兜底状态，并在多选态下点击标签实时高亮选中（`localSelectedTags`）。
4. **`detail_real/PtiloRealDetailIdentityCard.tsx`（372 行）**：
   - 系列胶囊（`系列 · 《...》`）接入 `role="button"` + `onOpenSeries`。

### 2.2 全量 `detail/` 补齐 AMOLED 纯黑透传与剩余接线（16 文件 + 1 单测）
- **`detail/VenireDetailBentoSurface.tsx`（386 行）**：补齐 `VenireDetailBentoSectionHeader` 与 `VenireDetailCollapsePill` 缺失的 `theme().amoledBlack` 传参与 `applyDetailAmoledOverride(...)`。
- **`detail/PtiloImageDetailPage.tsx`（750 行）**：`detailSchemeFromExpressiveColors` 传入 `props.amoledBlack ?? theme().amoledBlack`。
- **其余 12 个 `detail/*.tsx` 文件**（共补齐 38 处 `detailSchemeFromExpressiveColors(..., amoledBlack)`）：
  - `PtiloDetailTranslateAction.tsx`、`VenireDetailIdentityActionCard.tsx`、`VenireDetailThumbnailDockPill.tsx`、`ptilo_action_controls.tsx`（5 处）、`ptilo_artist_and_tag_badges.tsx`（5 处）、`ptilo_artist_hero_banner.tsx`（2 处）、`ptilo_artist_workspace_header.tsx`、`ptilo_detail_and_workspace_views.tsx`、`ptilo_detail_bento_cards.tsx`（5 处）、`ptilo_detail_bento_sections.tsx`（9 处）、`ptilo_detail_comments_pane.tsx`、`ptilo_detail_illust_layout.tsx`（5 处）。
- **`detail/PtiloReaderDetailAdapter.tsx`（437 行）**：为标签 `<Chip>` 补充 `onTagPress?: (tag: string) => void` 接线并透传。
- **`detail/PtiloDetailDynamicColor.test.tsx`（160 行）**：扩展零硬编码 hex 导出断言覆盖全部 6 个 `detail_real/` 组件及 `VenireDetailBentoSurface` / `VenireDetailBentoSectionHeader` / `VenireDetailCollapsePill` / `PtiloImageDetailPage`。

## 3. 验证记录、退出码与阻塞说明

| 命令 | 退出码 | 实测结果 |
| :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| 全量 93 文件零残留静态审计脚本（Python 3） | `0` | 5 项指标全为 `0`（硬编码 hex/rgba、Tailwind 硬编码色、noop/TODO、`detailSchemeFromExpressiveColors < 3 args`、`getDetailScheme` 缺 AMOLED） |
| 边界与行数核对（`wc -l` + `git status`） | `0` | 所有修改文件 `<= 750` 行；`nsh/workbench/App.tsx` 未改动（`436` 行 `<= 600`）；未触碰 `vendor/`、`nsh/theme.json`、`index.ts` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` / `Operation not permitted` | 本会话仅按指令关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`，沙盒拒绝访问 `/Users/glow/.nsh/bin/nsh`，且 `nsh/workbench/node_modules/.bin/tsc` 不存在 |
| 四联图对比（`compare_parity.py`） | 未运行 | 因 `nsh test` 沙盒阻塞，本轮未产出新截图与四联图（MAE / Match(<=12) 待补跑），**严禁标记为 `VERIFIED`** |

## 4. 剩余验证步骤（供协调者或放行 `/Users/glow/.nsh/bin` 的终端执行）

1. 运行详情页全量单测与检查：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test --offline \
     DetailRealShowcase.test.tsx DetailParityShowcase.test.tsx DetailShowcase.test.tsx \
     DetailImageSession.test.tsx DetailCustomizerPreviewShowcase.test.tsx
   ```
2. 采集桌面（`1920x1208` / `960x604@2x`）与移动端（`390x844`）详情页截图并用 `nsh/migration/tools/compare_parity.py` 生成四联图，确认 `Match(<=12) >= 95%` 后再将 `NSH-67` 标为 `VERIFIED`。
