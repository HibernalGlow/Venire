# 20261230-r162_hel-ui-pg-me-sec

- **Task**: `V29-R162-HEL-UI-PG-ME-SEC` — 我的页功能分区卡片对比度、无障碍标签与空态/登录态引导文案优化
- **Modified**: `nsh/workbench/pages/ptilo_me_page_sections.tsx`
- **Contract**: 未变更任何 `export` / `props` / `testID` / `import`

## Changes
1. **标题栏 (`MePageTitleRow`)**
   - `me_loading_indicator_label`: 补充 `accessibilityLabel="正在同步账户与本地数据"`，字号 `10 -> 10.5` / `lineHeight 13` / `font-semibold`。
   - `me_mobile_downloads_icon`: 动态播报进行中/总任务数（如「下载管理，N 个任务进行中」）。
   - `me_mobile_settings_icon`: 区分可用与禁用态 `accessibilityLabel`（「打开设置」/「设置（暂不可用）」）。
2. **账户与直达入口 (`MeHeroSection` / `MeDirectEntriesSection`)**
   - 移动端与桌面端容器补充 `accessibilityLabel="账户与快捷操作"` 与 `accessibilityLabel="常用内容直达入口"`。
3. **下载状态与空态/登录态横幅 (`MeDownloadStatusAndAuthBanners`)**
   - 活跃下载进度条补充动态任务数与百分比 `accessibilityLabel`。
   - 错误态 `me_downloads_error_hint`: 提升字重与字号（`11/10.5`、`lineHeight 15`、`font-semibold`），明确引导「下载队列读取失败：…，可点击重试恢复」，动态 `accessibilityLabel`。
   - 空态 `me_downloads_empty_hint`: 文本色由 `onSurfaceVariant` 提升为 `onSurface` 以增强 `surfaceContainerLow` 上对比度，细化三种状态文案（读取中 / 未接入源提示登录或刷新 / 队列为空指引从作品详情页下载）。
   - 复用既有未使用的 `props.onOpenAuth`：当 `!hasDownloadSource() && onOpenAuth` 时展示「登录」快捷按钮（`testID="me_downloads_empty_auth_btn"`，`accessibilityLabel="登录以同步下载队列"`）。
4. **工作台标题与编辑横幅 (`MeWorkbenchBoardHeader`)**
   - 标题行补充 `accessibilityLabel="我的工作台"`；「随机换形/返回看板」与「定制布局/完成布局」及「恢复默认」补充完整 `accessibilityLabel`。
   - 编辑横幅 `me_board_edit_banner`: 补充状态 `accessibilityLabel`，字号 `10/13 -> 11/15`，强化「编辑模式：」「只读预览：」前缀引导。

## Notes
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 未运行构建/测试/提交（按约定由宿主机 AGY 兜底）。
