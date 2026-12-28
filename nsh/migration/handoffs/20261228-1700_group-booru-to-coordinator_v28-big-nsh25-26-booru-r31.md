---
from: group-booru-convergence
to: coordinator
date: 2026-12-28 17:00
scope: NSH-25, NSH-26, NSH-18, NSH-21
status: partial
---

# Handoff: [V28-BIG-NSH25-26-BOORU-R31] 四大 Booru 站点跨站点一致性收敛与对照矩阵

- **Scope**: `realbooru` (`NSH-25`) / `rule34` (`NSH-26`) / `danbooru` (`NSH-18`) / `aibooru` (`NSH-21`)
- **Status**: `In Progress` / `PARTIAL`（4/4 Harness 均已锁定 `nsh-m3@0.3.3` 并通过 `nsh check --offline` `exit 0`；真实 Flutter 基准截图与 4-Panel `>=95%` 验收仍待补齐）

## 四站点一致性对照矩阵（修复后）

| 站点 / 任务 | 独立 Harness 目录 | `nsh-m3` | `nsh.lock` | `tsconfig.json` | 源码 `hex` | `numberOfLines` | 内联 `<svg>` | `a11y` | `<Each>` | 空态 | 错误态 | 分页 | 评级角标/筛选 | `nsh check --offline` |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `realbooru` (`NSH-25`) | `group_multisite_realbooru_real` | `0.3.3` | `True` | `True` | `0` | `0` | `0` | `6` | `0` | 复用 `PtiloSiteHomeView`（`True`） | `True` | `True` | `True` | **`exit 0`** |
| `rule34` (`NSH-26`) | `group_multisite_rule34_real` | **`0.3.3`**（本轮补齐） | **`True`**（本轮补齐） | `True` | `0` | `0` | `0` | `12` | `0` | `True` | `True` | `True` | `True` | **`exit 0`** |
| `danbooru` (`NSH-18`) | `group_multisite_danbooru_real` | **`0.3.3`**（本轮补齐） | **`True`**（本轮补齐） | **`True`**（本轮补齐） | `0` | `0` | `0` | `4` | `0` | 复用 `PtiloSiteHomeView`（`True`） | `True` | 复用 `PtiloSiteHomeView`（外层无独立控页） | `True` | **`exit 0`**（修复 `export default` 后） |
| `aibooru` (`NSH-21`) | `group_aibooru` | `0.3.3` | **`True`**（本轮补齐） | `True` | `0` | `0` | `0` | `14` | `0` | `True` | `True`（`HTTP 422 · tag_limit`） | `False`（独立页待补分页条） | `True` | **`exit 0`** |

### 共享 `sites/` 目录扫描结果

- `PtiloSiteGlyph.tsx`：`hex=0, nol=0, svg=0, a11y=3`，本轮恢复并发丢失的 `drawAibooruGlyph`，现已同时具备 `danbooru` / `aibooru` / `realbooru` / `x` 精确矢量图标分发。
- `PtiloSiteHomeView.tsx`：`hex=0, nol=0, svg=0, a11y=11`，具备 `empty=True, err=True, page=True, rating=True`，已修复 `HIDDEN` 标题防泄露并复用 `nsh-m3@0.3.3`。
- `site_archetype_config.ts`：`nol=0, svg=0, a11y=6, rating=True`，注：L127 `DANBOORU_SITE_PRESET` 仍遗留一处 `accentColor: "#2B6CB0"`（未越界改动）。

## 本轮最小安全对齐修复

1. `nsh/migration/screenshots/group_multisite_rule34_real/{nsh.json, nsh.lock}`：补齐 `"nsh-m3": "0.3.3"` 与 `nsh.lock`。
2. `nsh/migration/screenshots/group_multisite_danbooru_real/{nsh.json, nsh.lock, tsconfig.json}`：补齐 `"nsh-m3": "0.3.3"`、`nsh.lock` 与 `tsconfig.json`。
3. `nsh/migration/screenshots/group_multisite_danbooru_real/DanbooruRealParity.tsx`：修复 `TS2305`（`function DanbooruRealParity()` → `export default function DanbooruRealParity()`）。
4. `nsh/migration/screenshots/group_aibooru/nsh.lock`：补齐 `nsh.lock`。
5. `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：恢复 1:1 移植自 Flutter `ptilo_site_glyphs.dart:99-119` 的 `drawAibooruGlyph` 及 `siteKey === "aibooru"` 分发。

## 命令与退出码

| 命令 | 环境 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` 4 站点配置与静态扫描 | repo root | `0` | 产出完整矩阵（全部 8 个 TSX 源码/测试文件 `hex=0, nol=0, svg=0, br/pa/sq=0/0/0`） |
| `python3` 最小对齐修复脚本 | repo root | `0` | 对齐 `nsh.json`/`nsh.lock`/`tsconfig.json` 并恢复 `drawAibooruGlyph` |
| `nsh check --offline`（批量 4 目录） | Zeron `glow-air` | `0`（总） | `realbooru=0`, `rule34=0`, `aibooru=0`, `danbooru=1`（`TS2305` 缺失 `default` 导出） |
| `nsh check --offline`（`group_multisite_danbooru_real` 复跑） | Zeron `glow-air` | **`0`** | `durationMs: 440`，`✓ No type errors in .`（**4/4 全部通过**） |

## 剩余遗留与阻塞

- `aibooru` 独立页 `AibooruRealParity.tsx` 尚未接入分页控制条（`page=False`）；`danbooru` 外层未显式传受控分页 props（默认走 `PtiloSiteHomeView` 内置分页）。
- `site_archetype_config.ts:127` 遗留 `DANBOORU_SITE_PRESET.accentColor: "#2B6CB0"`。
- 真实 Flutter 基准截图仍缺失（`flutter_latest/realbooru`、`flutter_latest/rule34` 均 0 PNG），故维持 **`PARTIAL`**。

## 边界确认

- 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
