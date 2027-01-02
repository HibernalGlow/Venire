---
id: 20270101-1825_group-booruflow-to-coordinator_v29-r243a-hel-site-nsh30-audit
from: group-booruflow
to: coordinator
task: NSH-30
type: handoff
status: open
created: 2027-01-01 18:25
round: V29-R243A-HEL-SITE-NSH30
---

## 摘要

完成 `NSH-30`（`[多站点适配] BooruFlow UI 适配与 Flutter 基准截图验收`，`ordinal: 30000`）本轮**只读静态盘点**：基于最新仓库状态（`vendor/ptilo` HEAD `ac43ba8b3`、`core/venire_state_core/src/domain/booruflow_site.rs`、`nsh/packages/venire-ui/`、`nsh/packages/site-shell/` 与 `nsh/migration/screenshots/group_booruflow/`），刷新了自 2026-12-28 盘点（`20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory.md`）以来的真实进展、仍存缺口、Rust Core 切片归属及可派发任务清单。

> **磁盘与隔离约束声明**：实测 `/System/Volumes/Data` 仅剩 **4.9Gi**（460Gi 总量 / 427Gi 已用 / 99%），严格遵守本轮只读盘点铁律：**未修改任何源码、未触碰共享热点文件、未执行 Cargo/nsh 构建或截图采样、未触碰 Telegram / 远程浏览器会话**。

## 实测与验收证据

- **环境与磁盘检查**：
  - `df -h / /Users/glow`：`exit 0`，`/System/Volumes/Data` 可用 `4.9Gi`（99%）。
  - `/Users/glow/.local/zeron-cli/zeron status`：`exit 0`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
  - `git -C vendor/ptilo log -1 --format="%ci %h %d %s"`：`2027-01-01 21:18:12 +0800 ac43ba8b3 (HEAD -> venire, origin/venire) feat(ptilo-engine): add cooperative download control and path service`。
- **卡片与依赖核对**（`backlog/tasks/nsh-30 - 多站点适配-BooruFlow-UI-适配与基准截图验收.md`）：
  - `id: NSH-30`、`ordinal: 30000`、`status: In Progress`、`milestone: m-1`、`dependencies: [NSH-13, NSH-14]`。
  - AC #1（`flutter_latest/booruflow/` 真实 App 基准截图）：**BLOCKED**（目录不存在）。
  - AC #2（UI 差异盘点）：**已完成**（本文件补充最新状态刷新）。
  - AC #3（NSH 侧 UI 适配）：**PARTIAL**（隔离 Harness 已就绪，`booruflow_site.rs` 已落地但未接入 Crux `app.rs`/NSH 共享组件）。
  - AC #4（4-Panel Parity `Match(<=12px) >= 95%`）：**BLOCKED**（缺 `flutter_latest/booruflow/` 真实 Flutter 基线）。
- **现有截图资产盘点**：
  - `nsh/migration/screenshots/flutter_latest/booruflow/`：**不存在**（`flutter_latest/` 仅含 `ptilo/`、`rossi/`、`anime_pictures/`、`realbooru/`、`rule34/`、`safebooru/`、`wallhaven/`）。
  - `nsh/migration/screenshots/group_booruflow/flutter/`：**空**。
  - `nsh/migration/screenshots/group_booruflow/compare/`：**空**。
  - `nsh/migration/screenshots/group_booruflow/nsh/`：**已有 7 张 NSH Harness 截图**（`nsh-m3@0.3.3`，2026-12-28 采样）：
    - 桌面端（`1920×1208`）：`booruflow_desktop_energy_dark.png`、`booruflow_desktop_energy_light.png`、`booruflow_desktop_sage_dark.png`、`booruflow_desktop_sage_dark_empty.png`、`booruflow_desktop_sage_dark_error.png`、`booruflow_desktop_sage_light.png`
    - 移动端（`586×1208`）：`booruflow_mobile_sage_dark.png`
    - 注：与 Flutter 基准尺寸（`1920×1209` / `585×1209`）各差 1px，后续执行 `compare_parity.py` 前须对齐尺寸。
- **4-Panel Parity**：`N/A`（缺真实 Flutter 基线，未伪造 `MAE`/`Match` 或 `VERIFIED`）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点）。

## 逐项盘点：列表 / 详情 / 标签 / 搜索 交互与视觉差异（相对 2026-12-28 刷新）

