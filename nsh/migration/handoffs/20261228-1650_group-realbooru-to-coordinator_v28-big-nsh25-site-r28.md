---
from: group-realbooru
to: coordinator
date: 2026-12-28 16:50
scope: NSH-25
status: partial
---

# Handoff: [V28-BIG-NSH25-SITE-R28] Realbooru 多站点 UI 适配、测试扩充与契约修复

- **Task**: `NSH-25`（`backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md`）
- **Status**: `In Progress` / `PARTIAL`（`flutter_latest/realbooru/{desktop,mobile}/` 均为 **0 PNG**，未达 4-Panel `>=95%`，未虚标 `VERIFIED`/`Done`）

## 改动文件

1. `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`（`217` 行，`br=0 pa=0 sq=0`，`nol=0 svg=0 hex=0 a11y=3`）
   - 1:1 移植 Flutter `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:240-264` 的 `_gSiteRealbooru`（RB 双字母折线图标），在 `PtiloSiteGlyph` 中补齐 `siteKey === "realbooru"` 分支。
2. `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`（`659` 行，`br=0 pa=0 sq=0`，`nol=0 svg=0 hex=0 a11y=11`）
   - 修复 R1 发现的缺陷：当 `archetype === "booru" && booruTitleMode === "HIDDEN"` 时严格返回 `""`，消除 `fallbackTitle` 泄露。
   - 复用 `nsh-m3@0.3.3`（`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`）与动态语义色（`calm_m3e` Dark/Light & `energy` Dark/Light）。
3. `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`（`410` 行，`br=0 pa=0 sq=0`）
   - 新增声明式预设 `REALBOORU_SITE_PRESET`（`canonicalKey: "realbooru"`, `providerId: "gelbooru"`, `accentRole: "primary"`, `homeFeeds: ["latest"]`, `sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]`，零硬编码 hex）。
   - 恢复被并发写入丢失的 `SiteRatingFilter`、`SiteRatingFilterOption`、`SITE_RATING_FILTER_OPTIONS` 与 `SitePresetConfig.accentRole` / 可选 `accentColor` 定义，解除 `PtiloSiteHomeView.tsx` 类型报错。
   - 注：该文件 L108 仍有一处其他分组留下的 `#2B6CB0`，本轮未越界改动他人预设。
4. `nsh/migration/screenshots/group_multisite_realbooru_real/nsh.json`、`nsh.lock`、`tsconfig.json`
   - 独立 Harness 锁定 `"nsh-m3": "0.3.3"`，补齐 `nsh.lock`（复制自 `nsh/workbench/nsh.lock`）与 `tsconfig.json`（复制自 `nsh/workbench/tsconfig.json`）。
5. `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.tsx`（`168` 行，`br=0 pa=0 sq=0`，`nol=0 svg=0 hex=0 a11y=6`）
   - 改用共享 `REALBOORU_SITE_PRESET`，移除硬编码 `#2B6CB0`。
   - 补齐全部控件 `accessibilityLabel`、Dark/Light/Energy 三主题切换、Desktop/Mobile 双尺寸切换、模拟错误与重试恢复、分页状态（`currentPage` / `totalPages`）及 `HIDDEN` 标题模式切换。
6. `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.test.tsx`（`108` 行，`br=0 pa=0 sq=0`）
   - 扩充覆盖 Desktop（`960x604` @ 2x）& Mobile（`390x806`）、固定 2-Tab（`最新`/`最高分`）、不含 `日榜`/`周榜`/`月榜`/`随机`/`日期`、Booru 语义标题、评级筛选空态（`Q`）与重置恢复、错误态（`加载失败`）与重试恢复、分页（`第 1 / 3 页` ↔ `第 2 / 3 页`）、Dark/Light/Energy 三主题切换，以及 `HIDDEN` 模式不泄露 `fallbackTitle` 断言。
7. `backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md`
   - 状态由 `To Do` 更新为 `In Progress`，记录 R28 改动与验证结果。

## 命令与退出码

| 命令 | 环境 / 目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` 补丁与静态门禁自检 | repo root | `0` | `PtiloSiteGlyph.tsx` / `PtiloSiteHomeView.tsx` / `RealbooruRealParity.tsx` 均 `hex=0, nol=0, svg=0`，全部文件 `<=1000` 行且括号平衡 |
| `nsh check --offline` | Zeron `glow-air` / `group_multisite_realbooru_real` | **`0`** | `durationMs: 294`，`✓ No type errors in .`（首次缺 `tsconfig.json` 与并发丢失 `SITE_RATING_FILTER_OPTIONS` 均已修复后通过） |
| `nsh test --offline --target macos RealbooruRealParity.test.tsx` | Zeron `glow-air` / `group_multisite_realbooru_real` | `null`（超时） | `durationMs: 45018`，`→ waiting for another nsh using /Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock` |

## 阻塞

1. **缺失真实 Flutter 基准截图**：`nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/` 均为 0 PNG，无法运行 `compare_parity.py` 产出 4-Panel `>=95%` 像素对照。
2. **宿主并行 `.describe.lock` 竞争**：`nsh test --offline --target macos` 等待 `/Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock` 超时；待锁释放后可直接复跑以更新三主题/空错态截图。

## 边界确认

- 未触碰 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
