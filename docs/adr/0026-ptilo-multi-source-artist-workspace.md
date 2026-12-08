# ADR-0026：Ptilo 多站混合画师工作区（统一画师身份 + 多来源）

- **状态**：提议（Proposed）
- **日期**：2026-12-08
- **关联 ADR**：[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0012](./0012-behavioral-ui-parity-infrastructure.md)、[ADR-0016](./0016-library-first-flutter-ui.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)
- **详细设计**：`vendor/ptilo/docs/MULTI_SOURCE_ARTIST_WORKSPACE.md`（子模块 `venire` 分支）
- **交互原型**：`demo/artist_workspace_mixed.html`

## 1. 背景

1. `vendor/Prisma` 的 Pawchive / Kemono / Coomer 适配已移植到 `ptilo-engine::external_sites::pawchive`，RPC `pawchive.creators` / `pawchive.creator_posts` / `pawchive.creator_tags|links|announcements` / `pawchive.health` 已在 Rust 暴露，但 Flutter 无调用方。
2. Flutter `loadArtistWorkspace` 对 `booru:<engine>:<tag>` 一律走 `booru.search` 标签搜索兜底；画师页外部来源退化为单一「插画」Tab。
3. 卡片把来源拼进 `artistName`，不是独立字段。
4. Prisma 的多账号、登录、双向收藏同步在 Ptilo 两侧完全缺失。

## 2. 决策

1. **统一画师身份**：Rust core 新增 `ArtistIdentity` + `SourceHandle{engine, kind: User|Creator|Tag, native_id, service?, confidence, link_origin}`；旧工作区 ID 由 `artist.resolve` 解析，Dart 不解析、不维护平行映射。
2. **跨站关联**在 Rust：`creator_links`、Danbooru wiki、帖子 `source` 反推、同名（仅建议）、手动合并/拆分（持久化，优先级最高）。
3. **混合作品流** `artist.works`：复用 `fanout::merge_and_interleave`；复合不透明游标；服务端排序优先、不支持时本地排序并标注；跨站去重（`alsoOn[]`）；逐站状态隔离故障。
4. **画师页交互**：来源 `ConnectedButtonGroup` 多选（单击切换、双击聚焦/恢复）；Tab 按内容类型、由能力并集决定；工具栏内联搜索、排序（所选来源支持项并集）、只看收藏；聚焦单站用 Prisma 式页码栏 + 跳页，混合视图只翻页/加载更多。
5. **发现入口**：外部画师列表放搜索/发现页，不在画师页另开顶栏 Tab。
6. **账号同步**：Pawchive 多账号与双向收藏同步在 `vendor/ptilo/rust` 实现，接设置分区与关注按钮。

## 3. 里程碑

| 里程碑 | 内容 |
| --- | --- |
| M1 | Pawchive 系画师直连 `pawchive.creator_posts`；Tab 扩为 作品/标签/链接/公告；`artist.resolve` 骨架 |
| M2 | `artist.works` 混合流、来源多选/聚焦、搜索/排序/只看收藏/分页 |
| M3 | 自动关联 + 手动合并拆分持久化 |
| M4 | 发现页外部画师列表 |
| M5 | 多账号、登录、双向收藏同步 |

## 4. 约束与验收

- 业务逻辑单一真源在 `vendor/ptilo/rust`，Flutter 经 `PtiloBackendRouter` FRB 通道消费；不在 Dart/Kotlin 重复实现。
- UI 复用 `venire_design_system` / Expressive 组件（ADR-0016），文案走 slang `ptilo.*`，单文件 ≤ 1000 行。
- 遵循「先子后主」（ADR-0003）：子模块 `venire` 分支提交后回主仓更新 gitlink。
- 每个里程碑按 ADR-0006 覆盖 Rust 单测 + 桥接测试 + Widget/截图对账，并贴 `task verify:migration` 原始输出。
