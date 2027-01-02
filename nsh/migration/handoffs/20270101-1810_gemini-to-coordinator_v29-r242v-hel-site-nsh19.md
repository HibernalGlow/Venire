# Handoff: [V29-R242V-HEL-SITE-NSH19] `NSH-19` Yande.re 站点 UI 静态盘点与基准缺口审计

- **任务唯一标记**: `V29-R242V-HEL-SITE-NSH19`
- **时间**: 2027-01-01 18:10 (-08:00)
- **方向**: worker (`@group-yandere`) → `coordinator`
- **模式**: **纯只读静态盘点**（零代码修改、零共享热点触碰、零 Cargo/nsh 构建、零截图采样）
- **任务卡**: `backlog/tasks/nsh-19 - 多站点适配-Yandere-UI-适配与基准截图验收.md`
  - **完整标题**: `[多站点适配] Yande.re UI 适配与 Flutter 基准截图验收`
  - **状态 / 里程碑 / 优先级 / 顺序**: `In Progress` / `m-1` / `high` / `ordinal: 19000`
  - **依赖**: `NSH-13`、`NSH-14`
  - **结论**: **`STATIC_AUDIT_COMPLETE` / `NOT_VERIFIED`**（因本机可用磁盘 `4.9Gi < 5Gi` 且 `flutter_latest/yandere/` 真实 Flutter 基线仍缺失，严格不标记 `VERIFIED`）

## 1. 环境与磁盘门禁实测

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 根卷磁盘空间 | `df -h /` | `0` | `/dev/disk3s1s1 460Gi 13Gi 4.9Gi 73% /`（**可用 `4.9Gi < 5Gi`，按约束未执行任何 Cargo/nsh 构建或截图采样**） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| 变更边界 | — | — | 未修改任何源码、未触碰 `nsh/workbench/App.tsx` / `nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/` / `vendor/` / `flutter/` / `backlog/tasks/nsh-19*.md` |

## 2. 真源与现有资产盘点

### 2.1 原版 Flutter / QJS 真源
- `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_yandere.dart`（由 `vendor/ptilo/flutter/sites/yandere/index.ts` 构建）：
  - `uuid`: `ptilo.site.yandere`，`name`: `Yande.re`，`sourceId`: `yandere`，`archetype`: `booru`
  - `contentTypes`: `["illustration"]`
  - `capabilities`: `["getNavigation","search","popular","getDetail","autocomplete","buildWebLinks"]`
  - `navigation[0].views`: `latest` (`search`) / `day` (`popular`) / `week` (`popular`) / `month` (`popular`)
  - `sorts`: `["date_desc","date_asc","score_desc","random"]`（无 Danbooru 的 `updated_desc` / `fav_desc`）