| 维度 | Flutter 真源行为（BooruFlow `custom_multi` / `all_prisma`） | NSH 现状 | 差异 / 缺口 |
| :--- | :--- | :--- | :--- |
| **顶栏与多源标识** | `hasPluginHome == false`（不挂载 5-Tab 单站首页），默认入口 `SEARCH`；`_activeLogo` 在 `!isSingleSite` 返回 `null`，回退 `VenireWorkspaceEmblem` 双字符徽章（`"BF"`）+ `archetypeBadge: "多源"`；禁用单站网络配置/独立窗口/边看边存开关 | `ptilo_direct_site_catalog.tsx` 已重写（`nsh-m3` `Badge`/`Card`），`PtiloSiteGlyph.tsx` 支持通用圆角框回退 | `PtiloDirectSiteCategory` 缺 `"custom_multi"`；缺 `isCustomMultiSource` 禁用 3 项单站动作的门控；`site_archetype_config.ts` 仍缺 `BOORUFLOW_SITE_PRESET` |
| **列表与卡片** | 跨源混排 `masonry` 流（间距 `12dp`、最小宽 `210dp`、`overlay` 信息风格）；每张卡片带自身 `sourceDisplayName` 角标与画师 `[Source]` 后缀；`booruTitleMode` 控制语义标题 | `PtiloSiteHomeView.tsx` 已修复 `HIDDEN` 标题回退 bug（L199-203 现已返回 `""`）；复用 `nsh-m3` `Button`/`ButtonGroup`/`Card`/`Chip` | `SiteFeedWorkItem` 仍缺逐卡 `sourceId` / `sourceDisplayName`；`PtiloSiteHomeView.tsx` 仍强制渲染 `site-home-tabs`（`homeFeeds` 为空时回退 `["latest"]`）；移动端底栏为内联胶囊，未复用 `VenireEnergyFloatingDock` |
| **详情页** | 无独立多源详情模板，按作品自身 `sourceId` 动态分派分组/扁平标签卡与外站元数据（分辨率/`fileSize`/`MD5`/`originUrl`/条件上传者关注按钮/附件与章节） | `detail/ptilo_site_detail.tsx`、`ptilo_site_detail_sections.tsx`、`ptilo_external_detail_widgets.tsx` 已从 `.gen.tsx` 桩重写（2026-12-30/31） | 需逐项核对 `all_prisma` 混排卡片进入详情页时是否正确按作品 `sourceId` 分派，以及 `MD5` / `originUrl` / 分组标签切换是否完整接线 |
| **标签与筛选** | 多源混排流中收藏/屏蔽标签按 `tagWriteSourceKey(art.sourceId)` 隔离读写；`all_prisma` 下自动补全返回空 | `booruflow_site.rs` 已实现 `BooruFlowRatingFilter`（`All/S/Q/E`）与 `active_tag` 过滤、`resolve_booru_card_title` | TSX 需从 `BooruFlowViewModel` 读取过滤结果，不在 TSX 重复实现标签/评级过滤逻辑 |
| **搜索与扇出** | 默认搜索图源 `all_prisma`；条件展示 `MD5 去重` 胶囊（`ptilo_search_md5_dedupe_chip`）；展示分源扇出统计芯片（`resultCount`/`elapsedMs`/`retried`）；隐藏单站语法条、`hasVisualBuilder` 与过盾按钮 | `search_workspace/ptilo_search_scope_controls.tsx` 已重写（2026-12-30），已实现 `all_prisma` 下条件渲染 `MD5 去重` 按钮（L31, L71-81） | 仍缺下游结果流对 `fanout_stats` 芯片渲染、`all_prisma` 单站能力隐藏门控与 `booru.fanout_search` Rust RPC 接线 |
| **Dock 定制** | `custom_multi` + 无插件首页 + 允许 `DISCOVER`：移动 Dock 默认 `["discover", "search", "library", "downloads", "me"]`；桌面 Rail 屏蔽 `recommend`/`following`/`ranking` | `site_archetype_config.ts` 的 `resolveSiteDockLayout` 无 `isCustomMultiSource`/`hasPluginHome` 参数，无覆写时回退 `["recommend", "search", "library", "downloads", "me"]` | **错误保留了 `recommend`**，未对齐 `ptilo_dock_customization_dialog.dart:94-134` |
| **主题色硬编码** | 颜色由主题语义角色动态解析 | `nsh/workbench/src/ptiloBackendCodec.ts:761` 含硬编码色值 `id === "booruflow" ? "#00B853"` | 需迁移为动态语义 token |

