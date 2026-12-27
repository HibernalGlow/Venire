# 画师跨平台身份抽取、简介资料展示与默认 P 站跳转

## Why
外部站点（Danbooru / e621 / Moebooru / Kemono / Coomer / Pawchive 等）通常在画师档案、Wiki、外部链接或帖子来源中提供该作者在其他平台的身份（Pixiv、X/Twitter、Fanbox、Patreon、Skeb 等）及简介别名。当前外站画师页缺少「资料/简介」与跨平台身份展示、详情与画师页缺乏默认的 Pixiv 跳转入口，且已采集的平台 ID 未独立于关注状态持久化到数据库。

## What Changes
- **FEATURE / BEHAVIOR / VISUAL / INTEGRATION**：在 Rust 核心统一抽取外站与 Pixiv 画师简介、别名与多平台身份 ID，并在画师工作区「资料」标签、Hero 横幅与托管创作者页展示。
- 在非 Pixiv 画师区域（Hero 横幅、顶栏操作、作品详情作者区、托管创作者主页）默认提供 P 站（Pixiv）glyph 图标跳转：已解析到 Pixiv UID 时直达画师工作区，未解析到时默认触发站内 Pixiv 画师搜索。
- 在 Rust SQLite 中独立持久化已采集的画师元数据与所有平台 ID（无论是否关注、取消关注均保留），并提供读写与合并/拆分 RPC。

## Capabilities
### New Capabilities
无。

### Modified Capabilities
- `ptilo-artist-workspace`：新增跨平台身份提取与简介展示、默认 Pixiv glyph 跳转及独立于关注的平台 ID 持久化需求。

## Impact
涉及 `vendor/ptilo/rust/crates/ptilo-engine`、`bridges/ptilo_bridge`、`flutter/packages/venire_design_system`、`flutter/modules/module_prisma` 与 `vendor/ptilo/flutter`。范围外（out of scope）为修改 `venire.DESIGN` locked token 或引入独立于 Rust 的第二套解析真源。
