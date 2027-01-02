---
id: 20270101-1808_gemini-to-coordinator_v29-r242u-hel-verify-nsh16-static-audit
from: gemini-verify-nsh16
to: coordinator
task: NSH-16
type: handoff
status: open
created: 2027-01-01 18:08
---

# [V29-R242U-HEL-VERIFY-NSH16] Kemono 站点 UI 只读静态盘点与基准截图核验交接

## 摘要

已完成 `NSH-16`（`[多站点适配] Kemono UI 适配与 Flutter 基准截图验收`，`ordinal: 16000`，`milestone: m-1`，`priority: high`，依赖 `NSH-13` / `NSH-14`）的只读源码、基线截图与 Crux 架构缺口盘点；**零源码改动**。因本机根盘可用仅 `4.9Gi`（`<5Gi`）且 `flutter_latest/kemono/` 真实 Flutter 基线仍缺失，严格保持 **`PARTIAL` / `BLOCKED`**（禁止宣称 `VERIFIED`），未执行 Cargo/nsh 全量构建与大规模截图采样。

## 环境与边界核验

- **磁盘空间**：`df -h /` → `/dev/disk3s1s1 460Gi 13Gi 4.9Gi 73% /`（exit `0`）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（exit `0`）。
- **共享热点检查**：`git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → exit `0`，仅见既有的 `? vendor/ptilo`、`m vendor/rossi`；未修改任何源码、未重启应用、未改系统设置、未触碰原生 Telegram 对话或远程浏览器/Quill 会话。

## 1. 原版真源与 NSH 现状对齐

| 维度 | 原版 Kemono 真源（`vendor/ptilo`） | NSH 现状（`group_kemono_r237z/` & `venire-ui`） | 差异 / 缺口 |
| --- | --- | --- | --- |
| **站点身份与色彩** | `ptilo_site_archetype.dart:329-336`：`id: 'kemono'`，`name: 'Kemono'`，`icon: 'KM'`，`accentColorArgb: 0xFFC05621`，`archetype: creatorArchive` | `kemono_contract.ts` 已收敛 `KEMONO_SEED_TOKEN = "#C05621"` 与 `KEMONO_SITE_PRESET`；**`nsh/packages/venire-ui/src/components/sites/` 中 `kemono` 命中 0 条** | 尚未将 `KEMONO_SITE_PRESET` 注册到共享 `site_archetype_config.ts` |
| **图标与徽标** | `ptilo_site_glyphs.dart:328-344`（`_gSiteKemono` 尖耳狐头 + 斜眼罩带）及 `lib/site_icons/kemono.png` | `KemonoComponents.tsx` 用 `<Canvas>` 1:1 复刻 `_gSiteKemono` 几何坐标并绑定动态 `ColorScheme` | 已对齐隔离态；尚未沉淀至 `@venire/ui` 共享站点徽标注册表 |
| **列表与导航** | `ptilo_site_top_tabs.dart:71`：首页 `[最新, 日榜, 周榜, 月榜]`（无 `random`）；侧栏 `FOLLOWING`（**关注创作者**）+ `SEARCH`；`creator_archive` 关注页支持 ≥2 平台时顶栏动态 `all / fanbox / patreon / fantia / gumroad / discord ...`；移动端 Dock 为 `['recommend','search','following','library','me']` | `KemonoM3SiteHome.tsx` 使用 `nsh-m3` shim 的 `NavigationRail` / `NavigationBar` / `AppBar` / `ButtonGroup` + `KemonoCreatorList`（`List variant="segmented"` + `Avatar`）+ `KemonoPostCard`（`Card` + `Image` + `Badge`） | ① `site_archetype_config.ts` 仅 3 处引用 `creator_archive`，缺默认 Dock 脊柱；② `KemonoM3SiteHome.tsx` 当前 `KEMONO_SERVICE_OPTIONS` 仅覆盖 `all/patreon/fanbox/fantia/gumroad`（缺 `discord`/`afdian`/`boosty`/`dlsite`/`subscribestar`）；③ `SAMPLE_POSTS` 仅 4 条样本且缺真实网络/缓存图片与长标题/无封面降级态 |
| **详情与附件** | `ptilo_qjs_kemono.dart`：`service:user:id` 复合路由、`getDetail` / `getComments` / `getRelated` / `getRevisions` / `creatorProfile` / `creatorTags` / `creatorLinks` / `creatorAnnouncements` / `creatorFancards`、`previewOnly` 附件区分、`img.<domain>/thumbnail/data/...` 缩略图与 `file.server` | `kemono_contract.ts` 实现 `buildKemonoPostUrl`、`buildKemonoCreatorUrl`、`aggregateKemonoAttachments`（`image/video/audio/file` + `previewOnly`）；`KemonoM3SiteHome.tsx` 点击「详情」仅展示 `kemono-detail-banner` 路由提示条 | 缺独立 Kemono 详情页视图（正文 HTML 去标签、评论树、修订历史、创作者档案/公告/Fancards/外链、附件下载列表）；缺 `searchHash`（SHA-256）反查入口 |
| **标签与搜索** | `sites/kemono/README.md` 与 `ptilo_qjs_kemono.dart`：`parseSearchQuery` 支持全文 `q` + 可重复 `tag:` + `service:`；**不支持** Booru 语法（`order:`/`sort:`/`rating:`/`-tag`）；`cookieOnly` 登录（`/authentication/login`，通过 `getFavorites(type: 'artist')` 校验） | `kemono_contract.ts` 的 `parseKemonoQuery` 解析 `service:` / `tag:` / 关键词；`KemonoM3SiteHome.tsx` 用 `SearchBar` + `KemonoServiceFilterBar`（filter `Chip`）；卡片最多渲染 2 个 assist `Chip` 标签 | ① 缺创作者标签筛选面板（`creatorTags`）与可视化搜索构建器提示；② 缺 `cookieOnly` 登录态提示与 `toggleFavorite`/`toggleFollow` 未登录引导；③ **架构红线**：查询解析、过滤、分页、关注/收藏状态均仍在 TSX/TS 内实现 |
| **分页与排序** | `ptilo_qjs_kemono.dart`：`paging(a)` 按 `KEMONO_PAGE_SIZE = 50`（`o = (page - 1) * 50`）计算偏移并返回 `hasNextPage` / `nextPage` / `nextOffset`；支持 `popular`（`day`/`week`/`month` + `date`） | `kemono_contract.ts` 实现 `paginateKemonoItems`（`pageSize = 50`）；`KemonoPaginationBar` 提供上一页/下一页与 `第 X / Y 页 · N 条 · 每页 50`；`supportsDate` 控制日期筛选按钮与 input `Chip` | 样本仅 4 条，**未真实跨页验证 `page >= 2` / `o = 50`**；缺无限滚动或页码直达交互与 `popular` 日期选择器弹窗 |
| **视觉与主题** | Expressive / Energy 主题、`#C05621` 派生色板、真实 `PingFang SC` + `MaterialIcons-Regular.otf`、2× Retina 桌面 `1920×1209` / 移动 `585×1209` | `r237z` 通过 `nsh-m3.shim.tsx` 支持 `dark`/`light`/`energy` 三主题；实际导出分辨率桌面 `1920×1208` / 移动 `586×1208`（与请求口径差 1px 取整） | `r237z` 为零依赖 shim 渲染，非真实 `nsh-m3@0.3.3` 运行时与真实 Kemono Flutter 页面对照 |

