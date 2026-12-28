---
id: 20261227-1835_group-page-following-to-coordinator_v28-page-following-n1-partial
from: group-page-following
to: coordinator
task: V28-PAGE-FOLLOWING-N1
type: handoff
status: open
created: 2026-12-27 18:35
---

## 摘要

已按 Dart 真源新建自包含的 `PtiloFollowingPage` 独立页面组件（`nsh/workbench/pages/PtiloFollowingPage.tsx`）与独立无原生依赖验证 harness（`nsh/migration/screenshots/group_page_following/`），彻底脱离 `App.tsx` 的通用单网格做法。因当前会话沙箱内 `/Users/glow/.nsh/bin` 为 `Operation not permitted` 且 Zeron IPC 未监听 `127.0.0.1:27654`，暂无法在本地执行 `nsh test --target macos` 截图采集与 `compare_parity.py` 四联图对比，本轮如实标记为 `PARTIAL`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已逐文件阅读并对照 `vendor/ptilo/flutter/lib/features/library/` 下 `ptilo_following_view.dart`、`ptilo_following_user_rail.dart`、`ptilo_following_quick_filter_strip.dart`、`ptilo_following_filter_sheet.dart`、`ptilo_following_layout_button.dart`，以及共享配置 `nsh/workbench/src/freyaSharedStore.ts` 和 `nsh/workbench/src/ptiloBackend.ts`。色彩令牌采用 `VENIRE_EXPRESSIVE_SURFACES`（`ptiloSage` 主题）。
- Flutter 基线核实：
  - 桌面基线存在：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`，`2,074,372` bytes）
  - 移动基线存在：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png`（`585×1209`，`568,575` bytes）
- 4-Panel Parity：待宿主机无沙箱执行（缺 NSH 实机截图，暂未生成四联图，无 MAE / Match(<=12) 数值）。
- Motion Keyframe Filmstrip：N/A（本轮优先落地静态页面结构与交互状态）。
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 0`，`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`。
  - `mkdir -p nsh compare && which nsh && nsh test --target macos FollowingPage.test.tsx` → `exit_code: 1`（`nsh` 未在沙箱 PATH 中）。
  - `ls -la /Users/glow/.nsh/bin/ /Users/glow/.local/bin/ /Users/glow/.cargo/bin/` → 均返回 `Operation not permitted`。

## 已还原区块

1. **顶栏 (`PtiloTopBarPageHost` 风格)**：关注动态绿色徽标 + 标题、媒体透镜切换（`全部 N` / `插画` / `小说`，移动端 `<600px` 自动换行）、快速回顾/刷新/更多按钮。
2. **筛选与布局工具栏**：左侧合并筛选摘要按钮（显示 `全部` / `公开关注` / `悄悄关注` 及激活筛选）、中段可自定义快捷条（`按画师分组` / `仅看未收藏` / `隐藏 AI` / `关注范围` / 留空极简 + 自定义按钮）、右侧 `筛选` / `排序` / 布局切换按钮（`信息流` ↔ `瀑布流`）。
3. **推荐画师横滑区**：标题 + 折叠/展开按钮 + `N 位 →` 入口 + 推荐画师卡片（头像、名称、`+ 关注`/`已关注`、双预览占位框）。
4. **顶部关注创作者头像横轨 (`ptilo_following_user_rail.dart`)**：`全部 (N)` 胶囊 + 活跃画师头像+名称+作品数芯片，支持单击单画师过滤与再次点击取消。
5. **动态作品流**：
   - `groupByArtist` 分组社交卡片视图
   - 按时间分桶（`今天` / `昨天` / `本周` / `更早`）的瀑布流与社交信息流双模式
   - 卡片角标（`1/NP`、`R-18`、`系列`）、标签、画师信息、收藏数与心形按钮
   - 空状态与底部居中 `加载更多插画` 胶囊
6. **高级筛选弹层 (`ptilo_following_filter_sheet.dart`)** 与 **自定义快捷栏弹层**。

## 未完缺口

- 尚待接入 `nsh/workbench/App.tsx`（本轮禁改范围）。
- `FollowingArtworkCard` 与推荐画师预览图目前采用 Expressive 色调占位框，尚未接通真实封面 `Image` 与远程缓存 URL 回填。
- 尚未跑通 `nsh test --target macos FollowingPage.test.tsx` 与 `compare_parity.py` 四联图对比（阻塞原因见上）。
- 高级筛选弹层中的画师关键词搜索输入框与长按画师直达气泡尚未接线。

## 涉及改动文件

- `nsh/workbench/pages/PtiloFollowingPage.tsx`（新建）
- `nsh/migration/screenshots/group_page_following/nsh.json`（新建）
- `nsh/migration/screenshots/group_page_following/tsconfig.json`（新建）
- `nsh/migration/screenshots/group_page_following/App.tsx`（新建）
- `nsh/migration/screenshots/group_page_following/FollowingPage.test.tsx`（新建）
- `nsh/migration/handoffs/20261227-1835_group-page-following-to-coordinator_v28-page-following-n1-partial.md`（本文件）

## 需要对方处理的事项（宿主机补跑命令）

- [ ] 在无沙箱宿主终端执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_following
  mkdir -p nsh compare
  export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
  nsh test --target macos FollowingPage.test.tsx
  ```
- [ ] 生成桌面与移动四联对比图：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png \
    nsh/migration/screenshots/group_page_following/nsh/following_desktop.png \
    nsh/migration/screenshots/group_page_following/compare/following_desktop_4panel.png \
    "PtiloFollowingPage Desktop (1920x1209)"
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png \
    nsh/migration/screenshots/group_page_following/nsh/following_mobile.png \
    nsh/migration/screenshots/group_page_following/compare/following_mobile_4panel.png \
    "PtiloFollowingPage Mobile (585x1209)"
  ```
