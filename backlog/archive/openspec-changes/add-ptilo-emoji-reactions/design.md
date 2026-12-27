# Design: Ptilo Emoji Reaction 与肌肉记忆轮盘留存体系

## Context

- 变更动机与范围边界见 [proposal.md](proposal.md)；本设计继承 [ADR-0003](../../../docs/adr/0003-per-module-vendor-and-upstream-sync.md)（`vendor/ptilo`「先子后主」工作流）、[ADR-0006](../../../docs/adr/0006-parity-and-verification-gates.md)（三层验收门禁）、[ADR-0008](../../../docs/adr/0008-pluggable-design-system-themes.md)（主题系统与动态取色）、[ADR-0016](../../../docs/adr/0016-library-first-flutter-ui.md)（公共 UI 包优先与禁止业务侧手搓控件）、[ADR-0018](../../../docs/adr/0018-ptilo-rustification-and-dual-bindings.md)（Ptilo 后端全 Rust 化与 Room v14 兼容）与 [ADR-0026](../../../docs/adr/0026-ptilo-multi-source-artist-workspace.md)（跨站画师工作区）。
- 视觉契约以仓库根 [venire.DESIGN](../../../venire.DESIGN) 为唯一真源：本阶段执行 `READ -> FOLLOW -> VERIFY`，仅引用点路径，不直接修改 `venire.DESIGN` 或任何 `locked` 路径；待 UI 实现验收时再决定是否经用户确认补充 `components.reaction_wheel` 与 `components.reaction_pill`。
- 关联稳定 ID（`openspec/ids.yaml`）：
  - 新增：`feature.ptilo.emoji_reaction_keep_vault`、`feature.ptilo.emoji_reaction_dual_scope`、`feature.ptilo.emoji_reaction_radial_wheel`、`feature.ptilo.emoji_reaction_card_and_surfaces`、`feature.ptilo.emoji_reaction_filter_and_views`、`feature.ptilo.artist_workspace_reactions`、`feature.ptilo.emoji_reaction_cloud_sync`、`contract.backend.ptilo_reactions_rust_only`。
  - 联动已有：`contract.backend.ptilo_rust_first`、`data.freya.shared_root`、`contract.design.single_source`、`screen.ptilo.artist_workspace`、`data.ptilo.artist_backend`、`feature.ptilo.bookmark_state_sync`、`feature.ptilo.cloud_sync_pending_count`、`feature.ptilo.tag_dictionary_cloud_sync`。

## Goals / Non-Goals

**Goals:**
- 以单层封闭词表 + 双作用域 + 动态保存视图，把「浏览瞬间标记」与「现有 Keep 本地留存」合二为一。
- 在 `venire_design_system` 中抽离可复用的固定方位肌肉记忆径向轮盘组件（含可选第二环与混合手势），避免业务模块重复实现手势仲裁与边缘扇区算法。
- 全量存储、跨站画师键归一、统一集合筛选扩展、批量应用与 WebDAV LWW 云同步全部在 Rust 落地，维持 `ptilo_rust.db` `PRAGMA user_version = 14`。

**Non-Goals / Out of Scope:**
- 不在 Compose Multiplatform / Kotlin 编写新业务逻辑或 UI。
- 不修改 `venire.DESIGN` 锁定路径（`locked`），不在 Flutter 业务模块（`flutter/modules/module_ptilo/lib`）复制 UI。
- 不做全量 Unicode 选择器，不做静态成员集合实体，不自动把画师 Reaction 继承到作品。

---

## Decisions

### Decision 1：Keep 统一模型与 SQLite 表设计（`PRAGMA user_version = 14` 兼容）

