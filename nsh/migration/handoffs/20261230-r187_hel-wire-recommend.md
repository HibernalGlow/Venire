# [V29-R187-HEL-WIRE-RECOMMEND] 推荐主页 NSH-14 真实运行界面视觉对齐回执

- **任务**: `V29-R187-HEL-WIRE-RECOMMEND`（`NSH-14` 真实 UI 接线与视觉精修）
- **状态**: `DONE_PENDING_RUNTIME_SCREENSHOT`（未运行 `nsh test` 重采四联图，不虚标 `VERIFIED`）
- **真实运行链路**: `AppWorkspacePages.tsx:258` → `PtiloRecommendPage.tsx`（532 行）→ `ptilo_recommend_page_sections.tsx`（575 行）
- **新增 import**: 无（复用既有 `nsh` / `nsh-m3` / `venire-ui` 导入，未新建任何 `flutter_parity/` 孤立文件）

## 1. 差异排查依据
- 已检查 `nsh/migration/screenshots/group_page_recommend/compare/recommend_{desktop,mobile}_r2_4panel.png` 与 `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/`、`20261228-r54_neon-nsh38-parity-pass.md`、`20261229-r71_neon-split-recommend.md`。
- 移动端 50/50 叠图显示 NSH 侧存在四处高优先级可见偏差：顶栏第 2 行与状态条偏低、页面左右留白与纵向区块间距偏松、默认瀑布流列距偏宽且卡片默认圆角偏锐（`8px`）、`今日排行榜` 容器在深色/AMOLED 背景上缺少细边框层次。

## 2. 用户肉眼可见变化（仅改 2 个允许文件）
1. **`nsh/workbench/pages/PtiloRecommendPage.tsx`（522 → 532 行）**
   - 瀑布流默认参数对齐：`gridSpacing` 回退 `12 → 10`、`cornerRadius` 回退 `8 → 16`（柔和连续圆角）、`cardMinWidth` 回退 `210 → 180`。
   - 页面留白与节奏收紧：`horizontalPadding` `14/20 → 10/16`，`paddingTop` `52/14 → 48/12`，`paddingBottom` 桌面 `28 → 24`，外层及推荐主分区 `gap` `14/16 → 10/12`。
   - `今日排行榜` 横条外框层次：新增 `borderRadius: 24`、`borderCurve: "continuous"`、`borderWidth: 0.5`、`borderColor: palette().outlineVariant` 细描边包裹，与下方瀑布流拉开层级。
2. **`nsh/workbench/pages/ptilo_recommend_page_sections.tsx`（566 → 575 行）**
   - 顶栏紧凑度与字重层级：引入 `controlSize = () => (isCompact() ? 34 : 36)` 统一 `tabOptions` 与 `actionGroup` 及历史按钮高度；移动顶栏两行间距 `12 → 8`、左侧图标文字间距 `8 → 7`、操作行 `gap` `8 → 6`；标题 `"Pixiv"` / `"推荐"` 调整为 `fontSize: 19, fontWeight: "800", letterSpacing: -0.3 / -0.2`；桌面端徽章尺寸 `32 → 30`。
   - 语义色合规：将顶栏数据源 `Badge` 的错误态 `containerColor`/`contentColor` 从 `"errorContainer"`/`"onErrorContainer"` 替换为 `"surfaceContainerHighest"`/`"error"`，消除禁用 token。
   - 展开面板收紧：`RecommendInlinePanels` 外层 `gap` `14/16 → 10/12`，错误横幅与密度浮层内边距同步收紧至 `10–12px`。

## 3. 验证与边界核对
- **静态检查 (`python3`, `exit 0`)**:
  - `PtiloRecommendPage.tsx`: `532` 行（`<= 600`），`brace_diff=0`, `paren_diff=0`, 禁用 token（`errorContainer`/`onErrorContainer`/`numberOfLines`/`accessibilityRole`/`ScrollView`/`Pressable`/`onCleanup`/`TextInput`）`0` 命中。
  - `ptilo_recommend_page_sections.tsx`: `575` 行（`<= 600`），`brace_diff=0`, `paren_diff=0`, 禁用 token `0` 命中。
- **API 实测备注**: 核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts:1104`，`IconButtonProps.accessibilityLabel` 当前签名为 `string`（非 `() => string`），故保留 `string` 以确保类型兼容。
- **边界确认**: 本轮**未编辑** `ptilo_recommend_page_cards.tsx`、`ptilo_recommend_page_sections_parts.tsx`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及白面鸮并行文件（`git diff --stat` 显示 `cards`/`sections_parts` 存在工作区既有改动，非本轮修改）。未并发运行 `cargo nsh check`。
- **后续建议**: 在运行中的 `nsh dev App.tsx` 窗口热重载目视确认顶栏高度、今日排行描边层次与瀑布流 10px 列距/16px 圆角；空闲时可单跑一次 `nsh check --offline` 复核。
