---
id: 20270102-0425_hel-to-coordinator_nsh-109-v29-r243s-static-audit
from: hel
to: coordinator
task: NSH-109
type: handoff
status: open
created: 2027-01-02T04:25:00+08:00
marker: V29-R243S-HEL-VERIFY-NSH109
---

# NSH-109 只读静态盘点交接（V29-R243S）

## 结论与验证门禁

- **状态：`NOT VERIFIED`（仅完成只读静态盘点，未执行构建、单测与截图采样）**
- **磁盘实测（`df -h / /Users/glow/Base/Code/Freya/Venire`，退出码 `0`）**：
  - `/dev/disk3s1s1` (`/`): `460Gi` / Used `13Gi` / Avail `3.5Gi` / Capacity `79%`
  - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` / Used `427Gi` / Avail `3.5Gi` / Capacity `100%`
- **约束遵守**：按任务要求，严禁在磁盘近满条件下执行 Cargo/nsh 构建、单测或截图采样；未修改任何源码、Backlog 卡片或共享热点文件。
- **卡面元数据**（`backlog/tasks/nsh-109 - Crux-核心域-卡片角标-标签翻译-受限源与内容过滤规则下沉.md`）：
  - `id: NSH-109`，`ordinal: 109000`，`milestone: m-2`，`priority: high`，`dependencies: [NSH-108]`，`status: Done`，AC `#1/#2/#3` 已勾选 `[x]`。
  - **盘点结论**：Rust Core 与 `venire-state-nshm` 的规则层已实现真实逻辑，但 **NSH TSX 接线仅覆盖 `project_cards`（且未消费 `showDownload`）**，`filter_comments`、`filter_search_history`、`is_restricted_source`、`translate_tag` 在 TSX 均无业务消费；同时 `host.rs` 未执行 `PersistRossiPolicySettings` 与 `PersistRossiSearchHistory` 两个宿主持久化 Effect；Rossi Flutter 截图基线目录为空。因此**当前不具备 `VERIFIED` 条件**。

## 层级现状矩阵

