# 20261230-r163_hel-ui-pg-flw-main

- 任务：`V29-R163-HEL-UI-PG-FLW-MAIN`（关注动态主页顶栏/筛选/空态无障碍与动态语义色优化，对照 `nsh-79`）
- 状态：CODE_DONE（待宿主机 AGY 构建/测试/提交）

## 改动文件与要点
1. `nsh/workbench/pages/PtiloFollowingPage.tsx`
   - 快捷栏自定义面板 `QUICK_BAR_MODE_META` 选项补齐 `accessibilityLabel`（含名称与说明）与 `accessibilityState={{ selected: sel }}`。
   - 底部 `following-load-more-btn` 按 `mediaLens()` 动态切换文案（`加载更多小说` / `加载更多插画` / `加载更多动态`），并补齐 `accessibilityLabel` 与外层 `accessibilityState={{ busy, disabled }}`。
2. `nsh/workbench/pages/ptilo_following_page_header.tsx`
   - 顶栏 `following-data-status-badge` 外层补齐 `accessibilityLabel="数据状态：..."`，统一中文状态语义朗读（`DATA_STATUS_META` 均为中文）。
3. `nsh/workbench/pages/ptilo_following_page_sections.tsx`
   - `FollowingTonalPill` 统一补齐 `accessibilityState={{ selected: props.selected }}`，覆盖筛选按钮、快捷开关、公开范围切换、画师轨及筛选面板快捷栏模式选项。
   - 桌面端 `following-sort-toggle` 与 `following-layout-mode-toggle` 补齐 `accessibilityLabel`。
   - 布局切换图标色改为随选中态切换动态明暗语义色（`stream` 用 `pal().onSecondaryContainer`，默认态用 `pal().onSurface`）。
4. `nsh/workbench/pages/ptilo_following_page_feed.tsx`
   - 加载态补齐 `testID="following-loading-state"`、`accessibilityLabel="正在同步关注动态"` 与 `accessibilityState={{ busy: true }}`。
   - 空态内容区补齐动态 `accessibilityLabel`（区分未登录与无匹配结果）。
   - 分组画师入口补齐 `accessibilityLabel`（含画师名与投稿数）。

## 契约与约束核验
- props / export 契约：未变更（`PtiloFollowingPage` 及全部导出类型/函数签名保持原样）。
- 新增导入：无。
- 约束：`App.tsx` 未动；`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 均未动。
- 未执行构建/测试/提交（按约定由宿主机 AGY 兜底）。
- 备注：顶栏移动端 `accountInitial` 默认值保留 `"PX"` 作为 Pixiv 品牌缩写标识；其余页面状态文案均已核对为中文。
