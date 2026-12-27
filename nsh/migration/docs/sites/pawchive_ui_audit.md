# Pawchive UI 差异盘点与适配规范（`NSH-15`）

> 依据：`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`NSH-13`）及 `~/.freya/projects/ptilo/database/ptilo_rust.db`（`navigation.siteDockLayouts`）。

## 1. 站点基础元数据
| 字段 | 值 |
| :--- | :--- |
| 规范站点键 (`canonicalKey`) | `pawchive` |
| 实例 / 引擎 ID | `instanceId: "pawchive"`, `providerId: "pawchive"` |
| 原型 (`PtiloSiteArchetype`) | `creatorArchive`（`creator_archive`，徽标 `归档`） |
| 展示名称 / 简写 | `Pawchive` / `PW` |
| 主题强调色 | `#C05621`（`0xFFC05621`） |
| 站点图标 | `vendor/ptilo/flutter/lib/site_icons/pawchive.png` |
| 副标题 | `创作者归档 · Fanbox / Patreon` |

## 2. 相对 Pixiv 主站的 UI / 导航差异
1. **默认首页 Tab**：Pixiv 为 `RECOMMEND`；Pawchive（`creatorArchive`）为 **`SEARCH`**。
2. **站点浏览区允许的 Tab（`allowsTabName`）**：
   - **保留**：`FOLLOWING`（语义文案重写为 **`关注创作者`**）、`SEARCH`（文案 `搜索`）；兼容旧版时可选 `DISCOVER`。
   - **隐藏**：`RECOMMEND`、`RANKING`（Pixiv 专属推荐与榜单）。
   - **全局脊柱区照常放行**：`LIBRARY`、`QUICKREVIEW`、`STATS`、`ME`、`DOWNLOADS`、`SETTINGS`、`BROWSER`。
3. **Dock 布局覆盖（`~/.freya/` 实测）**：`ptilo_rust.db` 中 `navigation.siteDockLayouts` 当前仅含 `['danbooru', 'telegram', 'x']`，**尚无 `pawchive` 专属覆盖**，因此默认继承 `FREYA_PTILO_DEFAULTS.navigation` 并叠加 `creatorArchive` 原型门控。
4. **复用 `@venire/ui` 与默认设置要求**：
   - 外观/排版：`FREYA_PTILO_DEFAULTS.appearance`（`calm_m3e` Dark、`CLOVER_4_LEAF`、`transparentTitleBar: true`）
   - 侧栏与顶栏：`FREYA_PTILO_DEFAULTS.navigation` + `FREYA_PTILO_DEFAULTS.topBar`
   - 卡片与详情：`FREYA_PTILO_DEFAULTS.cards`（`masonry`, `radius: 8`, `spacing: 12`, `overlay`）+ `FREYA_PTILO_DEFAULTS.detail`（`floating_center`, `sidebarWidthDp: 444`）
   - 搜索与下载：`FREYA_PTILO_DEFAULTS.search` + `FREYA_PTILO_DEFAULTS.download`（`concurrent: 3`, `pathTemplate: "{source}/{artist}/{id}_{title}_p{page}.{ext}"`）
   - **隔离原则**：不在公共 `@venire/ui` 组件内写 `if (site === 'pawchive')` 特判，统一走 `archetype: "creator_archive"` 配置驱动。

## 3. 剩余待办（AC #1 / #3 / #4）
- [ ] #1 启动实机 `vendor/ptilo`（`venire` 分支）并切换至 `Pawchive`，采集桌面端 `1920×1209` 与移动端 `585×1209` 真实基准截图至 `nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/`。
- [ ] #3 基于 `creatorArchive` 原型配置与 `FREYA_PTILO_DEFAULTS` 编写 Pawchive NSH Showcase / 页面适配。
- [ ] #4 完成 4-Panel 对比（`Match(<=12px) >= 95%`）并写入交接单。