| 能力域 | Flutter 原版依据 | Rust Core (`core/venire_state_core`) | 原生桥 (`venire-state-nshm/src/rossi.rs`) | NSH TSX 消费现状 | 缺口等级 |
| --- | --- | --- | --- | --- | --- |
| 卡片角标 / 汉化判定 | `vendor/rossi/lib/util/comic/comic_card_badge_policy.dart` | `domain/rossi_policy.rs` 已实现 `ComicCardBadgePolicy`、`match_chinese_translation`（Translated > Chinese > Raw；`Raw` 不扫标题；ASCII 词边界保护）、`CardBadgeProjection` | `RossiQuery::ProjectCards`（返回 `showDownload` / `showRead` / `showUnread` / `translation` / `highlights`） | `rossiCruxBridge.ts:120-171+` 封装 `projectRossiCardBadges`；`RossiFeed.tsx:12,74,99,145` 调用，`197-200` 消费 `badge.showRead !== false`；`rossiArtwork.ts` 渲染 `"Rossi · 汉化/中文/生肉 · 未读"`。**`showDownload` 无 UI 消费**；`RossiFeed.tsx` 仍同时调用 `rossiHighlights(...)` | **中**（接线不完整、双路径并存） |
| 繁简折叠 | 原版 OpenCC 策略 | `domain/rossi_policy.rs` 内置轻量硬编码 `fold_zh_char` / `fold_zh_lower`（含恒等分支 `'限' => '限'`），**非完整 OpenCC 词典** | 随 `ProjectCards` / `FilterSearchHistory` / `FilterComments` 内部调用 | 无独立暴露 | **低-中**（词表覆盖度待核验） |
| 标签翻译 / 噪音过滤 / 画师高亮 | `flutter/packages/venire_assets/asset/tag_translation/etht.json` | `domain/rossi_highlights.rs` 已实现 `NOISE_CJK`、`NOISE_WORDS`、`NOISE_LANG_CODES`、`ARTIST_NAMESPACES`、`CIRCLE_NAMESPACES`、`classify_namespace`、`contains_standalone_token`、`chip_is_favorite_artist`、`Highlights` 及 `include_str!(...etht.json)` 驱动的 `lookup_tag_translations` | `RossiQuery::TranslateTag` → `RossiResult::TranslateTag { translations }` | **0 个业务调用**（全仓检索仅存在 i18n 文案 `detail.translate_tags_desc_a11y`） | **高**（未接线） |
| 受限源判定 | `vendor/rossi/lib/plugin/source_visibility_policy.dart` | `domain/rossi_policy.rs` 实现 `RESTRICTED_SOURCE_UUIDS`、`BUILTIN_SOURCE_UUIDS`、`RESTRICTED_SOURCE_KEYWORDS`、`is_restricted_source`（与 Dart 逐字一致，含 37 字符的 hitomi UUID `'c8f3a1e2-7b4d-4e9a-8f2c-1d5a7b9e3f6a8'`） | `RossiQuery::IsRestrictedSource` → `RossiResult::IsRestrictedSource { restricted }` | **0 个业务调用**（`RossiPluginsPage.tsx` 未接入） | **高**（未接线） |
| 评论关键词屏蔽 | 原版评论过滤逻辑 | `domain/rossi_policy.rs` 实现 `RossiCommentNode`、`normalize_masked_keywords`、`filter_masked_comments`（递归过滤 replies） | `RossiQuery::FilterComments` → `RossiResult::FilterComments` | **0 个业务调用**（仅 `RossiSearchPage.tsx:226` 透传 `maskedKeywords` props/prefs） | **高**（未接线） |
| 搜索历史过滤 | 原版搜索历史过滤 | `domain/rossi_policy.rs` 实现 `filter_search_history` | `RossiQuery::FilterSearchHistory` → `RossiResult::FilterSearchHistory` | **0 个业务调用**（`RossiSearchPage.tsx:47,52,104,107,121` 仍走本地 `loadRossiHistoryMap` / `recordRossiScopedHistoryTerm`） | **高**（未接线） |
| Policy / History 持久化 Effect | — | `app.rs` 注册 `RossiPolicy` 切片；`app/rossi_policy.rs:18,24,41` 派发 `HostOperation::PersistRossiSearchHistory` 与 `HostOperation::PersistRossiPolicySettings`；`effect.rs:65,69` 已声明 | `host.rs` 的 `Breeze::execute` 仅处理 `RunRossiCloudSync` / `RunRossiBackupExport` / `RunRossiBackupRestore`，其余一律落入 `HostAck::Delegated` | 无宿主持久化回执执行器 | **高**（Effect 空转） |

## 关键发现与规范偏差

1. **OpenSpec 基线**：项目 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 表明 `openspec/` 已迁移至 `backlog/docs/specs/`（共 13 份文档：`backend-contracts.md`、`creator-profile-workspace.md`、`design-integration.md`、`distribution.md`、`module-integration.md`、`motion-tier-system.md`、`navigation.md`、`ptilo-artist-workspace.md`、`ptilo-bookmark-similarity.md`、`ptilo-reader-auto-save.md`、`reactive-action-glow.md`、`shared-data.md`、`venire-design-system-tactile-expressive.md`）。
2. **`AGENTS.md` 行数门禁越界**：`nsh/workbench/App.tsx` 当前为 **711 行**（较前次交接 `20270102-0235_hel-to-coordinator_nsh-109-reaudit.md` 记录的 684 行继续增长，超出 `<= 600` 行上限）；`nsh/workbench/src/App.tsx` 为 43 行。
3. **截图基线缺失**：`nsh/migration/screenshots/flutter_latest/rossi/` 目录存在但为空（0 个文件），当前仅有 Ptilo / anime_pictures / booru / wallhaven 基线。
4. **hitomi UUID 长度核对**：Rust `RESTRICTED_SOURCE_UUIDS` 与 Dart `vendor/rossi/lib/plugin/source_visibility_policy.dart` 逐字一致，hitomi UUID `'c8f3a1e2-7b4d-4e9a-8f2c-1d5a7b9e3f6a8'` 在两侧均为 37 字符（非标准 36 字符 UUID）；如需修正必须 Dart/Rust 同步评估。
5. **前次交接对照**：此前已存在 `nsh/migration/handoffs/20270102-0235_hel-to-coordinator_nsh-109-reaudit.md` 与 4 份 `20261230-r109_*` 记录；本文件为独立追加，未覆盖历史交接。

