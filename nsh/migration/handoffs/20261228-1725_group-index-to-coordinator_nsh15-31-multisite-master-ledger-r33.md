# [V28-BIG-NSH1-34-INDEX-R33] 全仓 17 个多站点适配总账核对（`NSH-15` ~ `NSH-31`）

- **时间**: 2026-12-28T01:02:00-08:00
- **范围**: `backlog/tasks/nsh-15..31`、`nsh/packages/venire-ui/src/components/`、`nsh/workbench/`、`nsh/migration/screenshots/`
- **写域边界**: 只读盘点 + 新增本 handoff。未修改 `nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 共享组件族盘点（多站点公共底座）

| 组件目录 | 文件总数 | 手写 / `.gen.` | 硬编码 hex | `numberOfLines=` | `accessibilityLabel` | 说明 |
| --- | :---: | :---: | :---: | :---: | :---: | --- |
| `sites/` | 4 | 4 / 0 | 1 | 0 | 20 | 多站点统一原型配置与徽标（`site_archetype_config.ts`, `PtiloSiteGlyph.tsx`） |
| `telegram/` | 16 | 8 / 8 | 0 | 0 | 23 | `NSH-28` 社交源专用目录 |
| `x/` | 26 | 7 / 19 | 0 | 0 | 25 | `NSH-29` 社交源专用目录 |
| `cards/` | 6 | 6 / 0 | 10 | 0 | 7 | 通用 Booru / 聚合瀑布流卡片 |
| `chrome/` | 8 | 8 / 0 | 89 | 0 | 12 | 顶栏与叠标外壳（`PtiloTopBar`, `VenireEnergyOverlapBadge`） |
| `discover/` | 36 | 5 / 31 | 1 | 0 | 8 | 发现页通用容器 |
| `search_workspace/` | 55 | 17 / 38 | 51 | 0 | 29 | 多站点通用搜索工作区 |

## 2. 17 个多站点任务总表（`NSH-15` ~ `NSH-31`）

| 任务 ID | 站点 | Backlog 状态 | 独立 harness 目录 | NSH 截图 (PNG) | 四联对比 (`compare/`) | Workbench Showcase 测试 | 真实 Flutter 基线 (`flutter_latest/`) | 基线缺口与排期建议 |
| --- | --- | --- | --- | :---: | :---: | --- | :---: | --- |
| `NSH-15` | Pawchive | In Progress | `group_pawchive` | 0 | 0 | 共享 `sites/` | **0**（缺失） | **P0 缺图**：需补 NSH 截图与 `flutter_latest/pawchive/` 基线 |
| `NSH-16` | Kemono | In Progress | `group_kemono`（2 test） | 0 | 0 | 共享 `sites/` | **0**（缺失） | **P0 缺图**：harness 已在，待采 NSH 截图与 Flutter 基线 |
| `NSH-17` | Coomer | In Progress | `group_coomer` | 5 | 0 | 共享 `sites/` | **0**（缺失） | 缺 `flutter_latest/coomer/` 基线（桌面+移动） |
| `NSH-18` | Danbooru | In Progress | `group_multisite_danbooru_real` | 4 | 0 | 共享 `sites/` | **0**（缺失） | 缺 `flutter_latest/danbooru/` 基线 |
| `NSH-19` | Yande.re | In Progress | `group_yandere` | 6 | 0 | 共享 `sites/` | **0**（缺失） | 缺 `flutter_latest/yandere/` 基线 |
| `NSH-20` | Gelbooru | In Progress | `group_gelbooru` | 5 | 2 | 共享 `sites/` | **0**（缺失） | 已有 2 张对比图，缺 `flutter_latest/gelbooru/` 归档基线 |
| `NSH-21` | AIBooru | In Progress | `group_aibooru` | 5 | 2 | 共享 `sites/` | **0**（缺失） | 已有 2 张对比图，缺 `flutter_latest/aibooru/` 归档基线 |
| `NSH-22` | Konachan | In Progress | `group_konachan` | 0 | 0 | 共享 `sites/` | **0**（缺失） | **P0 缺图**：待采 NSH 截图与 Flutter 基线 |
| `NSH-23` | Wallhaven | In Progress | `group_wallhaven` + `group_multisite_wallhaven_real` | 0 + 4 | 0 + 2 | 共享 `sites/` | **0**（子目录为空） | `flutter_latest/wallhaven/` 已建目录但 0 PNG |
| `NSH-24` | Safebooru | To Do | `group_safebooru` + `safebooru_24r3_probe` | 0 + 8 | 0 + 4 | 共享 `sites/` | **2**（桌面+移动） | **唯一具备完整 `flutter_latest/<site>/` 基线的站点**；待回填任务卡状态 |
| `NSH-25` | Realbooru | In Progress | `group_multisite_realbooru_real` | 4 | 0 | 共享 `sites/` | **0**（子目录为空） | `flutter_latest/realbooru/` 已建目录但 0 PNG |
| `NSH-26` | Rule34 | In Progress | `group_multisite_rule34_real` | 5 | 2 | 共享 `sites/` | **0**（子目录为空） | `flutter_latest/rule34/` 已建目录但 0 PNG；已有 2 张对比图 |
| `NSH-27` | Anime-Pictures | In Progress | `group_multisite_anime_pictures_real` | 3 | 3 | 共享 `sites/` | **0**（子目录为空） | `flutter_latest/anime_pictures/` 已建目录但 0 PNG；已有 3 张对比图 |
| `NSH-28` | Telegram | To Do | `group_multisite_telegram_real` | 3 | 0 | `TelegramShowcase.test.tsx`（4 tests，183 行） | **0**（缺失） | 代码与测试已深化（R30/R32），缺 `flutter_latest/telegram/` 基线 |
| `NSH-29` | X | In Progress | 无独立目录（走 Workbench） | 0 | 0 | `XSiteShowcase.test.tsx`（4 tests，198 行） | **0**（缺失） | 代码与测试已深化（R30/R32），缺独立截图 harness 与 `flutter_latest/x/` 基线 |
| `NSH-30` | BooruFlow | In Progress | `group_booruflow` | 7 | 0 | 共享 `sites/` | **0**（缺失） | 缺 `flutter_latest/booruflow/` 基线 |
| `NSH-31` | Unified | In Progress | `group_unified`（`nsh-m3@0.3.3`） | 4 | 0 | 共享 `sites/` + `group_unified/UnifiedRealParity.test.tsx` | **1**（仅搜索态 `ptilo_search_energy_dark_unified.png`） | 缺独立 `flutter_latest/unified/` 桌面+移动基线 |

> 注：`nsh/migration/screenshots/flutter_latest/ptilo/` 现有 157 张 Ptilo 通用截图（另含 `motion*` 23 张）。上述“基线缺口”仅统计 `flutter_latest/<site>/` 与文件名命中对应站点的真源 PNG；未获得同尺寸、同主题、同状态、同时间的真实 Flutter 基线前，均不标 `VERIFIED`。

## 3. Coordinator 排期建议（按解锁收益排序）

1. **第一梯队（P0：补齐 NSH 截图 + Flutter 基线）**：`NSH-15` Pawchive、`NSH-16` Kemono、`NSH-22` Konachan（当前均为 0 NSH PNG + 0 基线）。
2. **第二梯队（已有空 `flutter_latest/<site>/` 目录，直接采图落盘）**：`NSH-23` Wallhaven、`NSH-25` Realbooru、`NSH-26` Rule34、`NSH-27` Anime-Pictures。
3. **第三梯队（社交源与聚合源闭环）**：`NSH-28` Telegram、`NSH-29` X（补独立截图采集）、`NSH-30` BooruFlow、`NSH-31` Unified（补齐非搜索态桌面+移动基线）。
4. **快速核销项**：`NSH-24` Safebooru 已具备 `flutter_latest/safebooru/` 桌面+移动 2 张基线与 `safebooru_24r3_probe/` 4 张四联对比图，优先复核 `MAE` / `Match(<=12)` 与任务卡状态。
