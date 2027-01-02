# NSH-31 多站点适配 Unified UI 静态盘点交接

- **id**: `v29-r242w-hel-site-nsh31-inventory`
- **marker**: `[V29-R242W-HEL-SITE-NSH31]`
- **from**: `group-unified` (read-only static inventory)
- **to**: `coordinator`
- **task**: `NSH-31`（`[多站点适配] Unified UI 适配与 Flutter 基准截图验收`，`status: In Progress`，`ordinal: 31000`，`milestone: m-1`，`priority: low`，`assignee: ['@group-unified']`，`dependencies: ['NSH-13', 'NSH-14']`）
- **canonical_site_key**: `multi:unified`（`categoryId: 'custom_multi'`，`providerId: 'multi'`，`badgeText: '多源'`，默认搜索源 `all_prisma`，`isCustomMultiSource: true`）
- **type**: `inventory`
- **status**: `open`
- **verdict**: `READ_ONLY_INVENTORY / NOT_VERIFIED`
- **timestamp**: `2027-01-01T18:22:10-08:00`

---

## 1. 环境检查与执行边界（严格只读）

- **磁盘空间（`df -h / /Users/glow`）**:
  - `/`: 可用 `4.9Gi`（总容量 `460Gi`，已用 73%）
  - `/System/Volumes/Data`: 可用 `4.9Gi`（总容量 `460Gi`，已用 99%，`427Gi / 460Gi`）