- **支撑 ID**：`feature.ptilo.emoji_reaction_keep_vault`、`feature.ptilo.emoji_reaction_dual_scope`、`contract.backend.ptilo_reactions_rust_only`
- **选型理由**：存量 `ptilo_keeps` 与 `ptilo_account_keeps` 为布尔留存表；直接在其旁增设扩展表并在读取/写入层统一语义，既不破坏既有 `keep.*` RPC，也不迁移旧表结构（`ptilo_rust.db` 保持 `PRAGMA user_version = 14`）。
- **表结构（落入 `ptilo-storage` / `EXTENDED_TABLES_SQL` `CREATE TABLE IF NOT EXISTS`）**：
  1. `ptilo_reaction_emojis`：`emojiId TEXT PRIMARY KEY`, `glyph TEXT NOT NULL`, `imageRef TEXT NOT NULL DEFAULT ''`, `label TEXT NOT NULL`, `groupKey TEXT NOT NULL`, `builtin INTEGER NOT NULL DEFAULT 0`, `sortOrder INTEGER NOT NULL`, `equivalentTag TEXT`, `updatedAt INTEGER NOT NULL`, `deletedAt INTEGER`。内置 12 项在初始化时按幂等种子写入，允许调整 `sortOrder`；删除仅针对自定义项，写入 `deletedAt` 墓碑。
  2. `ptilo_reactions`：`subjectType TEXT NOT NULL`（`artwork` | `artist`）, `subjectKey TEXT NOT NULL`, `emojiId TEXT NOT NULL`, `createdAt INTEGER NOT NULL`, `updatedAt INTEGER NOT NULL`, `deletedAt INTEGER`, `PRIMARY KEY(subjectType, subjectKey, emojiId)`（附索引 `(subjectType, emojiId, deletedAt)` 与 `(subjectType, subjectKey, deletedAt)`）。
  3. `ptilo_keep_flags`：`accountId INTEGER NOT NULL DEFAULT 0`, `sourceId TEXT NOT NULL`, `nativeId TEXT NOT NULL`, `explicitKeep INTEGER NOT NULL DEFAULT 0`, `updatedAt INTEGER NOT NULL`, `deletedAt INTEGER`, `PRIMARY KEY(accountId, sourceId, nativeId)`。与 `ptilo_keeps` / `ptilo_account_keeps` 协同工作：
     - 添加任意 `artwork` Emoji 时，确保作品存在于留存表；若 `ptilo_keep_flags` 尚无记录则插入 `explicitKeep = 0`（表示由 Emoji 带入留存）。
     - 点击 Keep 按钮开启留存时设 `explicitKeep = 1` 并写入留存表；关闭 Keep 时清除 `explicitKeep`（或当仍保留有 `artwork` Emoji 时按用户点击明确撤出留存：先确认或清 `explicitKeep = 0`，并在无 Emoji 时删除留存行；具体以留存按钮语义为准——点击 Keep 切换 `explicitKeep`：若原本已有 Emoji 且关闭 Keep，保留仅通过 Emoji 维系的留存或显式退出由「取消留存」语义统一为：点击 Keep 仅切换纯留存标记，在无 Emoji 时退出留存，有 Emoji 时取消纯留存标记并维持留存直至最后一枚 Emoji 被移除；留存仓内「移除出留存仓」则同时清除 `explicitKeep` 与该作品全部 Emoji 并提供 5 秒撤销）。
     - 存量无 `ptilo_keep_flags` 记录的 `ptilo_keeps` / `ptilo_account_keeps` 行在读取时视为 `explicitKeep = 1`（「仅留存 / 未贴 Emoji」），不写入任何假 Emoji。
     - 移除作品最后一个有效 Emoji 时：若 `explicitKeep == 1` 则保留在留存仓中；若 `explicitKeep == 0` 则删除留存行并返回可撤销快照（供前端 5 秒撤销同时恢复 Emoji 与留存行）。
  4. `ptilo_reaction_recent`：`subjectType TEXT NOT NULL`, `emojiId TEXT NOT NULL`, `lastUsedAt INTEGER NOT NULL`, `PRIMARY KEY(subjectType, emojiId)`（按 `subjectType` 各自保留最近 12 条，仅服务于完整选择器顶部，绝不重排轮盘槽位）。
  5. `ptilo_saved_views`：`viewId TEXT PRIMARY KEY`, `name TEXT NOT NULL`, `filterJson TEXT NOT NULL`, `sortOrder INTEGER NOT NULL DEFAULT 0`, `createdAt INTEGER NOT NULL`, `updatedAt INTEGER NOT NULL`, `deletedAt INTEGER`。
