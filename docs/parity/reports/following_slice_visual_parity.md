# 动态（Following）全深度横竖屏组合截图对账单

- **对账范围**：从「动态 (Following)」出发的完整垂直链路（Depth 0 动态首页 → Depth 1 回顾与气泡层 → Depth 2 画师页与作品详情层）
- **视口组合**：横屏 Desktop `1280×840` + 竖屏 Mobile `400×890`（逻辑像素；CMP 移动 PNG 为 3×）
- **基线来源**：原版 Ptilo CMP 实测截图已归档至 `docs/parity/screenshots/following_slice/baseline_*.png`（共 20 张：横屏 10 张 + 竖屏 10 张）
- **Venire 截图生成命令**（宿主机执行）：
  ```bash
  cd flutter/modules/module_ptilo
  mise exec flutter@3.50.0 -- flutter test \
    test/ptilo_following_depth_matrix_golden_test.dart \
    --update-goldens
  ```

## 1. 全深度横竖屏截图对照矩阵

| 深度 | 场景与可切换组件状态 | 原版 Ptilo 基线截图（横 / 竖） | Venire 组合矩阵截图（横 / 竖） | 当前状态 |
| :--- | :--- | :--- | :--- | :--- |
| **Depth 0** | 动态首页 · 瀑布流 · 全部关注 | `baseline_landscape_07_following.png` / `baseline_portrait_07_following.png` | `venire_landscape_07_following_masonry.png` / `venire_portrait_07_following_masonry.png` | 已落盘；离线样本，待完整视觉验收 |
| **Depth 0** | 动态首页 · 社交信息流 · 公开关注 | `baseline_landscape_07_following.png` / `baseline_portrait_07_following.png` | `venire_landscape_07_following_social.png` / `venire_portrait_07_following_social.png` | 已落盘；基线未区分公开信息流 |
| **Depth 1** | 快速回顾（从动态 `▶` 直达：网格 / 卡片栈深拉） | `baseline_landscape_20_quick_review_grid.png` / `baseline_portrait_20_quick_review_grid.png` / `baseline_*_21_quick_review_stack_lab.png` | `venire_*_20_quick_review.png` / `venire_*_21_quick_review_expanded.png` | 已落盘；本轮重拍确认原版 `21` 当前仍是完整卡片栈实验室（非采集参数问题），Venire 侧为简化手感横条，属 C 类退化；基线不覆盖，详见 detail_readers 报告 |
| **Depth 1** | 工作区气泡与快捷中枢 | `baseline_landscape_02_workspace_bubbles_and_hub.png` / `baseline_portrait_02_workspace_bubbles_and_hub.png` | 无独立 `02` 捕获 | 未验收 |
| **Depth 2** | 从动态打开画师工作区 | `baseline_*_49_workspace_artist.png`（CMP 另含已打开的作品详情） | `venire_landscape_49_workspace_artist_bubble.png` / `venire_portrait_49_workspace_artist_bubble.png` | 见第 6 节 |
| **Depth 2** | 作品详情（横屏侧栏停靠 / 竖屏悬浮居中） | `baseline_landscape_46_inspector_illust_side.png` / `baseline_portrait_47_inspector_illust_floating.png` | `venire_landscape_46_detail_inspector.png` / `venire_portrait_46_detail_inspector.png` | 见第 6 节 |

## 2. Depth 0（动态首页）首轮视觉对比与已落地整改

对照 `baseline_landscape_07_following.png` 与 `baseline_portrait_07_following.png` 实测发现并已修正的 6 项视觉差距：

1. **标题栏**：原 Venire 使用 `Icons.dynamic_feed_rounded` + `关注动态（本地镜像筛选）`；已改为 1:1 原版四叶草异形点（`M3EShapeKind.clover4Leaf`）+ `关注动态`。
2. **媒体透镜**：原 Venire 使用松散 `ChoiceChip`；已改为 1:1 原版 Connected 连通胶囊组（`全部 N` / `插画·漫画 N` / `小说`，选中态 `primaryContainer` 全圆角，未选中 `surfaceContainerHigh` + 3dp 间距），竖屏自动换至第二行。
3. **回顾直达入口**：原 Venire 缺失动态页右上角 `▶`（回顾当前关注动态）按钮；已补全 `40dp` 圆角方钮直达快速回顾 + `44dp` 刷新方钮。
4. **关注范围筛选**：原 Venire 缺失 `全部` / `公开关注` / `悄悄关注` 连通胶囊组；已补全并接线刷新。
5. **瀑布流 / 信息流一键切换**：原 Venire 缺失右侧布局切换按钮；已按横屏（图标+文字）与竖屏（紧凑纯图标方钮）1:1 复刻，支持就地切换瀑布流与社交信息流帖子卡片。
6. **画师快捷胶囊条与加载更多按钮**：新增动态活跃画师异形头像胶囊横栏（点击直达画师气泡工作区）与底部居中 `加载更多插画` 胶囊按钮。

