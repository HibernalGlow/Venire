---
id: 20261228-0040_group-safebooru-to-coordinator_v28-big-nsh24-safebooru-r28
from: group-safebooru
to: coordinator
task: NSH-24
type: handoff
status: open
created: 2026-12-28 00:40
---

## 摘要

`V28-BIG-NSH24-SAFEBOORU-R28` 已完成 `group_safebooru/` 全闭环 `nsh-m3@0.3.3` 组件、契约、Showcase 与测试套件构建：1:1 移植 `_gSiteSafebooru` 盾徽 + `S` 印记、补齐标签搜索/分类筛选/分页/空态/错误态与 `Dark / Light / Energy` 动态主题，清零 UI 硬编码 hex、`numberOfLines` 与内联 `<svg>`，补齐 `54` 处 `accessibilityLabel`，并通过 TypeScript 5.9.3 严格类型校验（`TSC_EXIT=0`）。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 通过；本沙箱无法调用 `/Users/glow/.local/bin/nsh` 重跑 headless 截图与 `compare_parity.py`，**未标记 `VERIFIED`**）。
- **写域合规**：仅新增 `nsh/migration/screenshots/group_safebooru/`、追加更新 `backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md` 及本 handoff 文件；严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 均未修改，未执行 `git commit`。

## 新增文件清单

- `nsh/migration/screenshots/group_safebooru/nsh.json`（锁定 `nsh-m3: 0.3.3`）
- `nsh/migration/screenshots/group_safebooru/tsconfig.json`
- `nsh/migration/screenshots/group_safebooru/assets/cover_{main,a,b,c}.png`（自 `group_gelbooru/assets/` 复制，保证目录自包含）
- `nsh/migration/screenshots/group_safebooru/safebooru_contract.ts`（210 行）
  - `SAFEBOORU_SITE_PRESET`（`canonicalKey: "safebooru"`, `providerId: "gelbooru"`, `defaultMaxRating: "GENERAL"`, `accentColor: "#4F9D69"`）
  - `SAFEBOORU_PAGE_SIZE = 40`、`normalizeSafebooruRating`（严格强制 `general`）、`resolveSafebooruRatingBadge`（语义 `ColorRole`）、`buildSafebooruPostUrl`、`filterSafebooruItems`、`paginateSafebooruItems`、`resolveSafebooruThemeConfig`（`dark` / `light` / `energy`）、`computeSafebooruGridMetrics`
- `nsh/migration/screenshots/group_safebooru/SafebooruComponents.tsx`（384 行）
  - `SafebooruGlyphMark`（1:1 移植 `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:177-195` `_gSiteSafebooru`）、`SafebooruSearchAndFilterBar`、`SafebooruGalleryCard`、`SafebooruPaginationBar`、`SafebooruEmptyState`、`SafebooruErrorState`
- `nsh/migration/screenshots/group_safebooru/SafebooruRealParity.tsx`（500 行）
  - `ThemeProvider` `render(scheme)` 动态主题（`dark` / `light` / `energy`）、`NavigationRail`、`NavigationBar`、`ButtonGroup variant="connected"`、`Badge`、`Divider`、`Scroll`、瀑布流/信息流切换
- `nsh/migration/screenshots/group_safebooru/SafebooruRealParity.test.tsx`（167 行）
  - 覆盖契约单测（preset、General 强制收敛、URL、主题配置、分页边界、桌面/移动列宽）
  - 覆盖桌面（`960×604`）/移动（`390×806`）× Dark/Light/Energy 全矩阵、布局切换、分页切换、分类空态恢复与错误态重试
- `backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`（追加 R28 记录）

## 实测命令与退出码

- `tsc --noEmit`（TypeScript 5.9.3，临时配置继承 `group_gelbooru/.nsh/tsconfig.json`，执行后已删除 `/tmp/tsconfig_safebooru_check.json`）：**`TSC_EXIT=0`**。
- Python 3 静态合规审计（4 个 `.ts`/`.tsx` 文件）：`exit 0`、`ALL_OK=True`：
  - `safebooru_contract.ts`: `lines=210 balance=(0, 0, 0) hex=['#4F9D69' x3] numberOfLines=0 svg=0 a11y=20`
  - `SafebooruComponents.tsx`: `lines=384 balance=(0, 0, 0) hex=[] numberOfLines=0 svg=0 a11y=16`
  - `SafebooruRealParity.tsx`: `lines=500 balance=(0, 0, 0) hex=[] numberOfLines=0 svg=0 a11y=18`
  - `SafebooruRealParity.test.tsx`: `lines=167 balance=(0, 0, 0) hex=[] numberOfLines=0 svg=0 a11y=0`
- 禁改文件检查（`git diff --name-only -- nsh/theme.json nsh/packages/venire-ui/src/index.ts ledger/ vendor/ flutter/`）：空输出（`exit 0`）。
- 沙箱限制：`/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`，未重跑 `nsh check/build/test` 与 `compare_parity.py`。

## 待宿主机执行

1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_safebooru && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless`
2. 与已采集的 `nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png` 运行 `compare_parity.py`，核验桌面/移动 `Match(<=12px) >= 95%` 后再勾选 `NSH-24` AC #4。