- **与远端收藏解耦**：设置键 `reactions.autoBookmarkOnReact`（布尔，默认 `false`）存于 `PtiloSettingsStore`；仅当为 `true` 且作品未收藏时，添加 Emoji 后由 Flutter 调度层附带触发收藏动作（移除 Emoji 永不取消收藏）。
- **Rust-only 路由与桥梁**：在 `ptilo-engine/src/reactions/` 与 `local_store.rs` 注册 `reactions.*`、`saved_views.*` RPC；在 `bridges/ptilo_bridge/lib/src/ptilo_backend_router.dart` 将 `reactions` 与 `saved_views` 加入 `rustCapabilityPrefixes` 与 `rustOnlyCapabilityPrefixes`；同步补全 `ptilo_core_client_reactions_ext.dart` 与状态化 `LoopbackPtiloTransport` 仿真。
- **备选方案与否决**：曾评估「把 Keep 拆分为内置 📦 Emoji」，因会强制给所有存量 Keep 卡片渲染多余胶囊而否决；亦评估「保持独立 Reaction 与 Keep」，因产品决策明确要求统一合并为一个本地留存心智而否决。

### Decision 2：双作用域隔离与跨站画师身份键归一

- **支撑 ID**：`feature.ptilo.emoji_reaction_dual_scope`、`feature.ptilo.artist_workspace_reactions`、`data.ptilo.artist_backend`
- **画师键解析策略**：
  - 作品键统一为 `<sourceId>:<nativeId>`（如 `pixiv:123456`、`danbooru:999`、`kemono:fanbox:7788`）。
  - 画师键通过 `artist_identity`（`vendor/ptilo/rust/crates/ptilo-engine/src/artist_identity/`）解析：若输入 `SourceHandle` 已归属于某条 `ArtistIdentity`，则返回规范键 `identity:<identity_id>`；否则返回 `SourceHandle::key()`（如 `pixiv:42`、`kemono:fanbox:88`）。
  - **关联迁移钩子**：当用户在画师工作区关联跨站身份（或解除关联）时，事务性合并原各平台 `SourceHandle::key()` 下的 `ptilo_reactions(subjectType = 'artist')` 行至 `identity:<identity_id>`（同 `emojiId` 取最新有效时间戳，旧平台键行写入 `deletedAt` 墓碑以同步清理其他设备）。
- **查询隔离与画师一键应用**：
  - `reactions.get` / `reactions.batch_get` 必传 `subjectType`，作品与画师查询互不渗透。
  - `reactions.apply_artist_to_works` 仅在用户主动确认「应用到该画师全部作品」后执行，将选定 `emojiId` 列表写入传入作品键集合并自动同步留存标志，同时返回操作批次撤销凭证（原已有/新增差集）供 5 秒撤销。

### Decision 3：公共肌肉记忆 Emoji 轮盘、可选第二环与完整选择器（ADR-0016）

- **支撑 ID**：`feature.ptilo.emoji_reaction_radial_wheel`
- **视觉与动效约束（`venire.DESIGN`）**：
  - 公共径向轮盘组件落在 `flutter/packages/venire_design_system`（如 `VenireRadialReactionWheel`），直接复用 `VenireControlDialCanvas` / `pie_menu` 坐标系与 `computeVenireDialInwardAngles` 边缘向内展开扇区算法（避免业务侧手搓扇区几何）。
  - 轮盘槽位面板、胶囊与面板圆角引用 `tokens.radius.full` / `tokens.radius.large`（`RoundedSuperellipseBorder`）；展开与取消遵循 `tokens.motion.roles.overlayPopover` 与 `tokens.motion.spring.overshoot`（临界阻尼、零过冲）；完整选择器底栏/侧边面板遵循 `components.expressive_sheet` 与 `tokens.motion.roles.overlaySheet`。
  - 系统减少动态效果下严格遵循 `tokens.motion.reduced_motion`；无障碍导航模式下降级为满足 `policy.a11y.target_size` 的弹层列表，不强制路径拖拽。
  - 双主题配色统一读取当前 `Theme.of(context).colorScheme` 与 `VenireEnergyScope` 状态令牌，不硬编码裸 hex。
