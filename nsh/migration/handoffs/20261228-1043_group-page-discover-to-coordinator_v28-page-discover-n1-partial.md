---
id: 20261228-1043_group-page-discover-to-coordinator_v28-page-discover-n1-partial
from: group-page-discover
to: coordinator
task: NSH-13
type: handoff
status: open
created: 2026-12-28 10:43
---

## 摘要

`[V28-PAGE-DISCOVER-N1]` 已完成独立 Ptilo **「发现（discover）」** 页面组件 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 及独立验证 harness `nsh/migration/screenshots/group_page_discover/`，并通过 `nsh check --offline` 零类型错误校验（exit `0`）。因当前执行沙盒阻断 macOS GUI XPC（`nsh test --offline --target macos` 超时）且 `paseo` CLI 报 `Operation not permitted`、当前会话未注入 Zeron MCP `ZERON_RUN_FILE`/`ZERON_MCP_URL`，尚未产出 NSH 截图与四联对比图，状态如实标记为 **`PARTIAL`**。

## 实测与验收证据

- OpenSpec / DESIGN 核对：
  - 已核对 `backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`（`status: To Do`, `assignee: ['@group-d']`, `ordinal: 13000`, `priority: high`, `milestone: m-0`）。
  - 已对照 `vendor/ptilo/flutter/lib/features/discover/`：`ptilo_discover_view.dart`、`ptilo_discover_channels.dart`、`ptilo_discover_shelf_list.dart`、`ptilo_discover_sub_channel.dart`、`ptilo_feed_tag_and_article_cards.dart`、`ptilo_shaft_rank_view.dart`、`ptilo_shaft_rank_cards.dart`（最新提交 `1da89c2ac`, `vendor/ptilo` HEAD `27bc6bf9c`）。
  - 已复用共享类型契约：`nsh/workbench/src/freyaSharedStore.ts` 与 `nsh/workbench/src/ptiloBackend.ts`（`import type`）。
- 真实 Flutter 基线原图（已存在且时间戳新于 Dart 真源）：
  - Desktop `1920×1209`: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`（`1,774,468` bytes, `Dec 27 18:18`）
  - Mobile `585×1209`: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`529,443` bytes, `Dec 27 18:18`）
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：
  - **未生成（BLOCKED）**：缺少 NSH 桌面/移动端实拍截图（`nsh/migration/screenshots/group_page_discover/nsh/discover_{desktop,mobile}.png`），无法执行 `compare_parity.py`，`MAE` 与 `Match(<=12px)` 均待无沙盒终端补跑。
- Motion Keyframe Filmstrip：
  - `N/A`（本轮聚焦页面结构与静态布局，未做动画关键帧采集）。
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 47117)`, `IPC: listening on 127.0.0.1:27654`；但当前 shell 无 `ZERON_RUN_FILE`/`ZERON_MCP_URL`，未暴露 MCP 工具）。
  - `export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH" CARGO_TARGET_DIR="/Volumes/BOX/rossi-target" && nsh check --offline`（cwd: `nsh/migration/screenshots/group_page_discover`）→ **`exit_code: 0`**（`✓ No type errors in .`）。
  - `nsh test --offline --target macos DiscoverPage.test.tsx`（沙盒内）→ **`exit_code: 1`**（超时 60s，`IORegisterForSystemPower failed` / `com.apple.hiservices-xpcservice` Connection Invalid）。
  - `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 ...` → `Operation not permitted`（沙盒禁止执行该目录二进制）。

## 已还原区块与未完缺口

已还原区块：
- 发现频道与排行周期常量：`PTILO_DISCOVER_CHANNELS`（`recommend` / `ranking` / `following` / `latest`）、`PTILO_DISCOVER_RANKING_PERIODS`（`day` / `week` / `month` / `original` / `rookie`）、`PTILO_SHAFT_RANK_CHANNELS`（10 个榜单入口）。
- 顶部栏与连接按钮组：`DiscoverActionCluster`（编辑/搜索/刷新/设置/更多）及移动端双行顶栏。
- Bento 看板核心分块：
  - `DiscoverHottestHeroBento`（`#1` 异形徽章 Hero + `#2`/`#3` 叠卡 + `热榜 30+ →` 胶囊）。
  - `DiscoverHotTagsShelf`（热度标签横向货架，3 图拼贴卡片）。
  - `DiscoverLatestPulseStrip`（深青色最新投稿脉冲条，左侧 `30 最新投稿 →` + 横向作品卡含 `7P`/`AI` 胶囊、画师首字头像与收藏按钮）。
  - `DiscoverMonthlyCuratedBento`（深橄榄绿本月收藏 Bento，`#1`/`#2`/`#3` 含收藏数胶囊）。
  - `DiscoverPixivisionShelf`（Pixivision 精选特辑横向文章货架，首卡宽幅 + 后续窄卡）。
  - `DiscoverShaftRanksBento`（Shaft 精选榜单横向入口条）。