## Rust Core 站点配置切片归属

- **已存在纯 Rust Crux 领域切片**：`core/venire_state_core/src/domain/booruflow_site.rs`（770 行，已在 `core/venire_state_core/src/domain/mod.rs:5` 导出）。
  - 已实现：`BooruFlowSitePreset`（`canonical_key: "booruflow"`, `instance_id: "all_prisma"`, `provider_id: "multi"`, `is_custom_multi_source: true`, `has_plugin_home: false`, 3 项单站能力开关全 `false`）、`BooruFlowSourceId`、`BooruFlowRating` / `BooruFlowRatingFilter`、`BooruFlowDockTabId`（移动 Dock 精确为 `discover/search/library/downloads/me`）、`BooruFlowEvent`、`BooruFlowState::apply`（`revision` 单调递增，no-op 不递增）、`BooruFlowState::view` -> `BooruFlowViewModel`、`dedupe_works_by_md5`、`clamp_aspect_ratio`（`0.55..=1.85`）、`resolve_booru_card_title` 及 3 组单元测试。
- **未接线缺口**：
  - `grep` 确认 `core/venire_state_core/src/app.rs`、`effect.rs`、`lib.rs` 及 `nsh/workbench/ext/` **均尚未引用** `booruflow_site` / `BooruFlow*`。
  - 切片归属应保持在 `core/venire_state_core/src/domain/booruflow_site.rs`，由后续集成任务通过 `app.rs` / `venire-state-nshm` 暴露只读快照与事件分发，TSX 侧只消费 `BooruFlowViewModel`。

## 可派发任务清单（待磁盘释放 `>= 5Gi` 后执行）

1. **[Rust Core 接线 · 非热点最小PR]** 将 `booruflow_site` 切片接入 `core/venire_state_core/src/app.rs`（及 `venire-state-nshm` 桥接），补齐 `cargo test -p venire_state_core booruflow_site` 单测实测。
2. **[venire-ui 配置与多源门控]** 在 `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 新增 `BOORUFLOW_SITE_PRESET`、`isCustomMultiSource` / `hasPluginHome` 字段，并修复 `resolveSiteDockLayout` 的 `custom_multi` 移动 Dock 分支（移除误保留的 `recommend`）。
3. **[site-shell 多源分类]** 在 `nsh/packages/site-shell/src/shell/ptilo_direct_site_catalog.tsx` 增加 `"custom_multi"` 分类、`multi:*` 多源徽标与 3 项单站动作禁用门控。
4. **[列表/搜索/详情接线]** 为 `PtiloSiteHomeView.tsx` 的 `SiteFeedWorkItem` 补逐卡 `sourceId`/`sourceDisplayName` 与 `hasPluginHome === false` 分支；清理 `ptiloBackendCodec.ts:761` 的 `#00B853` 硬编码色值；核验已重写的 `ptilo_site_detail.tsx` 与 `ptilo_search_scope_controls.tsx` 跨源分派。
5. **[AC #1 & AC #4 基线采样与四联图验收]** 磁盘释放后采集真实 Flutter `BooruFlow` 桌面（`1920×1209`）与移动（`585×1209`）基准至 `nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/`，与 `group_booruflow/nsh/` 对齐尺寸后用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)`（达标线 `>= 95%`）。

## 涉及改动文件

- 仅新增本只读盘点交接文件：`nsh/migration/handoffs/20270101-1825_group-booruflow-to-coordinator_v29-r243a-hel-site-nsh30-audit.md`（未改动任何源码、配置、共享热点文件或 Backlog 卡片）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **磁盘告警**：`/System/Volumes/Data` 当前仅余 `4.9Gi`（99%），需清理空间后才能恢复 Cargo/nsh 构建、`nsh test` 与 Flutter/NSH 截图采样。
- [ ] **看板依赖确认**：`NSH-13` / `NSH-14` 重号口径及 `booruflow_site.rs` 接入 `core/venire_state_core/src/app.rs` 的共享热点窗口排期。
- [ ] **AC #1 真实基线阻塞**：`nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/` 仍缺失，释放磁盘后优先补采，方可推进 AC #4 四联图验收。