- **肌肉记忆槽位与混合手势协议**：
  - **配置持久化（`reactions.wheelConfig`）**：存于 `PtiloSettingsStore`（随设置域自动云同步），字段包括：
    - `innerSlots`：默认 6 个固定方位 `[❤️, 🔥, 🎨, ✨, 📌, ⏳]`，可配 4–8 个。
    - `secondRingEnabled`：默认 `false`；开启后启用 `outerSlots`（默认 6 个 `[🌸, 🖤, 😂, 😢, 🧠, 📖]`，可配 4–8 个）。
    - `innerRadius` / `outerRingOffset` / `longPressDelayMs` / `hapticsEnabled`。
  - **混合手势状态机**：
    1. **按住拖甩（Marking Menu）**：按下触发器并在拖出中心死区半径后松手 → 依据角度命中内圈（或开启第二环且半径越过外圈阈值时命中外圈）对应固定槽位，立即切换该 Emoji 状态、触发触觉反馈并收起轮盘；穿过内/外环边界时触发一次边界微触觉提示。
    2. **短按或中心松手（Sticky Multi-Select）**：短按触发器或按住未离开中心死区即松手 → 轮盘保持展开状态，用户可连续点击多个扇区即时生效而不收起，点击轮盘外遮罩完成收起。
    3. **中心 `⋯` 按钮**：在展开态点击中心 `⋯`（或拖选后点更多）→ 关闭轮盘并打开完整选择器（顶部搜索框 + 作用域独立「最近使用」最多 12 项 + 7 个 Ptilo 语义分组 + 底部低频「新建自定义 Emoji」入口）。
- **备选方案与否决**：否决在轮盘上显示「最近 3 + 默认 3」动态槽位，因为高频项变动会破坏固定方位肌肉记忆；「最近使用」仅保留在完整选择器顶部。

### Decision 4：卡片右上角胶囊、双入口触发、详情页与快速回顾接入

- **支撑 ID**：`feature.ptilo.emoji_reaction_card_and_surfaces`
- **卡片胶囊视觉落位（`PtiloOverlayArtworkCard`）**：
  - 接管 `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart` 右上角原 `widget.isKept` 徽标容器，三样式（`overlay` / `below` / `minimal`）统一落位：
    - 无 Keep 且无 Reaction：不渲染任何占位节点。
    - `explicitKeep == true` 且无有效 Emoji：保持原 `[📦]` Keep 徽标。
    - 有有效 Emoji：渲染最多 3 个按用户 `sortOrder` 排列的紧凑胶囊（使用 `tokens.radius.full`）与 `+N` 折叠徽标，不显示计数数字；窄卡（当右上角可用宽度受左上角角标挤占时）自动回退为紧凑聚合胶囊（主 Emoji + `+N`）以防止碰撞或文本溢出，卡片总体高度零变化。
  - 点击卡片已有单枚胶囊 → 立即移除该 Emoji 并弹出 5 秒撤销条；点击 `+N` 徽标 → 打开该作品的完整选择器。
- **双入口与既有手势零冲突设计**：
  - **入口 1（`BookmarkArtistAnchor` 长按/拖甩）**：在 `flutter/packages/venire_bento_detail/lib/src/bookmark_artist_cue_widget.dart` 为 `BookmarkArtistAnchor` 增加可选回调 `onReactionPressStart` / `onReactionDragUpdate` / `onReactionPressEnd`（或直接委托 `OverlayPortal` 驱动的轮盘触发器）及外部抑制信号。短按 `[♥]` 100% 保持原收藏与 3.2 秒画师快跳提示；按住超过延迟或直接向轮盘方向拖动时，立即取消本次收藏触发并抑制 `BookmarkArtistCueStore` 画师快跳胶囊展示，改为激活 Emoji 轮盘。
  - **入口 2（桌面 hover / 聚焦轻量 `[＋]`）**：仅在卡片处于鼠标悬停或键盘聚焦且 `enableReactionQuickTrigger` 启用时，在右上角或操作区边缘显现极轻 `[＋]` 幽灵按钮；静止态完全不可见。点击打开常驻多选轮盘，按住拖甩直接盲选。
  - **兜底入口（`PtiloSceneContextMenuRegion`）**：在右键、卡片本体长按与 `Shift+F10` 上下文菜单内新增「Emoji 评价」菜单项，点击后于锚点打开轮盘或完整选择器；卡片本体长按仍归属场景菜单，不争夺手势竞技场。
