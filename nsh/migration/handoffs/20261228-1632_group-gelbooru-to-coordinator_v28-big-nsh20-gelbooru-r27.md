---
id: 20261228-1632_group-gelbooru-to-coordinator_v28-big-nsh20-gelbooru-r27
from: group-gelbooru
to: coordinator
task: NSH-20
type: handoff
status: open
created: 2026-12-28 16:32
---

## 摘要

`V28-BIG-NSH20-GELBOORU-R27` 已完成 `group_gelbooru/` 全量组件审计与 `nsh-m3@0.3.3` 升级（标签搜索栏、G/S/Q/E 评级角标、画廊卡片、分页、空态/错误态与 1:1 `_gSiteGelbooru` 动态色徽标），清零 UI 硬编码 hex、`numberOfLines` 与内联 `<svg>`，补齐 `accessibilityLabel` 并通过 `tsc --noEmit` 严格类型校验（`TSC_EXIT=0`）。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 通过；本轮受限未重跑 `nsh` headless 截图且缺真实 `flutter_latest/gelbooru/` 基线，**未标记 `VERIFIED`**）。
- **写域合规**：仅写入 `nsh/migration/screenshots/group_gelbooru/`、`backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md` 及本 handoff 文件；严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 均未修改，未执行 `git commit`。

## 实测命令与校验结果

- `PATH="/opt/homebrew/bin:$PATH" nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/migration/screenshots/group_gelbooru/tsconfig.json`：
  - 首轮检出 `GelbooruComponents.tsx(107,26): error TS2322: Property 'showsHorizontalScrollIndicator' does not exist on type 'ScrollProps'`（`TSC_EXIT=2`）
  - 修复后复测：**`TSC_EXIT=0`**（零错误）
- 静态合规审计：
  - `GelbooruComponents.tsx` / `GelbooruRealParity.tsx` / `GelbooruRealParity.test.tsx` 硬编码 hex = `0`（仅 `gelbooru_contract.ts` 保留 Dart 真源 `0xFF0E7490` 单一种子色 `#0E7490`）
  - `numberOfLines` = `0`、内联 `<svg>` = `0`
  - `accessibilityLabel` 出现次数：`gelbooru_contract.ts` `23` + `GelbooruComponents.tsx` `13` + `GelbooruRealParity.tsx` `14` = `50` 处
  - 文件行数：`gelbooru_contract.ts`（217）、`GelbooruComponents.tsx`（381）、`GelbooruRealParity.tsx`（475）、`GelbooruRealParity.test.tsx`（151），全部 `<= 1000`
- `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`；本轮未重跑 `nsh test --offline --target macos --headless` / `compare_parity.py`

## 本轮改动文件

- `nsh/migration/screenshots/group_gelbooru/gelbooru_contract.ts`（新增）：`GELBOORU_SITE_PRESET`、`GELBOORU_PAGE_SIZE = 42`、`normalizeGelbooruRating`、`resolveGelbooruRatingBadge`（语义 `ColorRole`）、`buildGelbooruPostUrl`、`filterGelbooruItems`、`paginateGelbooruItems`、`computeGelbooruGridMetrics`
- `nsh/migration/screenshots/group_gelbooru/GelbooruComponents.tsx`（新增）：基于 `nsh-m3@0.3.3` 的 `GelbooruGlyphMark`（`_gSiteGelbooru`）、`GelbooruSearchAndRatingBar`、`GelbooruGalleryCard`、`GelbooruPaginationBar`、`GelbooruEmptyState`、`GelbooruErrorState`
- `nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.tsx`（升级）：`ThemeProvider` `render(scheme)` 动态语义色、`NavigationRail`、`NavigationBar`、`ButtonGroup variant="connected"`、`Button`、`Badge`、`Divider`、`Scroll`
- `nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.test.tsx`（扩充）：preset/评级/分页契约单测 + 桌面/移动暗亮双尺寸、布局切换、Explicit 空态恢复、错误态重试与分页边界测试
- `backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`（更新）

## 待 `coordinator` 与后续轮次处理

- [ ] 在可调用 `nsh` 的会话进入 `nsh/migration/screenshots/group_gelbooru/` 执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless`，刷新 R27 Showcase 截图（含 `gelbooru_desktop_dark_empty.png`）。
- [ ] 在 `vendor/ptilo`（`venire` 分支）采集真实 Gelbooru Flutter 桌面（`1920×1209`）与移动（`585×1209`）基线至 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/`，再跑 `compare_parity.py` 核验 `MAE` / `Match(<=12) >= 95%`。
- [ ] 可选：同步清理 `group_konachan/KonachanComponents.tsx` 中同名的 `showsHorizontalScrollIndicator` 属性（若后续在 `group_konachan` 开启更严格 `nsh check` 报错时）。
