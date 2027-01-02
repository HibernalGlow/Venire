# Handoff: V29-R242V-HEL-SITE-NSH20 (`NSH-20` Gelbooru 站点 UI 静态盘点)

- **时间**: 2027-01-01 18:09 (-08:00)
- **轮次标记**: `V29-R242V-HEL-SITE-NSH20`
- **方向**: worker (`@group-gelbooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`（`ordinal: 20000`，依赖 `NSH-13` / `NSH-14`，当前状态 `In Progress`）
- **本轮性质**: **只读静态盘点**（未改任何源码、未触碰共享热点文件、未执行 `git commit`）
- **整体结论**: **`PARTIAL` / `BLOCKED`**（静态盘点已完成；因本机可用磁盘 `4.9Gi < 5Gi`，严格遵守禁令未执行 Cargo/nsh 构建与截图采样，且 `nsh/migration/screenshots/flutter_latest/gelbooru/` 真实基线仍缺失，**不标 `VERIFIED`**）

## 1. 环境与磁盘门控实测

- **`df -h / /Users/glow`**（`exit_code: 0`）：
  - `/dev/disk3s1s1` (`/`): `460Gi` Size / `13Gi` Used / **`4.9Gi` Avail** (73%)
  - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` Size / `427Gi` Used / **`4.9Gi` Avail** (99%)
- **`/Users/glow/.local/zeron-cli/zeron status`**（`exit_code: 0`）：
  - `Engine: running (pid 69143)`
  - `IPC: not listening on 127.0.0.1:27654`
  - `Mode: synced`
- **执行禁令核查**：可用磁盘 `4.9Gi < 5Gi`，本轮**未执行**任何 `cargo`、`nsh check`、`nsh build`、`nsh test`、`compare_parity.py` 或截图采样命令。

## 2. 真源与基线核对

- **Dart / JS 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_gelbooru.dart`（版本 `1.2.1`，`archetype: "booru"`，`providerId: "gelbooru_dapi"`，`pageSize = 42`）：
    - `capabilities`: `["getNavigation", "search", "getDetail", "getComments", "autocomplete", "buildWebLinks"]`
    - `contentTypes`: `["illustration", "video"]`
    - `navigation`: `[{ id: "home", views: [{ id: "latest", method: "search" }] }]`
    - `sorts`: `["date_desc", "date_asc", "score_desc", "updated_desc", "random"]`
    - 凭据双轨：无 `userId`/`apiKey` 时走 HTML 列表页解析（`page=post&s=list&pid=(page-1)*42`）；有 `userId`+`apiKey` 时走 JSON DAPI（`page=dapi&s=post&q=index&json=1&limit=42&pid=page-1`）；只传其一直接抛 `Incomplete Gelbooru API credentials`。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（`kPtiloQuickSiteTemplates`）：
    - `id: 'gelbooru'`, `name: 'Gelbooru'`, `icon: 'GB'`, `subtitle: '全量标签帖子流'`, `providerId: 'gelbooru_dapi'`, `instanceId: 'booru.gelbooru'`, `accentColorArgb: 0xFF0E7490`, `archetype: PtiloSiteArchetype.booru`。
  - `nsh/packages/venire-ui/src/components/icons/siteGlyphs.ts`：已内置对照 `gelbooru.png` 的几何 G 字轮廓 `gSiteGelbooru`。
  - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`：检索 `gelbooru` 命中 **0** 处（直连目录尚未独立注册，仅通过 `ptilo_site_archetype.dart` 快速模板与 QJS 插件暴露）。
- **Flutter 基准截图现状**：
  - `nsh/migration/screenshots/flutter_latest/gelbooru/`：**不存在**（真实 Gelbooru 桌面/移动基线缺失）。
  - 同原型参考：`nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png` 与 `mobile/safebooru_dark_latest.png`（均为 2026-12-28 采集的 `0 results / No posts` 空搜索页，不可作为有内容 Gelbooru 首页的 MAE 验收真值）。
- **既有 NSH 产物**：
  - `nsh/migration/screenshots/group_gelbooru/`（R27 原版，含 `gelbooru_contract.ts` / `GelbooruComponents.tsx` / `GelbooruRealParity.tsx` / `GelbooruRealParity.test.tsx` 及 2026-12-28 截图）
  - `nsh/migration/screenshots/group_gelbooru_r236/`（R236 隔离目录，2026-12-31 使用 `nsh-m3.shim.tsx` 跑通 `nsh test` 2/2，含 7 张 `1920×1208` / `586×1208` 截图与 2 张 Safebooru 诊断四联图）
  - `nsh/migration/screenshots/group_gelbooru_r238c/`（2026-12-31 隔离源码副本，无 `nsh/` 截图输出）
  - **历史参考实测（非本轮重跑）**：R236 `nsh test --target macos --offline` `2 passed, 0 failed`；诊断四联图（vs Safebooru 空搜索页）桌面 `MAE=55.38, Match(<=12)=22.0%`、移动 `MAE=55.00, Match(<=12)=20.8%`。

## 3. 交互与视觉差异逐项盘点（列表 / 详情 / 标签 / 搜索 / 分页）

| 维度 | Gelbooru 原版真源（`ptilo_qjs_gelbooru.dart` / `ptilo_site_archetype.dart`） | 相对 Pixiv / 同原型站点差异 | 现有 NSH (`group_gelbooru_r236`) 现状与缺口 |
| --- | --- | --- | --- |
| **导航与顶栏** | `archetype: booru`，仅允许 `SEARCH` / `DISCOVER`（全局资产脊柱放行）；`homeFeeds: ["latest"]`，`sorts: ["date_desc","date_asc","score_desc","updated_desc","random"]`；种子色 `#0E7490` | 相比 Pixiv 无「推荐/关注/榜单」主 Tab，也不支持日期榜切换；相比 Danbooru（`day/week/month` + `fav_desc`）缺少收藏排序与热度周期榜；相比 Realbooru（无 `random`）多了「随机」排序 | 顶栏 `ButtonGroup` 正确收敛为 `最新 / 最高分 / 随机` 3 Tab；但 `site_archetype_config.ts` 中尚未导出 `GELBOORU_SITE_PRESET`（仅存在 `DANBOORU_SITE_PRESET`、`X_SITE_PRESET`、`REALBOORU_SITE_PRESET`） |
| **列表卡片** | `contentTypes: ["illustration", "video"]`；`title` 默认 `"#"+id`；`rating` 含 `general/sensitive/questionable/explicit`（`isR18` 匹配 `q/e`）；`authorName` 从 `tagGroups.artist` 排除 `unknown_artist/artist_unknown`；`originalUrl` 过滤 `/samples/` 与 `/thumbnails/` | 相比 Danbooru 缺少原生池/图集（Pool）元信息；HTML 列表模式仅能从 `img[title]` 解析 `rating/score/user/tags`，无宽高/原图/MD5，详情页才补全；支持 `video`（`.webm`/`.mp4`） | R236 已实现 G/S/Q/E 评级角标、排名角标及 `masonry`/`stream` 切换；**缺口**：未区分 `video` 卡片角标/时长占位，未在无原图场景下展示列表级元数据退化提示 |
| **详情页** | `getDetail` 从 HTML 解析 `section[data-id]`、`Size: W x H`、`Source`、`Uploader`、`Posted`、`data-score`、`gelcomVideoPlayer`（视频 `poster`/`src`）；`getComments` 按每页 `10` 条解析 `commentBody` 与 `paginator` | 相比 Pixiv 无多页漫画（`pageCount` 恒为 1）与小说模式；相比部分 Booru（如 Danbooru）评论与标签分组高度依赖 HTML 解析 | **缺口**：`group_gelbooru*` 目前仅覆盖列表/搜索/分页/空错态，**尚无**独立 Gelbooru 详情抽屉/页面、视频播放器态及评论分页（`10`/页）预览组件 |
| **标签体系** | `groupedTags` 按 `li.tag-type-*` 分类并归一化 `metadata` → `meta`；`autocomplete` 调 `/index.php?page=autocomplete2&type=tag_query&term=...`（默认上限 20，空格转 `_`） | 相比 Pixiv 标签结构为扁平标签+翻译；Gelbooru 需按 artist/character/copyright/general/meta 分组，且支持 `rating:` 负向排除语法 | **缺口**：`GelbooruComponents.tsx` 仅支持简单字符串匹配过滤，**未接入**分组标签渲染、`_`/空格归一化、`rating:` 语法解析与 `autocomplete` 建议下拉 |
| **搜索与评级** | 输入串 `rating:safe` 自动替换为 `rating:general`；若 query 已含 `rating:` 则不重复注入；多选评级时用 `-rating:xxx` 排除法；`sort:` 已存在时不重复追加；空列表必须匹配 `Nobody here but us chickens!` 才视为合法空态 | 相比 Danbooru（`rating:s/q/e/g` 且匿名限 2 标签）Gelbooru 匿名无硬编码 2 标签限制，但采用 `general` 替代 `safe` 语义与排除法拼接 | 已实现 `normalizeGelbooruRating`（`safe`→`general`）与 `Nobody here but us chickens!` 空态文案；**缺口**：多选评级筛选（目前单选 Chip）及 `rating:`/`sort:` 已存在时的防重拼接逻辑尚未下沉到 Rust Core |
| **分页交互** | `pageSize = 42`；HTML 列表以 `pid=(page-1)*42` 偏移翻页，通过 `&pid=page*42"` 判断 `hasNext`；DAPI 以 `pid=page-1` 页码翻页，通过 `@attributes.count > page*42` 判断 `hasNext` | HTML 偏移分页与 DAPI 页码分页两套规则并存；评论区为独立 `pid=(commentPage-1)*10` | `gelbooru_contract.ts` 仅硬编码 `GELBOORU_PAGE_SIZE = 42` 常量，演示分页 `perPage = 4`；**缺口**：未区分 HTML 偏移 vs DAPI 页码/总数模式，也未下沉分页状态机至 Rust Core |
| **主题与视觉** | Dart 种子色 `0xFF0E7490`；`nsh-m3@0.3.3` 动态语义色 | 需兼容 `Sage Dark/Light` 与 `Energy Dark/Light` | **缺口**：R236 `nsh-m3.shim.tsx` 未通过 Context 订阅 `appearance`，导致浅色模式下 `NavigationRail` / `Card` / `SearchBar` / `Chip` 仍保留深色底色；`group_gelbooru/` 原版仍存在隐藏状态切换条位于 `top:0, right:0` 遮挡顶栏热区的问题 |

## 4. 站点差异参数应归属的 Rust Core 配置切片

遵循「业务放纯 Rust Crux，NSH 仅绘制」铁律，参照既有 `core/venire_state_core/src/domain/booruflow_site.rs`（`Event → Model → ViewModel`，单调递增 `revision`），建议新增独立切片 **`core/venire_state_core/src/domain/gelbooru_site.rs`**（不修改共享热点 `mod.rs` / `index.ts`，由 `coordinator` 统一挂载）：

1. **`GelbooruSitePreset`（静态声明式配置，对应 `ptilo_site_archetype.dart` + `ptilo_qjs_gelbooru.dart`）**：
   - `canonical_key`: `"gelbooru"`, `instance_id`: `"booru.gelbooru"`, `provider_id`: `"gelbooru_dapi"`
   - `base_origin`: `"https://gelbooru.com"`, `accent_seed_argb`: `0xFF0E7490`
   - `page_size`: `42`, `comment_page_size`: `10`, `autocomplete_limit`: `20`
   - `supported_sorts`: `["date_desc", "date_asc", "score_desc", "updated_desc", "random"]`
   - `content_types`: `["illustration", "video"]`
   - `empty_list_sentinel`: `"Nobody here but us chickens!"`
2. **`GelbooruAuthMode` & `GelbooruPaginationMode`**：
   - `HtmlOffset { pid: u64 }`（匿名 HTML，`pid = (page - 1) * 42`）
   - `DapiJson { page_index: u64, total_count: u64 }`（携带 `user_id` + `api_key`，`pid = page - 1`）
   - `IncompleteCredentials` 显式错误态（仅传其一）
3. **`GelbooruQueryBuilder`（纯函数）**：
   - `rating:safe` → `rating:general` 归一化
   - 多选评级集合 `BTreeSet<GelbooruRating>` 自动生成单选 `rating:X` 或排除法 `-rating:Y`
   - 检测 query 中已存在 `rating:` / `sort:` 时防重注入
   - 空格转 `_` 与 `autocomplete` 词条规范化
4. **`GelbooruState` / `GelbooruEvent` / `GelbooruViewModel`**：
   - 管理 `revision`、`active_tab`（`latest` / `score` / `random`）、`active_nav_tab`、`rating_filters`、`layout_mode`（`masonry` / `stream`）、`pagination`、`view_state`（`ready` / `empty` / `error`）、`detail_post`、`comment_page`、`tag_groups`（`artist` / `character` / `copyright` / `general` / `meta`）与 `autocomplete_suggestions`。
   - NSH TSX 仅消费不可变 `GelbooruViewModel` 并派发 `GelbooruEvent`，移除 `gelbooru_contract.ts` 中重复的过滤、评级归一化与分页业务函数。

## 5. NSH 现状缺口汇总

1. **真实 Flutter 基线缺失（最高优先级阻塞）**：`nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/` 尚无真实 Gelbooru 桌面（`1920×1209`）与移动（`585×1209`）截图。
2. **共享配置未注册**：`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 未包含 `GELBOORU_SITE_PRESET`；`ptilo_direct_site_catalog.dart` 也未注册直连目录条目。
3. **Rust Core 切片未落地**：`core/venire_state_core/src/domain/` 中已有 `booruflow_site.rs`、`anime_pictures_site.rs`、`pawchive_site.rs`、`site_switch.rs`，**唯独缺** `gelbooru_site.rs`。
4. **详情 / 视频 / 分组标签 / 评论分页缺位**：当前 harness 仅覆盖列表、简单搜索、单选评级与分页条。
5. **多目录分叉与 Shim 缺陷**：`group_gelbooru/`、`group_gelbooru_r236/`、`group_gelbooru_r238c/` 并存；R236 shim 浅色模式组件背景未跟随主题切换；R27 原版隐藏状态条遮挡 `site-action-layout`。
6. **磁盘容量阻塞**：`/System/Volumes/Data` 仅余 `4.9Gi`（99%），无法安全执行 Cargo/nsh 构建与截图采样。

## 6. 可派发后续任务清单（按依赖排序）

- **T1（阻塞前置 · 运维/用户侧）**：清理本机磁盘使可用空间恢复 `>= 5Gi`（如确认清理旧 `target/` 或冗余临时目录），随后恢复 `zeron` IPC 监听（`127.0.0.1:27654`）。
- **T2（基线采集 · `vendor/ptilo`）**：在 `venire` 分支采集真实 Gelbooru 桌面端（`1920×1209`）与移动端（`585×1209`）基线截图至 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/`（覆盖有内容首页、空结果页、暗/亮色）。
- **T3（Rust Core 下沉 · `core/venire_state_core`）**：新建 `src/domain/gelbooru_site.rs` 实现 `GelbooruSitePreset`、`GelbooruQueryBuilder`、双轨分页与 `GelbooruState` 单元测试；向 `coordinator` 提交挂载请求（`shared-file-request`）。
- **T4（共享站点配置合入 · `coordinator`）**：在 `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 补齐 `GELBOORU_SITE_PRESET`（保持 `accentRole` 与动态语义色，避免硬编码），并同步清理 `group_gelbooru` 隐藏切换条遮挡问题。
- **T5（UI 缺口补齐 · `@group-gelbooru`）**：基于真实 `nsh-m3@0.3.3` 与 `GelbooruViewModel` 补齐：视频卡片标识、分组标签（artist/character/copyright/general/meta）、多选评级与防重 `rating:`/`sort:` 提示、独立详情页与评论分页（`10`/页）预览。
- **T6（最终截图验收 · `@group-gelbooru`）**：在磁盘满足条件后，用真实 `nsh-m3@0.3.3`（去 shim，复核浅色模式）跑通 `nsh test --target macos --offline`，再用 `compare_parity.py` 对齐真实 Gelbooru 基线产出四联图，核验 `Match(<=12) >= 95%` 后再申请将 `NSH-20` 标记 `VERIFIED`。

## 7. 禁改边界核查

- 本轮仅新建本只追加交接文件：`nsh/migration/handoffs/20270101-1809_group-gelbooru-to-coordinator_v29-r242v-hel-site-nsh20-static-audit.md`。
- 未修改任何源码、任务卡、共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。
- 未执行 Cargo/nsh 构建或截图采样，未触碰系统设置或 Telegram/Quill 会话。