## 3. 首轮真截图并排比对发现与已落地整改（2026-12-05）

逐张检查 `venire_landscape_*.png` / `venire_portrait_*.png` 与原版 `baseline_*.png` 实测对照后，发现并已落地修复以下 4 项真视觉缺陷（均属于 Widget 测试绿灯但肉眼截图立即暴露的问题）：

1. **竖屏 2 列动态卡片画师胶囊溢出（`venire_portrait_07_following_masonry.png`）**：窄列中底部行同时放画师胶囊 + 收藏数 + 快捷下载按钮 + 收藏按钮导致画师胶囊被挤压溢出。已在 `ptilo_feed_cards.dart` 对 `maxWidth < 210` 窄卡自动隐藏快捷下载微钮，对齐原版 `baseline_portrait_07_following.png`。
2. **社交信息流卡片空白灰底与超高裁切（`venire_landscape_07_following_social.png`）**：离线示例作品未传 `fallbackTopColor`/`fallbackBottomColor` 导致图区全灰，且图区偏高把底部标题/收藏栏挤出首屏。已在 `ptilo_following_view.dart` 补齐渐变色回退并将图区比例收敛至 `1.15..1.5`。
3. **画师气泡工作区退化为 950px 巨型单列卡（`venire_landscape_49_workspace_artist_bubble.png`）**：动态页切到单列信息流后，画师气泡工作区错误复用了全局 `c.layoutMode` 导致退化为 1 列巨卡。已在 `ptilo_detail_and_workspace_views.dart` 固定为自适应多列瀑布流。
4. **快速回顾原始调试英文 Chip（`venire_landscape_20_quick_review.png`）**：顶栏出现 `状态：collapsed` 调试文案。已在 `ptilo_quick_review_stage.dart` 替换为原版风格中文无边框胶囊（`卡堆态` / `拖拽中` / `展开空间` / `回弹中`）。

## 4. 第二轮真截图复查与新发现根因修复（2026-12-06）

逐张检查第二轮宿主机重跑落盘的 `venire_*.png`：

### 已实测通过（Verified Visually）
- **悬浮底栏与悬浮操作胶囊黑色外环彻底消除**：`venire_portrait_07_following_masonry.png`、`venire_portrait_46_detail_inspector.png`、`venire_landscape_49_workspace_artist_bubble.png` 中悬浮底栏、工作区气泡与底部操作胶囊外环完全消失，色调干净贴合原版。
- **竖屏 2 列动态卡片画师胶囊溢出已消除**：`venire_portrait_07_following_masonry.png` 中 3 张卡片底部画师胶囊、收藏数与收藏按钮完整展示、无溢出。
- **社交信息流卡片渐变回退与首屏构图已恢复**：`venire_landscape_07_following_social.png` 中图区展示完整双色渐变，标题、收藏数与收藏按钮位于首屏内。
- **画师气泡工作区多列瀑布流已恢复**：`venire_landscape_49_workspace_artist_bubble.png` 不再随动态页切至信息流而退化为 1 列巨卡。
- **详情页顶栏调试文案已移除**：`venire_landscape_46_detail_inspector.png` 顶栏已去除 `${plan.mode.name} · ${styleId}` 原始英文。