## 2. 架构缺口（Rust Crux 铁律审计）

- `core/venire_source_core/src/prisma/mod.rs:252` 已注册 `entry("kemono", "Kemono", PrismaApiDialect::CreatorArchiveRest, "creator_archive", true, false, true, true, "ptilo_rust")`。
- `core/venire_state_core/src/domain/site_switch.rs:145-146` 已将 `"kemono" | "prisma.kemono"` 映射到 `SiteArchetype::CreatorArchive`。
- `core/venire_state_core/src/domain/detail_panel/translation.rs:98` 已将 `"kemono" | "coomer"` 映射到 `"creator_archive"`。
- `core/venire_state_core/src/domain/pawchive_site.rs` 已存在（作为 `creator_archive` 原型纯 Rust Crux 切片参考），但 **`core/venire_state_core/src/domain/kemono_site.rs` 尚不存在**。
- 现状：`kemono_contract.ts` 与 `KemonoM3SiteHome.tsx` 仍把过滤、搜索解析、分页、收藏/关注集合、错误/空态状态放在 TSX 层，后续正式合入时必须下沉至纯 Rust Crux（复用/抽象 `creator_archive` 领域切片，revision 单调递增不可变快照），TSX 仅保留绘制、布局、动画、滚动偏移、焦点、临时输入与视口缓存。