- **详情页与快速回顾接入**：
  - 作品详情页（`PtiloDetailIdentityActionCard` / `ptilo_detail_bento_cards.dart`）在标题与操作区之间展示可自动换行、不折叠全部胶囊的常驻 Reaction 行 + Keep 状态联动提示；Keep 按钮支持短按切换纯留存、长按/拖甩呼出轮盘。
  - 在 `QuickReviewDialAction`（`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart`）增加 `openEmojiReaction`，在 `PtiloQuickReviewPage`（及卡片栈 / 信息流视图）触发后对当前聚焦作品展开 Emoji 轮盘。

### Decision 5：统一筛选扩展、Emoji 留存仓、动态保存视图与批量整理

- **支撑 ID**：`feature.ptilo.emoji_reaction_filter_and_views`
- **筛选模型扩展（`PtiloUnifiedFilter` + `collection_filter.rs`）**：
  - 为 `PtiloUnifiedFilter` 新增可序列化字段：
    - `artworkEmojiIds: Set<String>`、`artworkReactionMatch: String`（`any` | `all` | `exclude`）
    - `artistEmojiIds: Set<String>`、`artistReactionMatch: String`（`any` | `all` | `exclude`）
    - `keepFilterMode: String`（`all` | `plain_keep_only` | `with_emoji_only`）
  - 筛选面板（`ptilo_unified_collection_filter_sheet.dart`）新增「评价与留存」分区；`summaryChips` 与 `PtiloCollectionActiveFilterChips` 自动输出可单独点击移除的作品/画师评价胶囊（如 `作品 ❤️🔥`、`画师 🎨`、`仅留存`）。
  - 跨作用域求值（`collection_filter.rs`）：传入作品列表时批量查询 `artwork` Reaction Map 与（按 `artist_identity` 归并键解析后的）`artist` Reaction Map，支持 `画师有 🎨 AND 作品有 🔥` 等组合过滤。
- **动态保存视图与 Emoji 留存仓（`PtiloKeepView`）**：
  - `PtiloKeepView` 顶栏下方增加横向快捷 Emoji 筛选条（「全部留存」/「仅留存 · 未贴 Emoji」/ 各常用与自定义 Emoji 胶囊）与「我的视图」切换菜单，点击「保存为视图」将当前 `PtiloUnifiedFilter` 序列化存入 `ptilo_saved_views`（默认自动生成命名如「❤️ + 🔥 的作品」）。
  - 侧栏/留存仓视图切换加载 `SavedReactionView` 后即时重算，新留存/评价作品自动纳入；删除或重命名视图只写 `ptilo_saved_views`，不碰 `ptilo_reactions` 与 `ptilo_keeps`。
- **批量整理**：
  - 为画师多选操作条（`PtiloArtistSelectionBar`）及库/留存仓多选模式补充「批量评价」与「移除评价」入口：批量添加以并集追加、不覆盖作品既有其他评价；批量移除仅列出选中项已拥有的 Emoji 并集，确认或点选移除后支持 5 秒撤销（涉及仅由 Emoji 带入 Keep 的作品同步受撤销保护）。

### Decision 6：WebDAV LWW 云同步与事务性 ZIP 备份