### 第二轮新捕获并已修复的真实 Bug（待下一轮重跑截图验收）
1. **动态页右上角 `▶` 快速回顾按钮未接线（严重功能 + 截图缺陷）**：`venire_landscape_20_quick_review.png` 与 `venire_portrait_20_quick_review.png` 实测仍停留在「关注动态」信息流页，且 `21_quick_review_expanded` 未被触发。根因是 `ptilo_interactive_workspace.dart:269` 构造 `PtiloFollowingView` 时遗漏 `onOpenQuickReview` 回调（默认回落为空函数 `() {}`）。**已修复**：接入 `onOpenQuickReview: () => _onSelectTab(PtiloTab.quickReview)`。
2. **横屏详情页右栏评论输入框仍靠近 800px 视口底缘**：可正常滚动查看；当前保留 `PARTIAL`，待下一轮快速回顾截图一同复验。

## 5. 第三轮真截图验收与新捕获缺陷修复（2026-12-06）

- **已实测通过**：动态页右上角 `▶` 现已真实跳转至快速回顾页面，且深拉卡片栈已正确生成 `venire_landscape_21_quick_review_expanded.png` 与 `venire_portrait_21_quick_review_expanded.png`。
- **新捕获并已修复的 2 项真实 UI 缺陷（待重跑 `following` 截图矩阵复验）**：
  1. **快速回顾三层底栏叠压与竖屏右下角溢出（`venire_*_20_quick_review.png` / `venire_portrait_21_quick_review_expanded.png`）**：`PtiloQuickReviewPage` 的 `QuickReviewBottomBar` 原先直接通过 `Stack` 叠在 `PtiloSpringStackReviewStage` 底部操作胶囊正上方（横屏互遮，竖屏再与 `_PtiloFloatingBottomDock` 三层叠压且产生黄黑溢出条纹）。已在 `ptilo_quick_review_page.dart` 改为分栏排布并加入 `84dp` 手机底栏安全避让，并在 `ptilo_quick_review_stage.dart` 收紧操作胶囊按钮尺寸（36×36dp）。
  2. **卡堆卡片底部残留 `(collapsed)` 调试英文**：已在 `ptilo_quick_review_stage.dart` 移除 `_phase.name`，仅保留 `'${art.artistName} · 下滑切换 / 深拉展开'`。


## 6. Track 4 复拍与保留项（2026-12-06）

- 从「动态」点 `▶` 进入实际回顾页，断言网格可见后采集 `20`；对同一批次切卡堆、模拟深拉并断言「展开空间」后采集 `21`。CMP 的 `21` 是独立实验室，不是实际回顾展开态，不能证明视觉等价。
- 从回顾回到「动态」再打开画师，断言真正进入 `PtiloBubbleWorkspaceHost`；退出气泡后从「动态」的作品卡打开详情，断言选中作品的 `PtiloLiveDetailHost` 已挂载再采集。原先的条件跳过已移除，场景打不开会直接报错。`49` 当前是画师主页，CMP `49` 已深入局部详情；后者见[详情切片](./detail_readers_slice_visual_parity.md)，不混作同态比较。
- 已刷新 12 张横竖屏 Venire PNG，PIL 并排图和 OCR 辅助记录位于 `build/parity/track4/side_by_side/`。截图仅为浅色离线样本，工具辅助检查不代替逐张人工验收。`ui.screen.ptilo_following_page`、快速回顾与画师条目本轮不升 `VERIFIED`。

## 7. 连通胶囊配色同步与横竖屏全深度复拍（2026-12-07）

- **配色与宿主修复**：随 `ptiloConnectedTabDecoration` 对齐浅绿 `primaryContainer` 选中态，并为 `ptilo_following_depth_matrix_golden_test.dart` 补齐 `TranslationProvider` + `VenireExpressiveThemeBridge` 包装以及竖屏快速回顾隐藏底栏后的「动态」回退导航逻辑。
- **双端验证与复检**：`ptilo_following_depth_matrix_golden_test.dart --update-goldens` 横竖屏 2/2 全绿通过（12 张 PNG 全部刷新），已逐张复检 `venire_landscape_07_following_masonry.png`、`venire_portrait_07_following_masonry.png`、`venire_portrait_07_following_social.png`、`venire_portrait_21_quick_review_expanded.png` 与 `venire_portrait_46_detail_inspector.png`：动态页浅绿连通胶囊、竖屏底栏安全避让、快速回顾展开态均无重叠无溢出（同时记录 `venire_portrait_46_detail_inspector.png` 中「已关注」胶囊右侧仍有一处 Unicode `✓` 豆腐块，待下一轮统一替换为矢量图标）。
