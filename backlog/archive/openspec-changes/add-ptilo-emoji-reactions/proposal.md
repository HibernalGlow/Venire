# Proposal: Ptilo Emoji Reaction 与肌肉记忆轮盘留存体系

> **变更分类（Change Classification）**：`FEATURE | BEHAVIOR | VISUAL | ARCHITECTURE | INTEGRATION`

## Why

1. Ptilo 现有评价与留存工具存在高频表达断层：Pixiv 远端收藏是二元公有/私有状态，本地留存（`ptilo_keeps` / `ptilo_account_keeps`）只是无情绪/分类语义的布尔开关，而 `TagWorkspace` / 收藏整理（`PtiloBookmarkOrganizeSheet`）需要输入或跳转弹窗，无法做到「浏览时零打断、零打字、靠肌肉记忆瞬间评价」。
2. 根据交互调研（[ptilo-emoji-reaction-research-2026-12-14.md](../../../docs/research/ptilo-emoji-reaction-research-2026-12-14.md)）及对现有 Ptilo 底座的核查：`venire_design_system` 已提供 `VenireControlDial` 径向轮盘原语、`PtiloUnifiedFilter` 已统一局部集合筛选、`artist_identity` 已支持跨站画师聚合、`PtiloSceneContextMenuRegion` 已占用了卡片长按/右键。需要在此底座上建立单层封闭 Emoji Reaction + 本地留存合并 + 双作用域 + 动态保存视图体系，而不另起炉灶重建平行的收藏夹或筛选系统。

## What Changes

- **FEATURE / BEHAVIOR · Emoji Reaction 与本地留存（Keep）统一升级为「Emoji 留存仓」**：
  - 给作品打任意 Emoji Reaction 时自动纳入本地留存（Keep），兼容存量 `ptilo_keeps` / `ptilo_account_keeps` 作为 `explicitKeep = true`（「仅留存 / 未贴 Emoji」），不注入假 Emoji。
  - 短按原 Keep 按钮切换「仅留存」，按住/拖甩 Keep 同样可开 Emoji 轮盘；移除作品最后一个 Emoji 时，非纯留存作品自动退出留存并提供 5s 撤销；纯留存作品保留 Keep 状态。
  - 与远端收藏默认解耦：提供默认关闭的设置项 `reactions.autoBookmarkOnReact`，开启后添加 Emoji 时才正向联动远端收藏（移除 Reaction 永不反向取消收藏）。
- **FEATURE / ARCHITECTURE · 双作用域隔离与跨站画师聚合**：
  - 以 `(subjectType, subjectKey, emojiId)` 物理与查询隔离 `artwork` 与 `artist` 两个作用域，绝不自动把作者 Emoji 继承到作品；在画师工作区提供用户主动触发且可撤销的「一键应用到该画师全部作品」。
  - 画师关联 `ArtistIdentity` 后绑定统一跨站键 `identity:<identity_id>` 并合并历史单站键；未关联画师按 `SourceHandle::key()` 独立读写。
- **VISUAL / BEHAVIOR · 肌肉记忆 Emoji 轮盘、可选第二环与完整选择器**：
  - 在 `venire_design_system` 中复用 `VenireControlDial` 弧度与手势仲裁能力提供共享径向 Emoji 轮盘：固定方位内圈（默认 6 扇区，支持 4–8 自定义，永不随近期记录漂移以保全肌肉记忆），可选默认关闭的固定方位第二环（4–8 扇区，将肌肉记忆扩展至 12–16 项），以及混合手势（按住拖甩松手速切、短按/停中心展开常驻多选、中心 `⋯` 进入完整选择器）。
  - 完整选择器含搜索、7 个 Ptilo 语义分组（喜爱/画风/构图/色彩/情绪/用途/其他）、各作用域独立最近 12 项与自定义 Emoji（Unicode 或本地图片、必填名称、排序优先级、可选等价 `TagGroup` 标签）。
- **VISUAL / INTEGRATION · 卡片右上角胶囊、双入口触发、详情页与快速回顾联动**：
  - 作品卡片接管并扩展右上角原 `[📦]` Keep 徽标位：空态零占位、纯留存显示 `[📦]`、有 Emoji 显示最多 3 个按用户优先级排序的胶囊 + `+N`（无数字计数，`overlay` / `below` / `minimal` 三样式统一，零增高且不挤占窄卡底部画师行）。
  - 卡片双入口触发：`BookmarkArtistAnchor` `[♥]` 按钮按住/拖甩唤出轮盘（期间抑制 3.2s 画师快跳胶囊防重叠，短按 `[♥]` 保持原收藏行为不变）；桌面 hover/焦点显轻 `[＋]`；`PtiloSceneContextMenuRegion` 右键/长按/`Shift+F10` 提供兜底入口。
  - 作品详情页新增常驻可换行不折叠 Reaction 行；`QuickReviewDialAction` 新增 `openEmojiReaction` 动作使快速回顾轮盘可直接评价当前作品。
