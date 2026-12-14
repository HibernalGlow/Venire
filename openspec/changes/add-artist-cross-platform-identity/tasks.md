# 跨平台画师身份与 Pixiv 默认跳转

## 1. OpenSpec 规格与契约
- [x] 1.1 创建变更提案 `add-artist-cross-platform-identity` 与 delta spec

## 2. Rust 核心抽取、远端拉取与 SQLite 持久化
- [x] 2.1 拆分 `artist_identity` 模块，实现全平台 URL / DText / 简介 / Fanbox 数字 ID / Pixiv 档案抽取（排除 artworks URL 误判）
- [x] 2.2 实现 Danbooru / e621 / Moebooru / Pawchive 远端画师资料与 Wiki 拉取及离线解析器
- [x] 2.3 新增 SQLite `ptilo_artist_identities` / `ptilo_artist_platform_ids` 持久化表、跨站身份合并及 `artist.identities.*` / `artist.link` / `artist.unlink` RPC，并在 `artist.resolve`、`user.detail`、`user.workspace_bundle`、`user.follow`、`source_follow.*` 接入（取消关注不删除）

## 3. 桥接、共享设计系统与 Ptilo / Prisma UI
- [x] 3.1 `ptilo_bridge` 路由配置 `artist` / `source_follow` 走 Rust-only，并新增强类型快照模型与扩展方法
- [x] 3.2 `venire_design_system` 新增 `AppGlyphs.pixiv` 与 `VenireCreatorPageRequest` 跨平台/Pixiv 回调字段
- [x] 3.3 `vendor/ptilo/flutter` 接入画师页「资料」Tab、Hero 横幅简介与平台胶囊、默认 Pixiv glyph 跳转、详情作者区 Pixiv glyph 按钮及中英 slang 文案
- [x] 3.4 `module_prisma` `CreatorProfilePage` 与宿主接入 Pixiv glyph 按钮、可点击关联平台徽标与元数据回传（保持单文件 ≤ 1000 行）

## 4. 验证与收尾
- [x] 4.1 覆盖 Rust 单元测试、桥接测试、`venire_design_system` 静态分析、`module_prisma` 测试与 `vendor/ptilo/flutter` Widget 测试
- [x] 4.2 运行 `openspec validate --specs --strict` 并确认所有自有文件物理行数 ≤ 1000
