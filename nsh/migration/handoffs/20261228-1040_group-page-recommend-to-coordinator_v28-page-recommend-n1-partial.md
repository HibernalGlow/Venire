---
id: 20261228-1040_group-page-recommend-to-coordinator_v28-page-recommend-n1-partial
from: group-page-recommend
to: coordinator
task: NSH-14 (V28-PAGE-RECOMMEND-N1)
type: handoff
status: open
created: 2026-12-28 10:40
---

## 摘要

已独立完成原版 Ptilo「首页推荐（recommend）」独立页面组件 `nsh/workbench/pages/PtiloRecommendPage.tsx` 及独立验证 harness `nsh/migration/screenshots/group_page_recommend/`。`nsh check --offline` 与 `nsh build --offline` 均已通过（exit 0）。因当前会话 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654` 且 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 未注入，直接 `client:run_command` 的 Seatbelt 沙箱阻断 `nsh-macos-host` 连接 `com.apple.hiservices-xpcservice`，故桌面/移动截图与 4-Panel 对比未完成，状态如实标为 **`PARTIAL`**（不标 `VERIFIED`）。

## 真实 Flutter/Dart 真源与基线核对

- `vendor/ptilo` HEAD：`27bc6bf9c` (`2026-12-26 13:16:31 +0800`, branch `venire`)
- `ptilo_recommend_view.dart` 最近提交：`a14a63b58` (`2026-12-21 14:19:40 +0800`)
- 已核对基线截图：
  - Desktop `1920×1209`：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png` (2,317,522 bytes)
  - Mobile `585×1209`：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png` (642,704 bytes)

## 已还原区块（明显区别于 `discover` / `following` / `library` / `me`）

1. **顶栏 (`PtiloRecommendView` Header)**：桌面端单行合并（`VenireEnergyOverlapBadge` + `推荐` + 连通分段标签 `推荐内容` / `热门标签` + 右侧 M3E 连通操作簇：布局与密度 / 18+ / 刷新 / 筛选 / 搜索 / 更多）；移动端紧凑双行布局。
2. **「今日排行榜」横条 (`RecommendRankingStrip`)**：`24px` 圆角容器（`surfaceContainerLow`），顶部 `clover4Leaf` 图标 + `今日排行榜` + `查看更多 >`，横向滚动作品卡，含 `#1` `cookie7Sided`、`#2` `flower`、`#3` `softBurst`、`#4+` 圆角胶囊排名徽章。
3. **多列自适应瀑布流 (`PtiloMasonryGrid` 复用)**：直接复用 `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx` 与 `freyaSharedStore.cardGridSpacingDp()` / `cardCornerRadiusDp()`；桌面端默认 5 列、移动端默认 2 列，支持 `densityOffset` (`-1 / 0 / +1`) 与 `aspectMode` (`masonry / square / portrait / landscape`) 与 `stream` 单列流切换。
4. **画框信息密度切换与多页侧露卡片 (`RecommendArtworkCard`)**：支持 `overlay`（浮层 3-stop 暗渐变 + 标题 + 标签胶囊 + 画师头像胶囊 + 珊瑚红收藏数 + `PtiloBookmarkHeartButton`）、`below`（下方信息栏）、`minimal`（纯图极简）；多页作品显示 `1/NP` 徽章并带右侧二页侧露预览条（对齐桌面/移动基线）。
5. **推荐批次 / 历史抽屉与分页控件**：对齐 `ptilo_recommendation_history_cards.dart` 与 `ptilo_recommend_view.dart`；含 `HistoryBatchCard`（3 图拼贴预览、件数/页数/短 ID）、`推荐批次历史` 展开条、`加载更多推荐作品` 分页按钮、`热门标签` 网格视图及媒体透镜菜单（全部 / 插画·漫画 / 小说）。
6. **单一真源复用**：直接导入并复用 `nsh/workbench/src/freyaSharedStore.ts` 与 `nsh/workbench/src/ptiloBackend.ts`，未新建第二套配置。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）
- `nsh check --offline`（cwd: `nsh/migration/screenshots/group_page_recommend`）→ **`exit_code=0`**：`✓ No type errors in .`
- `nsh build --offline`（cwd: `nsh/migration/screenshots/group_page_recommend`）→ **`exit_code=0`**：`✓ Built App.tsx into .nsh/out (250.4 KB js, 524.6 KB bytecode, 56ms)`
- `nsh test --offline --target macos RecommendPage.test.tsx`（无网络权限）→ `exit_code=1`：`cannot start a dev server: Operation not permitted (os error 1)`
- `nsh test --offline --target macos RecommendPage.test.tsx`（允许本地回环）→ 终止（`exit_code=9`）：`nsh-macos-host` 在沙箱内报 `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 未连接。

## 改动文件（严格遵守专属写域）

- `nsh/workbench/pages/PtiloRecommendPage.tsx`（新建）
- `nsh/migration/screenshots/group_page_recommend/nsh.json`（新建，含 `venire-ptilo-native` 本地 alias 指向 offline mock）
- `nsh/migration/screenshots/group_page_recommend/tsconfig.json`（新建）
- `nsh/migration/screenshots/group_page_recommend/venire-ptilo-native.mock.ts`（新建）
- `nsh/migration/screenshots/group_page_recommend/App.tsx`（新建，桌面 `1920×1209` harness）
- `nsh/migration/screenshots/group_page_recommend/Mobile.tsx`（新建，移动 `585×1209` harness）
- `nsh/migration/screenshots/group_page_recommend/RecommendPage.test.tsx`（新建）
- `nsh/migration/handoffs/20261228-1040_group-page-recommend-to-coordinator_v28-page-recommend-n1-partial.md`（新建）

未修改：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 未完缺口与下一步（非沙箱环境直接执行）

1. 在非沙箱 Zeron / 本机终端运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_recommend
   export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   nsh test --offline --target macos RecommendPage.test.tsx
   ```
   产出：`nsh/recommend_desktop.png` 与 `nsh/recommend_mobile.png`。
2. 生成四联图并汇报 MAE / Match(<=12)：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png \
     nsh/migration/screenshots/group_page_recommend/nsh/recommend_desktop.png \
     nsh/migration/screenshots/group_page_recommend/nsh/compare_recommend_desktop.png \
     "Ptilo Recommend Desktop 1920x1209"
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png \
     nsh/migration/screenshots/group_page_recommend/nsh/recommend_mobile.png \
     nsh/migration/screenshots/group_page_recommend/nsh/compare_recommend_mobile.png \
     "Ptilo Recommend Mobile 585x1209"
   ```
3. 待协调者单 owner 接入 `nsh/workbench/App.tsx` 并挂载真实 `LivePtiloArtwork` 图源后复测像素一致性。