- **支撑 ID**：`feature.ptilo.emoji_reaction_cloud_sync`
- **同步域边界（`sync_backup_domains`）**：
  - 新增 `emojiReactions` 快照域，由 `SyncIncludeFlags::emoji_reactions`（设置键 `syncIncludeEmojiReactions`，默认 `true`）开关控制，并在 `PtiloSyncSettingsPane` 增加对应开关。
  - 快照与 `.delta` 分片携带 4 个子集合的完整行与 `deletedAt` 墓碑：`emojis`（仅自定义项及内置项 `sortOrder` 覆盖）、`reactions`、`keepFlags`、`savedViews`；以主键 + `max(updatedAt, deletedAt)` 执行三路 LWW 合并（同时间戳下尊重墓碑优先或本地配置冲突策略，防止已删记录跨设备复活）。
  - `ptilo_reaction_recent` 属于高频设备局部状态（或仅作轻量非冲突合并），不阻断主状态合并；本地待上传变更写入 `sync_pending.rs` 按主键去重计数。
  - 事务性 ZIP 备份写入 `emoji_reactions.json`，恢复时事务性校验并重放 Keep 表一致性，全程保持 `ptilo_rust.db` `PRAGMA user_version = 14`。

---

## Risks / Trade-offs

- **[Gesture Conflict] `BookmarkArtistAnchor` 长按/拖甩轮盘 vs 瀑布流滚动 vs `PtiloSceneContextMenuRegion` 长按菜单**
  - → **Mitigation**：仅在 `[♥]` 按钮自身热区挂载与 `VenireControlDialSwipe` 同源的手势仲裁器；按下超过方向位移或达到长按阈值立即锁定手势并抑制画师快跳提示与冒泡；卡片空白图片区的长按仍由外层 `PtiloSceneContextMenuRegion` 处理，二者空间物理分离，在 Widget 测试中验证 tap/flick/scroll/longPress 四向不抢占。
- **[Muscle Memory Drift & Phone Ergonomics] 可选第二环在手机端手指拖拽距离过长或越环误触**
  - → **Mitigation**：第二环默认关闭（`secondRingEnabled = false`），默认保持低错误率的单环 6 扇区；开启后在跨越内外环半径阈值时提供独立触觉反馈与视觉高亮切换，且支持在设置里调节半径与扇区数（4–8）。
- **[Narrow Card Top-Right Collision] 瀑布流窄卡右上角同时有多个胶囊与左上角 `[3P][AI]` 碰撞**
  - → **Mitigation**：`ptilo_feed_cards.dart` 根据容器可用宽度计算右上角预算——宽度充足时最多展示 3 枚紧凑胶囊 + `+N`；极窄卡自动折叠为单一摘要胶囊（主 Emoji + `+N`），保证与左上角角标间保留安全间距且零 RenderFlex 溢出。
- **[File Size Limit] `ptilo_feed_cards.dart`、`ptilo_sync_settings_pane.dart`、`ptilo_quick_review_page.dart`、`local_extended.rs` 等文件均已接近或超过 900–1000 行**
  - → **Mitigation**：严格按单文件 `<= 1000` 行红线拆分为独立模块（`vendor/ptilo/rust/crates/ptilo-engine/src/reactions/*.rs`、`bridges/ptilo_bridge/lib/src/ptilo_core_client_reactions_ext.dart`、`vendor/ptilo/flutter/lib/features/reactions/*.dart`、`flutter/packages/venire_design_system/lib/src/ui/venire_reaction_wheel.dart`），主页面只做薄挂载。

---

## Migration Plan

1. **数据库原地无痛升级**：通过 `CREATE TABLE IF NOT EXISTS` 在首次打开 `ptilo_rust.db` 时创建 5 张新表，幂等写入 12 个内置 Emoji 种子，保持 `PRAGMA user_version = 14` 不变；对存量 `ptilo_keeps` / `ptilo_account_keeps` 不做破坏性改写，缺省 `ptilo_keep_flags` 一律视为 `explicitKeep = 1`。
2. **跨站身份关联迁移**：在 `artist_identity` 建立关联时增量归并历史平台键画师 Reaction 并写墓碑，可由单元测试验证幂等性。
3. **回滚策略**：新增表与 `emojiReactions` 云同步域完全独立于旧 Keep / 搜索 / 收藏核心流程；若需关闭前端入口可通过功能入口撤回，既有 `ptilo_keeps` / `ptilo_account_keeps` 数据完好保留、不丢失纯留存记录。