- `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 259-267)：
  - `id: 'yandere'`，`icon: 'YD'`，`subtitle: '高清原图 · 扫图归档'`，`providerId: 'moebooru'`，`instanceId: 'booru.yandere'`，`accentColorArgb: 0xFFB83254`
- `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart` (lines 150-161)：`_gSiteYandere`（几何 Y 字 + 顶部中心圆点饰钉 `solid: true`）

### 2.2 现有基线与截图资产
| 路径 | 状态 | 说明 |
| --- | --- | --- |
| `nsh/migration/screenshots/flutter_latest/yandere/` | **缺失** | `flutter_latest/` 仅含 `anime_pictures`、`ptilo`、`realbooru`、`rossi`、`rule34`、`safebooru`、`wallhaven` |
| `nsh/migration/screenshots/group_yandere/nsh/` | 存在（6 张，Dec 28） | `yandere_desktop_{dark_latest,dark_day_dated,dark_empty,dark_error,light_day}.png`、`yandere_mobile_dark_latest.png` |
| `nsh/migration/screenshots/group_yandere_r236/compare/` | 存在（4 张，Dec 31） | 均为同原型 `safebooru` 诊断四联图（非真实 Yande.re 基线）；R238C 记录桌面 `MAE=45.10 / Match(<=12)=28.6%`，移动 `MAE=39.25 / Match(<=12)=42.8%` |
| `nsh/migration/screenshots/group_yandere_r240c/` | **空产出** | 仅拷贝脚本与 `nsh-m3.shim.tsx`，`nsh/` 与 `compare/` 目录均为空 |

> 历史交接：`20261231-0950_worker-to-coordinator_v29-r238c-hel-nsh19-yandere.md` 记录 `group_yandere_r236/` 已通过 `nsh check --offline` 与 `nsh build --offline`，但本轮因可用磁盘 `4.9Gi < 5Gi` 未复跑构建/测试。

## 3. 逐项差异盘点：列表 / 详情 / 标签 / 搜索 / 分页

| 维度 | 原版 Yande.re（Moebooru）真源 | NSH 共享组件现状（`PtiloSiteHomeView.tsx` 等） | 交互 / 视觉差异 |
| --- | --- | --- | --- |
| **列表与卡片** | `contentTypes: ["illustration"]`；`booruTitleMode: "SEMANTIC"`；`mediaHeaders: { Referer: base + "/" }`；`author` 字段实为上传者 `uploaderName` | `PtiloSiteHomeView.tsx:207` 固定 `cardWidth = compact() ? 170 : 196`；未接入 `Referer` 媒体头配置；卡片直接透传 `artistName` | 1) 窄屏 `293pt`（`586px@2x`）下单卡 `170px` 靠左留白，未做双列均分/自适应；2) 卡片层面未区分上传者与画师，容易在列表态误标 uploader 为画师 |
| **顶栏与图标** | `archetype: booru`，视图 `latest/day/week/month` + `random`（5 Tab）；矢量图标 `_gSiteYandere` | `siteGlyphs.ts:139-148, 607, 634-635` **已完整移植** `gSiteYandere`；但 `sites/PtiloSiteGlyph.tsx:241-263` 仅分支处理 `danbooru/x/aibooru/realbooru` | **双轨分裂**：顶栏引用 `PtiloSiteGlyph` 仍渲染通用圆角方框，未复用 `siteGlyphs.ts` 的 `ptiloSiteGlyphForKey("yandere")` |
| **移动端 Dock** | 无 `siteDockLayouts.yandere` 覆写时走 `_preferredMobileTabs` 5 项（`首页/搜索/收藏/下载/我的`） | `PtiloSiteHomeView.tsx:557-611` 使用固定 `paddingHorizontal: 18` + `columnGap: 12` + 外层 `paddingHorizontal: 14` | 在 `293pt`（`586px@2x`）宽度下 5 个 Tab 必然横向溢出并裁切首尾文字（已在 `group_yandere/nsh/yandere_mobile_dark_latest.png` 复现） |
| **详情字段** | `getDetail` 先查 `/post.json?tags=id:{id}&limit=1`，再调 `api_version=2&include_tags=1` 提取 `tagGroups`；`faults`/`style` 折叠归入 `meta`；过滤 `unknown_artist`/`artist_unknown`；暴露 `score`、`md5`、`fileSize`、`width×height`、`originUrl`、`sourceUrl` | `PtiloSiteHomeView.tsx` 仅回调 `onOpenDetail(id)`，未声明站点级详情字段映射与标签分组折叠策略 | 共享详情壳需按 Rust Core 配置识别 `moebooru` 详情二次拉取与 `faults/style → meta` 折叠，并保留 `Referer` 防盗链头 |
| **标签与评级** | 原生仅 3 档：`s → general`、`q → questionable`、`e → explicit`（`isR18 = e || q`）；自动补全 `/tag.json?name={q}*&order=count&limit=20` | `site_archetype_config.ts:55-61` 的 `SITE_RATING_FILTER_OPTIONS` 硬编码 5 档 `ALL / G / S / Q / E`；`yandere_preset.ts` 在隔离目录自建 4 档 `ALL / S / Q / E` | 共享 `PtiloSiteHomeView` 在 Yande.re 上会多出无效的 `G` 过滤 Chip；且 `popular` 视图本身不支持按 tag/rating 参数透传过滤（需在 Rust Core 显式表达能力边界） |
| **搜索语法** | `buildTags` 将 `sorts` 转为 `order:id`/`order:score`/`order:random`，单选 rating 追加 `rating:s|q|e`；支持 `login + password_hash` 或 `cookie` 认证 | `core/venire_state_core/src/domain/search_workspace.rs` 已实现 `SearchSource::Yandere` 与 `build_booru_search_request`，但 `sort` 映射为通用 `popular_desc`/`date_asc`/`date_desc`，未区分 `random` | `search_workspace.rs` 对 Moebooru 缺少 `random` 排序分支与 `rating` 映射差异（`q` 标为 `sensitive` 还是 `questionable`） |
| **分页行为** | `search`: `page >= 1`、`limit ∈ [1, 100]`（默认 `40`），`hasNext = rows.length >= limit`；`popular`: `page > 1` 直接返回空列表（`hasNext: false`）；带日期调用 `/post/popular_by_{day,week,month}.json?year=&month=&day=`，无日期调用 `/post/popular_recent.json?period=1d|1w|1m` | `PtiloSiteHomeView.tsx:161-162, 524-552` 始终显示 `prev / next` 分页栏且默认 `totalPages = 3` | 在 `day/week/month` 热门 Tab 下仍展示可点击的「下一页」，与 Moebooru `popular` 单页契约冲突 |

## 4. Rust Core 配置切片现状与归属建议

### 4.1 已有 Rust Core 覆盖（`core/` 实测）
- `core/venire_state_core/src/domain/search_workspace.rs`：`SearchSource::Yandere`、`provider_id() => "yandere"`、`engine() => "moebooru"`、`normalize_booru_source_key("Yande.re") => "yandere"`、`canonical_booru_artwork_id`、`build_booru_search_request`。
- `core/venire_state_core/src/domain/site_switch.rs:110`：`"yande.re" => "yandere"`。
- `core/venire_state_core/src/domain/detail_panel/translation.rs:93`：`"yandere" | "konachan" | "konachan_com" => "moebooru"`。
- `core/venire_state_core/src/domain/booruflow_site.rs:30-60`：`BooruFlowSourceId::Yandere`。
- `core/venire_source_core/src/prisma/mod.rs:41, 249`：`normalize_source_key` 与 `default_site_catalog()` 注册（`PrismaApiDialect::MoebooruJson`、`engine_key: "moebooru"`、`zero_based_pagination: false`、`requires_credentials: false`、`supports_nsfw: true`、`rust_engine_backed: true`）。

### 4.2 缺失与建议下沉的配置切片（`core/venire_state_core`）
按「业务放纯 Rust Crux，NSH 仅绘制」铁律，建议新增框架无关站点配置切片（如 `core/venire_state_core/src/domain/site_profile.rs`），集中收敛以下差异参数，消除 TSX/harness 多处硬编码：

1. **身份与视觉锚点**：`canonical_key`、`instance_id`、`provider_id`、`archetype`、`display_name`、`subtitle`、`icon_text`、`accent_seed_argb`（`0xFFB83254`）。
2. **导航与内容能力**：`home_feeds`（`[latest, day, week, month]`）、`sorts`（`[date_desc, date_asc, score_desc, random]`）、`content_types`（`[illustration]`）、`booru_title_mode`（`SEMANTIC`）。
3. **评级映射**：`rating_filter_options`（Moebooru 为 `[ALL, S, Q, E]`，不含 `G`）、`rating_token_map`（`s/q/e`）、`r18_ratings`（`[q, e]`）。
4. **分页与热门端点策略**：`search_default_limit: 40`、`search_max_limit: 100`、`popular_supports_pagination: false`、`popular_supports_date: true`、`popular_date_path_template`、`popular_recent_periods`。
5. **详情与防盗链策略**：`detail_requires_v2_tag_groups: true`、`detail_tag_group_aliases`（`faults/style -> meta`）、`author_is_uploader: true`、`ignored_artist_tags`（`unknown_artist`/`artist_unknown`）、`media_referer_mode: OriginSlash`、认证形态（`login + password_hash` / `cookie`）。

## 5. NSH 现状缺口与可派发任务清单

| 优先级 | 归属 | 目标文件 | 任务内容 |
| --- | --- | --- | --- |
| **P0（阻塞验收）** | 采样通道 / 实机 | `nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/` | 释放磁盘至 `>= 5Gi` 并恢复 Zeron IPC 后，采集真实 Flutter App `Yande.re` 桌面端（`1920×1209`）与移动端（`585×1209`）基线截图；再跑 `compare_parity.py` 验收 `Match(<=12) >= 95%` |
| **P1（共享热点）** | `coordinator` | `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` | 收敛双轨实现，直接委托 `icons/siteGlyphs.ts` 的 `ptiloSiteGlyphForKey`，立即补齐 `yandere`（及其他 26 站）矢量图标 |
| **P1（共享热点）** | `coordinator` | `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` | 新增 `YANDERE_SITE_PRESET`；将 `SITE_RATING_FILTER_OPTIONS` 改为按 `preset`/Rust Core 下发（Moebooru 输出 `ALL/S/Q/E`） |
| **P1（共享热点）** | `coordinator` | `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` | 修复 (1) 移动端底栏 5 Tab 在 `293pt` 溢出（改弹性分配或收敛间距）；(2) 移动端卡片宽度按视口双列自适应；(3) `popular` Tab 隐藏/禁用分页 `next` 按钮 |
| **P2（Rust Core）** | Rust Core 组 | `core/venire_state_core/src/domain/site_profile.rs` & `search_workspace.rs` | 新增纯 Rust `SiteProfile` 配置切片并补齐 `search_workspace.rs` 的 `random` 排序分支与 Moebooru 评级映射 |
| **P2（隔离校验）** | `@group-yandere` | `nsh/migration/screenshots/group_yandere_r240c/` | 磁盘恢复后对齐 `group_konachan_r240c` 的 `nsh-m3.shim.tsx` 修复（`LoadingIndicator`/`Shape`/`Carousel`/`tertiaryContainer`/响应式 `isCompact()`），补跑 `nsh test --target macos --offline YandereRealParity.test.tsx` 与采图 |

## 6. 变更 / 交接 / 既有截图路径汇总

- **本轮唯一新增交接文件**: `nsh/migration/handoffs/20270101-1810_gemini-to-coordinator_v29-r242v-hel-site-nsh19.md`
- **既有相关交接（只读引用）**: `nsh/migration/handoffs/20261231-0950_worker-to-coordinator_v29-r238c-hel-nsh19-yandere.md`
- **既有截图与审计（只读引用）**:
  - `nsh/migration/screenshots/group_yandere/yandere_ui_audit.md`
  - `nsh/migration/screenshots/group_yandere/nsh/`（6 张 Dec 28 NSH 实拍）
  - `nsh/migration/screenshots/group_yandere_r236/compare/yandere_vs_safebooru_ref_{desktop,mobile}_4panel_r238c.png`（非真实 Yande.re 基线诊断图）
  - `nsh/migration/screenshots/flutter_latest/yandere/`（**缺失**）
