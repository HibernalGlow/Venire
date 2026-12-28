# [V28-BIG-NSH5-6-7-SRCRANK-R28] Handoff

- **日期**：2026-12-28 16:37 (-08:00)
- **范围**：`search_workspace/` + `local_ranking/` + `tag_article_cards/` 三模块全收口 + `LocalRankingShowcase` / `TagArticleCardsShowcase` 及其测试扩充
- **状态**：`PARTIAL`（静态扫描与本轮 8 文件 `nsh check --offline` 均零错误；受限于沙箱内 Zeron IPC 未监听 `127.0.0.1:27654` 且 `chrome/`、`detail/`、`expressive/` 存在既有的 `nsh-m3/icons/rounded` 导出缺失错误，尚未执行真实运行时截图与 headless 测试）

## 1. 改动文件（未提交，未触碰禁改路径）

1. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchArtistScopeBar.gen.tsx`
   - 清理唯一一处 `style={{ numberOfLines: 1, ... }}`，改为 `class="line-clamp-1"`。
2. `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`
   - 清理 8 处硬编码 hex，统一接入 `useVenireExpressiveTheme()` 语义 token（`surfaceContainerLow` / `surfaceContainerHigh` / `onSurface` / `onSurfaceVariant`）。
   - 补齐外层按钮、封面 `Image` 与分类 `Badge` 的 `accessibilityLabel`，标题 `<Text>` 添加 `class="line-clamp-2"`。
3. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
   - 为 `ButtonGroup`、排序/周期 `ButtonGroupItem` 与筛选 `Chip` 补齐 `accessibilityLabel`。
4. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
   - 为站点选择 `Chip` 与主操作 `Button` 补齐 `accessibilityLabel`。
5. `nsh/workbench/LocalRankingShowcase.tsx`
   - 新增 `preset`（`"energy" | "ptiloSage"`）与 `viewState`（`"active" | "empty" | "error"`）信号及隐藏测试控制按钮（`toggle-preset`、`cycle-state`）。
   - 复用 `nsh-m3@0.3.3` `Card` + `Shape`（`cookie12Sided` / `burst`）+ `Button` 实现空态（`暂无榜单数据` / `开始采集`）与错误态（`榜单加载失败` / `重试`）。
   - 修正 `Shape` 属性为 `containerColor="secondaryContainer"` / `containerColor="errorContainer"`，错误标题使用 `theme().colors.error`。
6. `nsh/workbench/LocalRankingShowcase.test.tsx`
   - 扩充覆盖 Light / Dark / Energy / Expressive (`ptiloSage`) / Empty（及点击 `开始采集` 恢复）/ Error（及点击 `重试` 恢复）/ 进度条关键帧 / 工具栏与运行按钮交互。
7. `nsh/workbench/TagArticleCardsShowcase.tsx`
   - 接入 `VenireExpressiveThemeProvider`，移除硬编码 `#111317` / `#FFFFFF`，改为 `theme().colors.surface`。
   - 新增 `preset`（`"energy" | "ptiloSage"`）与 `viewState`（`"normal" | "empty" | "error"`）信号及 `nsh-m3@0.3.3` `Card` + `Shape` + `Button` 空态/错误态恢复卡片。
8. `nsh/workbench/TagArticleCardsShowcase.test.tsx`
   - 扩充覆盖 Light / Dark / Energy / Expressive / Empty（及 `刷新推荐`）/ Error（及 `重试`）/ 悬停上浮关键帧。

## 2. 静态审计结果（复扫 67 个 TS/TSX 文件）

- `SCANNED_FILES=67`（三目录 + 4 个 Showcase/测试文件）
- `OVER_1000=[]`（全部 `<= 1000` 行，最大 689 行）
- `SVG_HITS=[]`（0 内联 `<svg>`）
- `NOL_HITS=[]`（0 `numberOfLines`）
- `HEX_HITS_NON_TOKEN=[]`（除令牌文件 `search_tokens.ts` 外 0 硬编码 hex）
- `BALANCE_ERR=[]`（括号/花括号/方括号全部平衡）

## 3. 验证命令与退出码

- Python 全量静态扫描（`search_workspace/` + `local_ranking/` + `tag_article_cards/` + 4 Showcase/测试）：**exit `0`**。
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 下经临时重导出文件 `_r28_check_tmp.tsx` 执行，执行后已删除）：
  - **R28 涉及全部 8 个文件错误数**：`NONE`（已修复初跑发现的 `Shape` `cookie12` → `cookie12Sided`、`color` → `containerColor`、`errorContainer`/`onErrorContainer` 4 处 TS 错误）。
  - 总退出码：**`1`**（均为既有无关文件中的 `nsh-m3/icons/rounded` 导出缺失：`PtiloTopBar.tsx` `EDIT`/`LIST`，`PtiloDetailInspectorPanel.tsx` `ARROW_DOWNWARD`/`ARROW_UPWARD`/`RESTART_ALT`/`VISIBILITY_OFF`，`PtiloImageDetailPage.tsx` `CHEVRON_LEFT`/`DASHBOARD`/`FOLDER`/`LIST`/`TAG`/`VIEW_AGENDA`，`VenireDetailIdentityActionCard.tsx` `TAG`，`VenireControlDial.tsx` `ADD_CIRCLE`，`VenireTriCheckbox.tsx` `REMOVE`）。

## 4. 禁改路径与阻塞说明

- 严格未修改：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- 阻塞：
  1. `chrome/`、`detail/`、`expressive/` 下 5 个既有文件的 `nsh-m3/icons/rounded` 缺失导出需由对应模块负责人修复，才能让全局 `nsh check --offline` 归零。
  2. Zeron IPC 未监听 `127.0.0.1:27654`，运行时 `nsh test` 与真实截图待总控或本机 Zeron 环境恢复后复跑。