## 3. 现有基线截图与诊断四联图核验

- **真实 Flutter 基线状态**：`nsh/migration/screenshots/flutter_latest/` 仅存在 `anime_pictures`、`motion*`、`ptilo`、`realbooru`、`rossi`、`rule34`、`safebooru`、`wallhaven`，**不存在 `kemono/` 目录**（AC #1、#4 核心阻塞）。
- **最新隔离 NSH 产物**：`nsh/migration/screenshots/group_kemono_r237z/nsh/` 现有 **15 张**截图（`Dec 31 08:45–08:46` 产出，前轮 `r237z` 记录 `KemonoM3Parity.test.tsx` 3/3 + `KemonoRealParity.test.tsx` 1/1 通过，exit `0`）。
- **现有诊断四联图（`group_kemono_r237z/compare/`，仅对照 `ptilo/desktop|mobile/discover-latest.png`，非真实 Kemono 基线）**：
  - `kemono_vs_ptilo_ref_desktop_4panel.png`：`MAE=74.11`，`Match(<=12)=20.8%`
  - `kemono_m3_vs_ptilo_ref_desktop_4panel.png`：`MAE=73.97`，`Match(<=12)=11.4%`
  - `kemono_vs_ptilo_ref_mobile_4panel.png`：`MAE=59.23`，`Match(<=12)=23.2%`
  - `kemono_m3_vs_ptilo_ref_mobile_4panel.png`：`MAE=56.29`，`Match(<=12)=12.8%`
- **本轮未重跑项说明**：因本轮为只读盘点且根盘剩余 `4.9Gi`（`<5Gi`）、Zeron IPC 未监听 `127.0.0.1:27654`，严格遵守任务指令不触发 Cargo/nsh 全量构建与大规模截图采样；上述 `MAE`/`Match` 与测试结果均引用自已落盘交接 `20261231-0948_worker-to-coordinator_v29-r237z-hel-nsh16-kemono.md` 并已核对磁盘文件存在。

## 4. 可派发子任务清单（按优先级排序）

- [ ] **T1（阻断解除）采集真实 Kemono Flutter 基准截图**：在磁盘充足且非沙箱桌面环境采集桌面 `1920×1209` 与移动 `585×1209`（含 `latest` / `day` / `creators` / `empty` / `error` 及 Dark/Light），落盘至 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`（覆盖 AC #1）。
- [ ] **T2（架构下沉）补齐 `core/venire_state_core` Kemono Crux 切片**：参照 `pawchive_site.rs` 抽离可复用 `creator_archive` 领域状态机或新增 `kemono_site.rs`（覆盖 `parse_query`、`service` 全量 9 平台枚举、`page_size=50` 分页、`follow`/`favorite`、`popular` 日期、revision 递增快照与单测），将 `kemono_contract.ts` 与 `KemonoM3SiteHome.tsx` 的业务逻辑迁移至 Rust Core。
- [ ] **T3（共享配置合入）由 `coordinator` 更新 `@venire/ui` 热点**：在 `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 注册 `KEMONO_SITE_PRESET`、补齐 `creator_archive` 移动端默认 Dock 脊柱（`recommend/search/following/library/me`）及 `_gSiteKemono` 徽标导出。
- [ ] **T4（页面能力补齐）补全详情、标签与认证态 UI**：在复用 `nsh-m3@0.3.3` 前提下补齐帖子详情视图（正文、附件列表+`previewOnly`、评论、修订、创作者公告/Fancards/外链）、`creatorTags` 筛选条、`searchHash`（SHA-256）入口、`cookieOnly` 登录态提示，并扩充跨页（`page >= 2`）测试夹具。
- [ ] **T5（像素验收）重跑 4-Panel 与 `Match(<=12px) >= 95%`**：待 T1 落盘与磁盘空间恢复（`>5Gi`）且 Zeron IPC 恢复后，在隔离目录重跑 `nsh test --target macos --offline` 与 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`，逐项收口至真实基线 `Match(<=12px) >= 95%` 后再更新任务卡为 `VERIFIED`。

## 唯一标记

`[V29-R242U-HEL-VERIFY-NSH16]`