- 子页面与编辑态：
  - `WidgetEditHeader` 与编辑模式横幅（`isEditing` 状态切换）。
  - `DiscoverSubChannelView`（频道 Tabs、媒体镜头筛选、排行榜周期 Tabs、网格视图）。
  - `DiscoverShaftRankBoardView`（Shaft 榜单切换与排名画师预览卡）。
- 本轮修复的三处 TS 与图标名问题：
  - `overlayTopLeft` 由 `unknown` 改为 `CommonProps["children"]`。
  - `art.pageCount` 增加空值保护 `(art.pageCount ?? 1) > 1`。
  - 两处 `VenireGlyph name="chevronLeft"` 改为有效图标名 `name="back"`。
  - 在 `group_page_discover/venire-ptilo-native.d.ts` 添加类型声明桩，避免改动 `nsh/workbench/` 共享配置。

未完缺口：
- **截图与四联图缺失（阻塞 VERIFIED）**：需在无沙盒本地终端/Zeron MCP 中运行 `DiscoverPage.test.tsx` 并用 `compare_parity.py` 生成桌面 `1920×1209` 与移动 `585×1209` 四联图。
- **编辑模式交互**：当前仅还原编辑态视觉头与横幅，尚未实现小组件拖拽排序、跨度 resize 与持久化写回 `~/.freya/`。
- **真实数据与路由接入**：未改动禁止写域 `nsh/workbench/App.tsx`，需由 `coordinator` 接入 `PtiloDiscoverPage` 并绑定实时 RPC 数据流。
- **文件行数**：`nsh/workbench/pages/PtiloDiscoverPage.tsx` 当前 `1857` 行，超过技能建议的 `<= 1000` 行，后续接入后建议拆分到独立子模块。

## 涉及改动文件

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`（新建并修复 TS 类型与图标名）
- `nsh/migration/screenshots/group_page_discover/nsh.json`
- `nsh/migration/screenshots/group_page_discover/tsconfig.json`
- `nsh/migration/screenshots/group_page_discover/venire-ptilo-native.d.ts`（新建类型桩）
- `nsh/migration/screenshots/group_page_discover/DiscoverHarness.tsx`
- `nsh/migration/screenshots/group_page_discover/App.tsx`
- `nsh/migration/screenshots/group_page_discover/Mobile.tsx`
- `nsh/migration/screenshots/group_page_discover/DiscoverPage.test.tsx`
- `nsh/migration/screenshots/group_page_discover/assets/art_0.jpg` .. `art_5.jpg`
- `nsh/migration/handoffs/20261228-1043_group-page-discover-to-coordinator_v28-page-discover-n1-partial.md`（本文件）

未触碰任何禁止写域（`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在无沙盒 macOS 终端或具备 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_discover
  export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH" CARGO_TARGET_DIR="/Volumes/BOX/rossi-target"
  nsh test --offline --target macos DiscoverPage.test.tsx
  ```
- [ ] 执行四联图对比脚本并回填 `MAE` 与 `Match(<=12px)`：
  ```bash
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png \
    nsh/migration/screenshots/group_page_discover/nsh/discover_desktop.png \
    nsh/migration/screenshots/group_page_discover/compare/discover_desktop_4panel.png \
    "Ptilo Discover Desktop (1920x1209)"
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png \
    nsh/migration/screenshots/group_page_discover/nsh/discover_mobile.png \
    nsh/migration/screenshots/group_page_discover/compare/discover_mobile_4panel.png \
    "Ptilo Discover Mobile (585x1209)"
  ```
- [ ] 若对比通过（`>=95%`），由 `coordinator` 将 `PtiloDiscoverPage` 接入 `nsh/workbench/App.tsx` 并更新 `NSH-13` 与 ledger 状态。
