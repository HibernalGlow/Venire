# Handoff: group-booruflow -> coordinator (`V28-BIG-NSH30-BOORUFLOW-R28`)

- **From**: `@group-booruflow`
- **To**: `coordinator`
- **Task**: `NSH-30`（`backlog/tasks/nsh-30 - 多站点适配-BooruFlow-UI-适配与基准截图验收.md`，ordinal `30000`）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（`AC #2` 已完成；`AC #3` 隔离 harness 完成待 headless 截图及页面接入；`AC #1` / `AC #4` 因缺 `flutter_latest/booruflow/` 真实 Flutter 基线如实保持 `BLOCKED`）

## 1. 写域与边界合规确认
- 仅写入：
  - `nsh/migration/screenshots/group_booruflow/`（全新隔离目录）
  - `backlog/tasks/nsh-30 - 多站点适配-BooruFlow-UI-适配与基准截图验收.md`
  - 本新增 handoff 文件 `nsh/migration/handoffs/20261228-1710_group-booruflow-to-coordinator_v28-big-nsh30-booruflow-r28.md`
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 本轮变更清单（基于 `nsh-m3@0.3.3`）
- `nsh/migration/screenshots/group_booruflow/nsh.json`：锁定 `"dependencies": { "nsh-m3": "0.3.3" }`。
- `nsh/migration/screenshots/group_booruflow/tsconfig.json`：继承 `./.nsh/tsconfig.json`，映射 `nsh-m3` 类型至 `../../../workbench/.nsh/types/nsh-m3.d.ts`。
- `nsh/migration/screenshots/group_booruflow/App.tsx`：重导出 `./BooruFlowRealParity`。
- `nsh/migration/screenshots/group_booruflow/booruflow_preset.ts`：对齐真源差异清单 `20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory.md`：
  - `BOORUFLOW_SITE_PRESET`（`canonicalKey: "booruflow"`, `instanceId: "all_prisma"`, `archetypeBadge: "多源"`, `iconText: "BF"`, `hasPluginHome: false`）。
  - `BOORUFLOW_MOBILE_DOCK_TABS` 严格为 `["discover", "search", "library", "downloads", "me"]`（排除 `recommend` / `following` / `ranking`）。
  - `BOORUFLOW_ENABLED_SOURCES`（`all_prisma` / `danbooru` / `yandere` / `gelbooru` / `wallhaven`）。
  - `dedupeWorksByMd5`、`clampAspectRatio([0.55, 1.85])`、`ratingBadgeMeta`、`BOORUFLOW_FANOUT_STATS`。
- `nsh/migration/screenshots/group_booruflow/BooruFlowRealParity.tsx`：
  - 复用 `nsh-m3@0.3.3`：`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`IconButton`、`NavigationBar`、`NavigationBarItem`、`NavigationRail`、`NavigationRailItem`、`Toolbar`。
  - 复用 `VenireExpressiveThemeProvider` 支持 `Sage 暗`、`Sage 亮`、`Energy 暗`、`Energy 亮` 4 种动态主题模式。
  - `all_prisma` 跨源模式下条件展示 `MD5 去重` 开关 Chip 与扇出统计 Chip；切到单源（如 `Danbooru`）自动隐藏并过滤结果。
  - 卡片展示来源徽标、评级角标（`S`/`Q`/`E`）、语义标题、`${artistName} [${sourceDisplayName}]` 及可点击标签 Chip。
  - 空态（`重置跨源筛选`）与错误态（`重试扇出搜索`，不含单站人机验证按钮）。
- `nsh/migration/screenshots/group_booruflow/BooruFlowRealParity.test.tsx`：
  - 覆盖桌面 `960×604 @2x`（`1920×1208`）与移动 `293×604 @2x`（`586×1208`）双尺寸。
  - 覆盖 `Sage Dark/Light` 与 `Energy Dark/Light` 4 主题截图。
  - 断言多源 Dock 集合、`MD5 去重` 开关数量变化（4 条 vs 5 条）、跨源作用域切换、评级/标签筛选、空态重置、错误态重试与布局切换。

## 3. 验证结果（`glow-air`）
- **静态卫生检查**：
  - `hex_count=0`
  - `numberOfLines_count=0`
  - `svg_count=0`
  - `a11y_count=56`
- **`nsh check --offline`**：`exit 0`（`✓ No type errors in .`）
- **`nsh build --offline`**：`exit 0`（`✓ Built App.tsx into .nsh/out (54.5 KB js, 168.4 KB bytecode, 4 assets, 52ms)`）
- **`nsh test --offline --target macos --headless`**：已在 `glow-air` 后台运行（共享 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 编译 macOS dev host）。

## 4. 阻塞与后续步骤
1. 等待 `nsh test --offline --target macos --headless` 退出 `0` 并校验 `nsh/migration/screenshots/group_booruflow/nsh/*.png` 落盘。
2. 补齐真实 Flutter 基线 `nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/`（当前缺失），随后用 `compare_parity.py` 生成 4-Panel 对比图并校验 `Match(<=12px) >= 95%`。
3. 由 `coordinator` 在统一合入阶段决定是否将 `booruflow_preset.ts` 的跨源预设与 Dock 规则收口到共享包，再解除 `PARTIAL` 状态。