- **FEATURE / INTEGRATION · 统一筛选扩展、Emoji 留存仓、动态保存视图与批量整理**：
  - 扩展 `PtiloUnifiedFilter` 与 Rust `collection_filter.rs`，增加作品/画师评价筛选维度（`any` / `all` / `exclude` 及跨作用域组合）并经 `PtiloCollectionActiveFilterChips` 展示；将筛选条件保存为动态视图（`SavedReactionView`），删除视图不影响任何 Reaction/Keep 数据。
  - `PtiloKeepView` 升级为 Emoji 留存仓（顶部 Emoji 筛选条 + 「仅留存 / 未贴 Emoji」分组 + 保存视图入口）；在画师多选条（`PtiloArtistSelectionBar`）与库多选场景增加批量添加/按并集移除评价。
- **ARCHITECTURE / INTEGRATION · Rust-only 后端路由与 WebDAV LWW 云同步**：
  - 所有持久化、筛选与云同步落在 `vendor/ptilo/rust/`（`ptilo-storage` 与 `ptilo-engine`），保持 `ptilo_rust.db` `PRAGMA user_version = 14` 不变；`reactions` 与 `saved_views` 前缀注册为 `PtiloBackendRoutingConfig.singleRustFirst` 的 Rust-only 能力。
  - 新增 `emojiReactions` 云同步域（受 `syncIncludeEmojiReactions` 控制，默认开启），通过显式 `deletedAt` 墓碑参与全量同步、`.delta` 增量同步、待上传计数与事务性 ZIP 备份；轮盘配置与自动收藏开关随 `PtiloSettingsStore` 同步。

## Capabilities

### New Capabilities
- `ptilo-emoji-reactions`: Ptilo 作品与画师 Emoji Reaction + 本地留存统一模型、固定方位肌肉记忆轮盘（含可选第二环）与完整选择器、卡片右上角胶囊与双入口触发、统一筛选扩展与动态保存视图、自定义 Emoji 与批量整理。

### Modified Capabilities
- `ptilo-artist-workspace`: 新增画师工作区独立私人评价行与可撤销「一键应用到全部作品」，确保画师网格不混入画师自身评价。
- `shared-data`: 新增 `emojiReactions` 云同步域、显式墓碑三路 LWW 合并、ZIP 备份隔离边界与 `PRAGMA user_version = 14` 保持约束。
- `backend-contracts`: 将 `reactions` 与 `saved_views` 纳入 `PtiloBackendRoutingConfig.singleRustFirst` 的 Rust-only 能力前缀清单，禁止失败后回退 Kotlin。

## Affected IDs

- **新增稳定 ID**（详见 `openspec/ids.yaml`）：
  - `feature.ptilo.emoji_reaction_keep_vault`
  - `feature.ptilo.emoji_reaction_dual_scope`
  - `feature.ptilo.emoji_reaction_radial_wheel`
  - `feature.ptilo.emoji_reaction_card_and_surfaces`
  - `feature.ptilo.emoji_reaction_filter_and_views`
  - `feature.ptilo.artist_workspace_reactions`
  - `feature.ptilo.emoji_reaction_cloud_sync`
  - `contract.backend.ptilo_reactions_rust_only`
- **关联已有 ID**：`contract.backend.ptilo_rust_first`、`data.freya.shared_root`、`contract.design.single_source`、`screen.ptilo.artist_workspace`、`data.ptilo.artist_backend`、`feature.ptilo.bookmark_state_sync`、`feature.ptilo.cloud_sync_pending_count`、`feature.ptilo.tag_dictionary_cloud_sync`。

## Out of Scope

- 不编写 Compose Multiplatform（CMP）或 Kotlin 新业务逻辑与新 UI（遵循 ADR-0018，Ptilo 后端全部 Rust 化，Flutter UI 仅在 `vendor/ptilo/flutter` 维护）。
- 不做全量 Unicode Emoji 列表选择器（坚持 12 个内置 + 用户自定义封闭可控集合）。
- 不新建静态成员列表式的「Collections / 文件夹」实体（集合即动态 `SavedReactionView` 筛选条件）。
- 绝不自动将画师 Emoji Reaction 继承到其下作品（仅支持用户主动点击且可撤销的「一键应用」）。
- 本提案阶段不修改 `venire.DESIGN`（遵循 `design` skill 的 `READ -> FOLLOW -> VERIFY`，后续 UI 落地后再在用户明确同意时评估补充 `components.reaction_wheel` / `components.reaction_pill`，且不触碰 `locked` 路径）。
- 不改动 MCP 工具清单，也不批量生成与本提案无关的其他迁移账本或 ADR 规格。

## Impact

- **主仓**：`openspec/`（本变更及 `ids.yaml`）、`bridges/ptilo_bridge/`（类型化 RPC 扩展、Rust-only 路由前缀与状态化 `LoopbackPtiloTransport`）、`flutter/packages/venire_design_system/`（共享肌肉记忆径向 Emoji 轮盘组件）、`flutter/packages/venire_bento_detail/`（`BookmarkArtistAnchor` 按住/拖甩轮盘回调与画师快跳提示抑制）。
- **子模块 `vendor/ptilo`（`venire` 分支）**：`rust/crates/ptilo-storage/`、`rust/crates/ptilo-engine/`（表结构、RPC、筛选器扩展、云同步域）、`flutter/lib/`（卡片/详情/画师/留存仓/筛选/快速回顾/设置/i18n）、`flutter/test/`。