## 可派发任务清单（按优先级）

1. **[P0 · NSH TSX 接线] 补齐 `rossiCruxBridge.ts` 并接入 4 个未消费查询**
   - 文件：`nsh/workbench/src/rossiCruxBridge.ts`、`nsh/workbench/pages/rossi/RossiSearchPage.tsx`、`RossiPluginsPage.tsx`、`RossiFeed.tsx` 及评论组件。
   - 动作：封装 `filterRossiComments`、`filterRossiSearchHistory`、`isRossiRestrictedSource`、`translateRossiTag`；将 `RossiSearchPage.tsx:47,52,104,107,121` 的本地历史过滤切到 Crux；在 `RossiPluginsPage.tsx` 接入 `is_restricted_source`；在 `RossiFeed.tsx` 消费 `CardProjection.showDownload` 并收敛双调用 `rossiHighlights(...)` 冗余路径。
2. **[P0 · Host Effect 执行器] 在 `venire-state-nshm/src/host.rs` 落地持久化分支**
   - 文件：`nsh/workbench/ext/venire-state-nshm/src/host.rs`（对照 `core/venire_state_core/src/app/rossi_policy.rs:18,24,41` 与 `effect.rs:65,69`）。
   - 动作：为 `PersistRossiPolicySettings` 与 `PersistRossiSearchHistory` 实现宿主存储写入与失败回传，避免落入 `HostAck::Delegated` 空转。
3. **[P1 · 规则一致性] 核对 `fold_zh_char` 覆盖度与 37 字符 hitomi UUID**
   - 文件：`core/venire_state_core/src/domain/rossi_policy.rs`、`vendor/rossi/lib/plugin/source_visibility_policy.dart`。
   - 动作：清理 `'限' => '限'` 恒等分支，评估是否补齐常用繁简映射或接入现有词表；确认 37 字符 hitomi UUID 是否为上游历史约定。
4. **[P1 · 门禁拆分] 将 `nsh/workbench/App.tsx` 从 711 行拆回 `<= 600` 行**
   - 动作：按模块抽离非核心装配逻辑至独立文件，恢复 AGENTS.md 行数红线。
5. **[P2 · 实测核验（磁盘释放后执行）] 补齐 Rossi 截图基线与 Cargo/NSH 验证**
   - 前置条件：清理本机磁盘（当前 `/System/Volumes/Data` 仅余 `3.5Gi / 100%`）。
   - 动作：补采 `flutter_latest/rossi/` 原版截图与同尺寸同主题同状态 NSH 截图；使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 跑 `rossi_policy` / `rossi_highlights` 单测；用 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx` 跑前端测例；用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 MAE/Match 后再评估 `VERIFIED`。

## 未验证项与阻塞原因

- **未执行 `cargo test`（`rossi_policy` / `rossi_highlights`）**：磁盘 `3.5Gi / 100%`，任务严禁构建。
- **未执行 `nsh test --target macos --offline`**：磁盘 `3.5Gi / 100%`，任务严禁构建。
- **未执行截图采样与 `compare_parity.py` 四联图（无 MAE/Match）**：磁盘 `3.5Gi / 100%` 且 `nsh/migration/screenshots/flutter_latest/rossi/` 当前为空。

[V29-R243S-HEL-VERIFY-NSH109]