- **Zeron 状态（`/Users/glow/.local/zeron-cli/zeron status`）**:
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 69143)`
  - `IPC: not listening on 127.0.0.1:27654`
- **构建与采样跳过说明**: 本任务明确约定「只读盘点不改代码、不触共享热点文件；本机磁盘约 4.9Gi（<5Gi），严禁 Cargo/nsh 构建或截图采样」，因此本轮**未执行**任何 `cargo build`、`nsh build`、`nsh test`、实时截图采样或 `compare_parity.py` 新跑。
- **未修改文件清单**: 未修改源码、`vendor/`、`flutter/`、`backlog/tasks/nsh-31...`、`nsh/migration/ledger/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`；未执行 `git commit`；未触碰 Telegram / 远程浏览器 / Quill。
- **验收状态（AC）核对**:
  - AC #1（`flutter_latest/unified/` 基准截图）: **未完成**（目录不存在）
  - AC #2（R1 交接文件）: **已完成**
  - AC #3（R26 `nsh-m3@0.3.3` 升级）: **隔离 harness 已完成**；共享热点 `site_archetype_config.ts` 与 `PtiloSiteGlyph.tsx` 待协调者合并
  - AC #4（四联图与无头测试验收）: **未完成 / 阻塞**（缺真实 Unified Flutter 基准图 + 本轮磁盘 <5Gi 禁构建 + 历史 `nsh test` 挂起于 `Building the Rust crate nsh-m3…`）
- **结论**: 严禁标为 `VERIFIED`，保持 `READ_ONLY_INVENTORY / NOT_VERIFIED`。

---

## 2. 原版 Dart 真源事实与命名边界

1. **站点目录与分类（`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` & `ptilo_direct_site_catalog.dart`）**
   - `PtiloSiteArchetype` 枚举仅包含 `pixiv`、`creator_archive`、`booru`、`comic`、`messaging`、`social`；`custom_multi` **不是**枚举变体，而是 `kPtiloSiteCategoryOrder` 中的 `categoryId`（`['pixiv', 'creator_archive', 'booru', 'comic', 'social', 'custom_multi']`）。
   - 全局主干标签（非 standalone 时常驻）: `LIBRARY`、`QUICKREVIEW`、`STATS`、`ME`、`DOWNLOADS`、`SETTINGS`、`BROWSER`。
   - `buildPtiloDirectSiteCatalog` 将自定义多源工作区（`enabledInstanceIds.length > 1`，如 BooruFlow / Unified）置尾：
     - `canonicalKey: 'multi:${ws.id}'`
     - `instanceId: ws.resolveDefaultSearchInstanceId() ?? 'all_prisma'`
     - `providerId: 'multi'`、`badgeText: '多源'`、`categoryId: 'custom_multi'`、`isCustomMultiSource: true`
     - `siteNetworkSourceId: null`、`onEdit: null`、`onOpenInNewWindow: null`、`onToggle: null`（无新窗口打开、无单站开关）
2. **默认搜索源与 `all_prisma` 门控（`ptilo_workspace_navigation.dart` & `all_prisma` 37 处引用）**
   - `resolvePtiloWorkspaceSearchSourceId`: 当 `defaultGalleryScope != SINGLE && enabledIds.length > 1` 时默认 `'all_prisma'`；仅当会话值等于 `'all_prisma'` 或仍在 `enabledIds` 中时恢复。
   - 当 `activeSearchSourceId == 'all_prisma'` 时，本地排行执行动作（`ptilo_workspace_local_ranking_run_actions.dart:71,96,143`）与预设动作（`ptilo_workspace_preset_actions.dart:302`）直接提前返回（禁用）；`ptilo_search_external_slivers.dart:183,254` 在 `allSources` 为真时隐藏单源控件。
3. **搜索范围条与警告横幅（`vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`）**
   - `PtiloSearchSourceScopeStrip` 第一行：`VenireExpandableSheetButton`（`图源`）、`VenireMoreMenuButton` 下拉（`Pixiv` / `跨源统一（全部启用）` / 各已启用外源）、条件 `VenireSelectablePill`（`MD5 去重`，仅在 `hasExternal && activeSearchSourceId == 'all_prisma'` 时显示）、媒体筛选胶囊（`全部` / `插画` / `漫画` / `动图` / `小说`，通过 `PtiloMediaLens`）。
   - `PtiloSearchWarningsBanner`: 最多展示 3 条 `warnings`（`maxLines: 2`，`ellipsis`）。
4. **命名歧义隔离（勿混淆）**
   - `flutter/apps/unified/lib/unified_preferences.dart` 是**宿主启动入口选择器**（`venire.host.startupEntry` / `StartupConfigFile` mtime 仲裁救援机制），**不是** `multi:unified` 图库浏览 UI；严禁并入 `unified_site.rs`（应归属宿主/平台偏好层）。

---

## 3. 列表 / 详情 / 标签 / 搜索 / 分页交互与视觉差异对照

| 维度 | 原版 Flutter / Dart 真源 | 兄弟原型（Pixiv / BooruFlow） | NSH 现状（`group_unified/` & `venire-ui/`） | 差异与缺口 |
| :--- | :--- | :--- | :--- | :--- |
| **列表密度与布局** | 桌面高密度 5 列瀑布流；移动端双列自适应，底部不遮挡作者与收藏按钮 | Pixiv/BooruFlow 复用高密度瀑布流与底部留白安全区 | `UnifiedRealParity.tsx` 仅渲染单行 4 张卡片（`UNIFIED_PAGE_SIZE = 4`），底部大面积留白；移动端 `586×1208` 底部浮条（`跨源统一 · all_prisma \| MD5 去重: 开`）遮挡卡片 2 作者/收藏按钮 | 缺真实瀑布流密度、自适应列数与移动端底部安全内边距 |
| **导航栏（移动端）** | 自适应宽度与图标排布，无横向裁切 | 同左 | R1 截图 `586×1208` 下 `NavigationBar` 左右端（`首页` / `我的`）横向裁切 | 移动端窄屏项间距/排版未对齐 |
| **搜索范围与顶栏** | `VenireExpandableSheetButton(图源)` + `VenireMoreMenuButton` 下拉（Pixiv/跨源统一/各外源）+ 条件 `MD5 去重` 胶囊 + `PtiloMediaLens`（全部/插画/漫画/动图/小说）+ `PtiloSearchWarningsBanner`（最多 3 条，`maxLines: 2`） | 单源站隐藏跨源下拉与 MD5 去重；`all_prisma` 下禁用排行/预设与单源控件 | 仅平铺 6 个过滤 chip + MD5 chip + 结果计数徽标 | 缺少 `图源` 可展开按钮、下拉菜单、`PtiloMediaLens` 媒体筛选、最多 3 条的警告横幅、`all_prisma` 下单源控件禁用门控 |
| **分页机制** | 瀑布流无限滚动 / 流式分页 | BooruFlow 使用统一分页/游标状态 | `UnifiedPaginationBar` 使用静态 `上一页/下一页` 按钮，且 `UNIFIED_PAGE_SIZE = 4` 与分页逻辑写在 TS `unified_data.ts` | 需改为游标/流式无限滚动并下沉分页状态至 Rust Core |
| **标签交互** | 卡片/详情展示标签并支持点选追加搜索、排除标签 | Pixiv 支持标签直搜与收藏；Booru 支持标签池与 rating | `UnifiedRealParity.tsx` **零**标签 chip 展示与点选搜索接线；`ptilo_unified_collection_filter_content.tsx` 虽含标签查询/`users入り` 阈值/受众/AI 过滤/日期范围，但仅作为独立弹窗组件存在 | 列表/详情缺标签展示与点击入搜；本地集合筛选弹窗未接入 Unified harness |
| **详情与媒体表面** | 完整详情页与多源元信息、统一媒体播放器 | `detail_dynamic_color.rs` / `image_detail.rs` | `nsh/packages/venire-ui/src/components/detail/VenireUnifiedMediaSurface.tsx` 仅为 `NativePlaybackSurface` 透传别名 | 缺 Unified 多源详情页接线（来源徽标、MD5 合并来源明细、跨源标签跳转） |
| **主题切换** | 跟随用户选择或系统动态明暗切换 | 统一 `ThemeProvider` 语义 token | R237x 已确认：`UnifiedRealParity.tsx` 的 `toggle-theme` 仅更新本地 `isDark` 信号，但 `nsh-m3@0.3.3` `ThemeProvider` 直接读取系统 `dark()` 并忽略外部 `isDark` | 需核对 `nsh-m3@0.3.3` 主题覆盖机制或使用可注入方案 |

---

## 4. 站点差异参数 → Rust Core 配置切片归属矩阵

遵循架构铁律：业务状态、过滤、排序、MD5 去重、分页、状态机、`all_prisma` 门控一律下沉 `core/venire_state_core`（Crux `Event -> Model -> Effect -> ViewModel`，单调递增 `revision`，不可变快照）；NSH TSX 仅保留绘制、布局、动画、滚动偏移、焦点、临时输入与视口缓存。

### A. 直接复用现有切片（`core/venire_state_core/src/domain/`）
- `site_switch.rs`: 站点切换、`canonicalKey`（`multi:unified`）、`categoryId: 'custom_multi'`、无单站开关/无新窗口标志（`isCustomMultiSource: true`）。
- `search_workspace.rs`: 工作区搜索范围解析、`activeSearchSourceId`（默认 `all_prisma` 与会话恢复校验）。
- `top_bar_config.rs`: 顶栏可见槽位与 `all_prisma` 门控下隐藏单源动作（排行/预设/单源设置）。
- `feed_density/`: 桌面 5 列 / 移动 2 列密度与瀑布流列宽计算参数。
- `shape_config.rs` & `motion_config.rs`: M3E 圆角、容器形状与过渡动效配置。
- `settings_schema.rs`: 设置项声明与校验 schema（不含 `flutter/apps/unified/lib/unified_preferences.dart` 宿主启动入口配置）。
- `detail_dynamic_color.rs` & `image_detail.rs`: 详情页动态取色与图片详情状态。
- `booruflow_site.rs`: 现成的多源 Crux 模板（含 MD5 去重、rating 过滤、dock tabs、aspect ratio clamp），可抽取共享多源原语。

### B. 建议新增切片
- **`core/venire_state_core/src/domain/unified_site.rs`**（或从 `booruflow_site.rs` 抽共享 `multi_source_kernel` + 薄 `UnifiedSitePreset`）:
  - `UnifiedSiteState` / `UnifiedSiteViewModel`（单调递增 `revision`）
  - 启用源列表与默认 `all_prisma` 回退规则
  - `md5_dedupe_enabled`（仅 `has_external && active_search_source_id == "all_prisma"` 可用/可见）
  - `media_lens`（`All` / `Illust` / `Manga` / `Ugoira` / `Novel`）
  - `warnings: Vec<SearchWarning>`（最多 3 条截断规则）
  - `single_source_controls_enabled: bool`（`all_prisma` 时为 `false`，统一门控排行/预设/单源动作）
  - 合并结果排序、MD5 去重、分页游标与 `has_more`（替代 TS `unified_data.ts` 中的 `filterAndSortUnifiedItems` 与 `UNIFIED_PAGE_SIZE = 4`）
  - 标签筛选条件与本地集合筛选参数（对接 `ptilo_unified_collection_filter_content.tsx` 的排序、标签、`users入り` 阈值、受众、AI 过滤、日期范围）
- **明确排除**: `flutter/apps/unified/lib/unified_preferences.dart`（`venire.host.startupEntry` / `StartupConfigFile`）不归入 `unified_site.rs`。

---

## 5. NSH 现状缺口汇总

1. **业务逻辑滞留 TS（架构红线）**: `nsh/migration/screenshots/group_unified/unified_data.ts`（194 行）仍承载 `filterAndSortUnifiedItems`、MD5 去重、排序、分页（`UNIFIED_PAGE_SIZE = 4`）与 source chip spec。
2. **缺少 `unified_site.rs` 切片**: `core/venire_state_core/src/domain/`（共 69 个文件）暂无 `unified_site.rs`。
3. **搜索条与警告横幅缺失**: `UnifiedRealParity.tsx`（348 行）与 `UnifiedComponents.tsx`（391 行）缺 `VenireExpandableSheetButton(图源)`、`VenireMoreMenuButton` 下拉、`PtiloMediaLens` 媒体筛选与 `PtiloSearchWarningsBanner`。
4. **列表密度与移动端裁切**: 桌面仅 4 卡单行；移动 `586×1208` 底部浮条遮挡卡片 2 操作区，`NavigationBar` 左右项（`首页` / `我的`）横向裁切。
5. **详情与标签接线空白**: `VenireUnifiedMediaSurface.tsx` 仅别名透传；`ptilo_unified_collection_filter_content.tsx` 未接入 Unified harness；无标签 chip 展示与点选入搜。
6. **主题切换失灵（R237x 已确认）**: `nsh-m3@0.3.3` `ThemeProvider` 忽略外部 `isDark` 信号，导致 `toggle-theme` 不生效。
7. **工具链与离线校验阻塞（R237x 历史记录）**:
   - `nsh check --offline` 退出码 1（离线缺失 `@typescript/typescript-darwin-arm64-7.0.2.tgz`，且 `nsh-m3 0.3.3 ships no API record`）。
   - `nsh test --target macos --offline UnifiedRealParity.test.tsx` 曾挂起在 `Building the Rust crate nsh-m3…`。
8. **静态规范表现良好（R237x 已扫）**: `App.tsx` (2L)、`UnifiedComponents.tsx` (391L, 19 `accessibilityLabel`)、`UnifiedRealParity.tsx` (348L, 15 `accessibilityLabel`)、`unified_data.ts` (194L, 12 `accessibilityLabel`)、`UnifiedRealParity.test.tsx` (79L) — 均 `hex=0`、`numberOfLines=0`、`<svg>=0`。

---

## 6. 现有基准截图与非同源（NON-ISO）四联图留档

### A. 现有文件实测尺寸（只读 `sips` / `ls -la`）
- `nsh/migration/screenshots/flutter_latest/unified/`: **不存在**（AC #1/#4 核心阻塞）
- `nsh/migration/screenshots/group_unified/nsh/`（2026-12-28 R1 留档）:
  - `unified_desktop_dark_latest.png`: `1920×1208`（`460067` bytes）
  - `unified_desktop_dark_score.png`: `1920×1208`（`467085` bytes）
  - `unified_desktop_light_latest.png`: `1920×1208`（`460626` bytes）
  - `unified_mobile_dark_latest.png`: `586×1208`（`199368` bytes）
- 可用代理基准（非同源）:
  - `nsh/migration/screenshots/flutter_latest/ptilo_search_energy_dark_unified.png`: `1920×400`（`77309` bytes，仅搜索条非整页）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/hub-0.png`: `1920×1209`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/hub-0.png`: `585×1209`

### B. 既有 NON-ISO 四联图实测值（引自 R208 / R237x 交接，非本轮新跑）
- `r237x_proxy_unified_desktop_dark_latest_vs_hub0.png`（`4609215` bytes）: `MAE=69.09`, `Match(<=12)=25.8%`
- `r237x_proxy_unified_mobile_dark_latest_vs_hub0.png`（`1426025` bytes）: `MAE=68.33`, `Match(<=12)=25.7%`
- `r237x_proxy_unified_desktop_dark_latest_vs_search_strip.png`（`575311` bytes）: `MAE=46.58`, `Match(<=12)=3.9%`
- `proxy_unified_desktop_dark_score_vs_hub0.png`（`4624491` bytes）: `MAE=69.45`, `Match(<=12)=25.8%`

---

## 7. 可派发任务清单（无共享热点冲突）

> **前置门禁**: 涉及 Cargo / `nsh` 构建、单测、截图采样的任务，必须待本机可用磁盘恢复至 `>=5Gi`（建议留足编译空间）后再启动。

| 优先级 | 任务编号/标题 | 归属文件（隔离边界） | 核心内容 | 依赖/阻塞 |
| :--- | :--- | :--- | :--- | :--- |
| **P0** | `NSH-31-A` 采样真实 Unified Flutter 基准图 | `nsh/migration/screenshots/flutter_latest/unified/`（独立输出） | 同尺寸（桌面 `1920×1208` / 移动 `586×1208`）、同主题、同状态采集真实 `multi:unified` 整页基准图（明暗 + `all_prisma` / 单源） | 磁盘 >=5Gi + 真实运行环境 |
| **P0** | `NSH-31-B` 新增 `unified_site.rs` 纯 Rust Crux 切片 | `core/venire_state_core/src/domain/unified_site.rs`（必要时抽共享 `multi_source_kernel` 给 `booruflow_site.rs`） | 迁移过滤/排序/MD5 去重/游标分页/`all_prisma` 门控/`media_lens`/`warnings`(<=3)/集合筛选参数；单调递增 `revision`；严禁并入 `unified_preferences.dart` | 协调者确认 `domain/mod.rs` 导出时机 |
| **P1** | `NSH-31-C` 补齐搜索范围条、警告横幅与媒体筛选 UI | `nsh/migration/screenshots/group_unified/UnifiedComponents.tsx` & `UnifiedRealParity.tsx`（及对应 `venire-ui` 独立组件） | 复刻 `VenireExpandableSheetButton(图源)`、`VenireMoreMenuButton` 下拉、条件 `MD5 去重`、`PtiloMediaLens` 胶囊、`PtiloSearchWarningsBanner` | 依赖 `NSH-31-B` ViewModel；复用 `nsh-m3@0.3.3` |
| **P1** | `NSH-31-D` 修复列表密度、移动端底栏遮挡与导航裁切 | `nsh/migration/screenshots/group_unified/UnifiedRealParity.tsx` | 桌面改 5 列高密度瀑布流、移动改双列 + 底部安全区避让浮条；修复 `NavigationBar` `首页`/`我的` 横向裁切；改无限滚动游标分页 | 可与 `NSH-31-C` 串行 |
| **P1** | `NSH-31-E` 剥离 TS 业务逻辑并接入标签与详情表面 | `nsh/migration/screenshots/group_unified/unified_data.ts`（瘦身为 fixture/类型）、接入 `ptilo_unified_collection_filter_content.tsx` 与详情标签 chip | 删除 TS `filterAndSortUnifiedItems` / MD5 去重 / `UNIFIED_PAGE_SIZE=4`；补标签展示与点选入搜、多源详情来源徽标 | 依赖 `NSH-31-B` |
| **P2** | `NSH-31-F` 修复 `ThemeProvider` 明暗切换与共享文件合并 | 由协调者处理 `site_archetype_config.ts`、`PtiloSiteGlyph.tsx` 及 `nsh-m3@0.3.3` 主题注入 | 修复 `toggle-theme` 被系统 `dark()` 覆盖问题；合并 R26 共享配置 | 协调者统一调度（共享热点） |
| **P2** | `NSH-31-G` 执行真实四联对照验收与 `nsh test` | `nsh/migration/screenshots/group_unified/compare/` + 独立验收交接 | 磁盘恢复后运行 `nsh test --target macos --offline UnifiedRealParity.test.tsx` 与 `compare_parity.py`，更新 MAE / `Match(<=12)` | 依赖 `NSH-31-A..F` 与磁盘 >=5Gi |

---

## 8. 相关引用路径

- 任务卡: `/Users/glow/Base/Code/Freya/Venire/backlog/tasks/nsh-31 - 多站点适配-Unified-UI-适配与基准截图验收.md`
- 既有交接:
  - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20261231-0935_group-unified-to-coordinator_v29-r237x-hel-nsh31.md`
  - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20261230-r208_hel-parity-unified.md`
- 本交接文件: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1815_group-unified-to-coordinator_v29-r242w-hel-site-nsh31-inventory.md`
