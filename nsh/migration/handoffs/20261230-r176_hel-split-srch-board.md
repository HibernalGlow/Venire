# V29-R176-HEL-SPLIT-SRCH-BOARD 回执

- **任务**：拆分 `nsh/workbench/PtiloSearchBoardView.tsx`，将独立子视图/看板卡片/常量抽离至 `nsh/workbench/src/PtiloSearchBoardSections.tsx`。
- **改动文件**：
  - 新增：`nsh/workbench/src/PtiloSearchBoardSections.tsx`
    - 导出常量：`MEDIA_PILLS`、`CATEGORY_TABS`、`INPUT_MODES`
    - 导出类型：`SearchBoardPalette`、`SearchBoardHeaderProps`、`SearchBoardMainContentProps`、`SearchBoardPreviewPaneProps`
    - 导出组件：`SearchBoardHeader`（顶部标题、模式切换、筛选、图源与媒体条）、`SearchBoardMainContent`（离线提示卡片、分类 Tab、主搜索栏卡片、本地预设卡片、搜索历史与置顶卡片）、`SearchBoardPreviewPane`（桌面端右侧预览面板）
  - 修改：`nsh/workbench/PtiloSearchBoardView.tsx`
    - 移除冗余 JSX 与未使用的 `nsh-m3` / `SearchIcon` / `PtiloOverlayArtworkCard` 导入
    - 完整保留原有导出：`PtiloSearchBoardViewProps`、`PtiloSearchBoardView`，props 签名与业务逻辑零变化
- **行数对比**：
  - `PtiloSearchBoardView.tsx`：原约 726 行 → 现约 551 行（<= 560 行目标达成，远低于 600 行上限）
  - `src/PtiloSearchBoardSections.tsx`：新建约 451 行（内聚纯展示子视图与常量）
- **规范自检**：
  - 无 `style` / `accessibilityLabel` / `accessibilityState` 箭头函数写法
  - 无 `numberOfLines` / `accessibilityRole`
  - 无未定义 token（全部颜色继续来自 `useVenireExpressiveTheme()` 既有语义角色）
  - 未调用 `run_command` / `grep_search` / `list_dir`；未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`
- **待宿主机 AGY 兜底**：编译、类型检查、测试与提交。
