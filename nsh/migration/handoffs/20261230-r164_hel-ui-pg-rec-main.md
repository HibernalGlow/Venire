# V29-R164-HEL-UI-PG-REC-MAIN

- Date: 2026-12-30
- Scope: `PtiloRecommendPage` 顶部控制条、刷新/模式按钮与空态的无障碍与动态明暗语义色改进

## Changes

1. `nsh/workbench/pages/PtiloRecommendPage.tsx`
   - 根容器 `<View>` 补充 `accessibilityLabel="Ptilo 推荐主页"`，保持全部 props 与 exports 契约不变。

2. `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`
   - **顶部控制条 (`RecommendHeaderBar`)**：紧凑/桌面双端外层容器补充 `accessibilityLabel="推荐主页顶部控制条"`；数据源状态 `Badge` 在 `loading` 态使用动态明暗语义色 `primaryContainer` / `onPrimaryContainer`（与 `error` 态 `errorContainer` / `onErrorContainer`、常规态 `surfaceContainerHigh` / `onSurfaceVariant` 形成完整三态区分）。
   - **模式按钮与刷新按钮**：布局与密度按钮 `accessibilityLabel` 显式播报当前布局模式（`单列信息流` / `多列瀑布流`）；刷新按钮图标在 `loading` 态切换为 `palette().textMuted` 动态弱化色。
   - **内联密度面板 (`RecommendInlinePanels`)**：布局模式切换 `Chip` 补充 `accessibilityState={{ selected: props.layoutMode() === "stream" }}`。
   - **空态/错误态 (`RecommendEmptyOrLoadingFeed` / `RecommendTrendingTagsTab`)**：主 Feed 空态标题区分错误态（`推荐作品加载失败`）与空列表态（`当前没有可展示的推荐作品`），错误态标题使用 `palette().heartCoral` 动态错误语义色；两处提示副标题均补齐 `textAlign: "center"`。

## Constraints & Boundaries

- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 未新增外部导入，未破坏原有 props/export 契约。
- 严格遵循工具约束（仅使用 `view_file` / `replace_file_content` / `write_to_file`）。

## Follow-up Verification (AGY Host)

- 运行类型检查 / 构建确认 `PtiloRecommendPage.tsx` 与 `ptilo_recommend_page_sections.tsx` 编译通过。
- 在明暗双主题与紧凑/桌面视口下验证顶部控制条徽章三态、模式按钮播报及错误/空态展示。
