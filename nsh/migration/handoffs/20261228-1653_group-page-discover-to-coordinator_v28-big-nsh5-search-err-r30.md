# [V28-BIG-NSH5-SEARCH-ERR-R30] Handoff

- **日期**：2026-12-28 16:53 (-08:00)
- **范围**：`NSH-5` 搜索工作台 `nsh/workbench/search/` + `nsh/packages/venire-ui/src/components/search_workspace/` 全闭环
- **状态**：`PARTIAL`（全目录静态审计与本轮 4 个改动文件 `nsh check --offline` 零错误；受限于全局既有 `nsh-m3/icons/rounded` 缺失导出与 Zeron IPC 未监听，尚未执行 headless 运行时 `nsh test`）

## 1. 全目录静态审计结果

- `nsh/workbench/search/`：**4** 个 TS/TSX 文件，最大 `searchBackend.ts`（633 行）
  - `OVER_1000=[]`、`SVG_HITS=[]`、`NOL_HITS=[]`、`HEX_HITS_NON_TOKEN=[]`、`BALANCE_ERR=[]`
- `nsh/packages/venire-ui/src/components/search_workspace/`：**55** 个 TS/TSX 文件，最大 `PtiloSearchHistoryAdapters.tsx`（改动后 760 行，仍 `<= 1000`）
  - `OVER_1000=[]`、`SVG_HITS=[]`、`NOL_HITS=[]`、`HEX_HITS_NON_TOKEN=[]`（排除令牌文件 `search_tokens.ts`）、`BALANCE_ERR=[]`

## 2. 改动文件（4 个，未提交，未触碰热点文件）

1. `nsh/workbench/search/SearchResultsPane.tsx`（358 行）
   - 升级 `artist`、`novel`、`work`（含本地预设与远端搜索）空结果展示为 `nsh-m3@0.3.3` `Card` + `Shape`（`cookie12Sided` / `secondaryContainer`）+ `Button`（`清空搜索` + `刷新重试`）。
   - 强化错误重试卡片，增加 `Shape`（`burst` / `errorContainer`）与 `返回看板` 退路按钮。
   - 补齐 `返回看板`、`刷新`、`打开详情`、`正在检索`、`重试`、`加载更多` 等控件的 `accessibilityLabel`。
2. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx`（760 行）
   - 原「清空」按钮直接触发 `onClearSearchHistory()`，无二次确认。
   - 新增 `confirmClearOpen` 状态与内联二次确认条 `search_history_clear_confirm_bar`（提示 `确认清空全部 N 条搜索历史？置顶词条会保留。`，提供 `取消` / `确认清空` 与 `accessibilityLabel`），防止误触清空历史。
   - 已修复初跑 `nsh check` 发现的 `VenireDetailScheme` 无 `onError` 字段问题（确认按钮文字改为 `props.scheme().onPrimary`）。
3. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchPresetAdapters.tsx`（694 行）
   - 为预设芯片标签增加空名称保护：`raw || props.preset().query.trim() || "未命名预设"`。
   - 为预设操作菜单的 `编辑预设`、`用当前搜索条件更新`、`删除预设` 补齐 `accessibilityLabel`。
4. `nsh/workbench/SearchWorkspaceShowcase.test.tsx`（143 行）
   - 保留原有 Energy / Expressive Dark/Light / 跨源统一 / Halo 关键帧测试。
   - 新增 3 组纯逻辑边界单测：`ptiloSortTagCategories`（去重、大小写规范化、排序）、`ptiloGroupSearchItemsByCategory` & `ptiloHasCategorizedSearchGroups`（空列表、全未分类、混合分类）、`ptiloGroupSearchItemsByTimeline`（空列表、`ts <= 0` 归入 `unknown`、`today`/`yesterday`/`last_7_days`/`this_month`/`earlier` 分桶）。

## 3. 验证命令与退出码

- Python 全量扫描（`nsh/workbench/search/` 4 文件 + `search_workspace/` 55 文件）：**exit `0`**。
- Python 修改文件复检（行数 / SVG / `numberOfLines` / hex / 括号平衡）：**exit `0`**，4 文件全部 `svg=0 nol=0 hex=0 balance=OK`。
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 下经临时重导出执行，已删除临时文件）：
  - R30 涉及 4 个文件错误数：**`NONE`**
  - 全局退出码：**`1`**（仅剩既有无关文件 `nsh-m3/icons/rounded` 缺失导出）。

## 4. 禁改路径与阻塞

- 未修改：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- 阻塞：运行时 headless `nsh test` 待全局 `nsh-m3/icons/rounded` 导出缺失与本机 Zeron IPC（`127.0.0.1:27654`）恢复后复跑。
