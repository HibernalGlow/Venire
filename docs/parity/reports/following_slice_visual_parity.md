# 动态（Following）全深度横竖屏组合截图对账单

- **对账范围**：从「动态 (Following)」出发的完整垂直链路（Depth 0 动态首页 → Depth 1 回顾与气泡层 → Depth 2 画师页与作品详情层）
- **视口组合**：横屏 Desktop `1280×800` + 竖屏 Mobile `390×844`
- **基线来源**：原版 Ptilo CMP 实测截图已归档至 `docs/parity/screenshots/following_slice/baseline_*.png`（共 20 张：横屏 10 张 + 竖屏 10 张）
- **Venire 截图生成命令**（宿主机执行）：
  ```bash
  mise exec flutter@3.50.0 -- flutter test \
    flutter/modules/module_ptilo/test/ptilo_following_depth_matrix_golden_test.dart \
    --update-goldens
  ```

## 1. 全深度横竖屏截图对照矩阵

| 深度 | 场景与可切换组件状态 | 原版 Ptilo 基线截图（横 / 竖） | Venire 组合矩阵截图（横 / 竖） | 当前状态 |
| :--- | :--- | :--- | :--- | :--- |
| **Depth 0** | 动态首页 · 瀑布流 · 全部关注 | `baseline_landscape_07_following.png` / `baseline_portrait_07_following.png` | `venire_landscape_07_following_masonry.png` / `venire_portrait_07_following_masonry.png` | 代码已按基线 1:1 重构，待宿主机落盘 PNG |
| **Depth 0** | 动态首页 · 社交信息流 · 公开关注 | `baseline_landscape_07_following.png` / `baseline_portrait_07_following.png` | `venire_landscape_07_following_social.png` / `venire_portrait_07_following_social.png` | 代码已支持，待宿主机落盘 PNG |
| **Depth 1** | 快速回顾（从动态 `▶` 直达：网格 / 卡片栈） | `baseline_landscape_20_quick_review_grid.png` / `baseline_portrait_20_quick_review_grid.png` / `baseline_*_21_quick_review_stack_lab.png` | `venire_landscape_20_quick_review.png` / `venire_portrait_20_quick_review.png` | 待落盘对比并按需精修 |
| **Depth 1** | 工作区气泡与快捷中枢 | `baseline_landscape_02_workspace_bubbles_and_hub.png` / `baseline_portrait_02_workspace_bubbles_and_hub.png` | `venire_landscape_49_workspace_artist_bubble.png` / `venire_portrait_49_workspace_artist_bubble.png` | 待落盘对比并按需精修 |
| **Depth 2** | 推荐画师 & 画师主页工作区 | `baseline_*_68_dialog_recommended_artists.png` / `baseline_*_49_workspace_artist.png` | `venire_landscape_49_workspace_artist_bubble.png` / `venire_portrait_49_workspace_artist_bubble.png` | 待落盘对比并按需精修 |
| **Depth 2** | 作品详情（横屏侧栏停靠 / 竖屏悬浮居中） | `baseline_landscape_46_inspector_illust_side.png` / `baseline_portrait_47_inspector_illust_floating.png` | `venire_landscape_46_detail_inspector.png` / `venire_portrait_46_detail_inspector.png` | 待落盘对比并按需精修 |

## 2. Depth 0（动态首页）首轮视觉对比与已落地整改

对照 `baseline_landscape_07_following.png` 与 `baseline_portrait_07_following.png` 实测发现并已修正的 6 项视觉差距：

1. **标题栏**：原 Venire 使用 `Icons.dynamic_feed_rounded` + `关注动态（本地镜像筛选）`；已改为 1:1 原版四叶草异形点（`M3EShapeKind.clover4Leaf`）+ `关注动态`。
2. **媒体透镜**：原 Venire 使用松散 `ChoiceChip`；已改为 1:1 原版 Connected 连通胶囊组（`全部 N` / `插画·漫画 N` / `小说`，选中态 `primaryContainer` 全圆角，未选中 `surfaceContainerHigh` + 3dp 间距），竖屏自动换至第二行。
3. **回顾直达入口**：原 Venire 缺失动态页右上角 `▶`（回顾当前关注动态）按钮；已补全 `40dp` 圆角方钮直达快速回顾 + `44dp` 刷新方钮。
4. **关注范围筛选**：原 Venire 缺失 `全部` / `公开关注` / `悄悄关注` 连通胶囊组；已补全并接线刷新。
5. **瀑布流 / 信息流一键切换**：原 Venire 缺失右侧布局切换按钮；已按横屏（图标+文字）与竖屏（紧凑纯图标方钮）1:1 复刻，支持就地切换瀑布流与社交信息流帖子卡片。
6. **画师快捷胶囊条与加载更多按钮**：新增动态活跃画师异形头像胶囊横栏（点击直达画师气泡工作区）与底部居中 `加载更多插画` 胶囊按钮。
