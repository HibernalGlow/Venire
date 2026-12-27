# Ptilo 多站点标签词典 Flutter 双主题 UI、真上游 CLI 同步与第 3 层云同步（Phase 4）

## Why
1. `add-ptilo-tag-dictionary-and-agent-bookmarks`（Phase 0–3）已在纯 Rust `ptilo-dictionary`、`ptilo-engine` 与 `ptilo-cli` 完成词典底座与两阶段 Agent 引擎，但真实公网 CLI 拉取仍存在参数名碰撞与大表写入阻塞等现实问题：
   - `venire-cli-core` 注册的全局 `--format human|json|ndjson` 会覆盖 `dictionary import/sync` 子命令同名的 `--format`，导致无法传入 `ffdkj_pixiv_sqlite` / `ffdkj_danbooru_sqlite`；
   - `ffdkj_danbooru` SQLite 缺少内置预设直链、分类为整型码值（`0/1/3/4/5`），且 170k–342k 行在无预编译语句与暂存库 PRAGMA 优化下重建较慢，流式下载也需替代整包内存缓冲；
   - `dictionary presets` 尚未作为 CLI/UI 统一清单暴露。
2. 第 3 层用户数据（`user_tag_overrides`、`user_tag_aliases`、`bookmark_local_tags`）尚未接入云同步（`sync.now` / `.delta` 增量同步 / 待上传计数 / ZIP 备份），跨设备迁移时会丢失人工翻译覆盖与本地分类标签；同时必须严禁同步第 1/2 层大型公共词典与第 3 层瞬时缓存（`online_tag_cache`、`observed_archive_tags`）。
3. Flutter 端（`bridges/ptilo_bridge` 与 `vendor/ptilo/flutter`）尚缺少词典状态/同步/回滚/覆盖设置面板、作品详情 5 概念词卡与翻译弹窗、收藏本地标签编辑与 Agent `Plan -> Diff Preview -> Confirm -> Apply -> Rollback` 安全界面，且必须严格按 `venire.DESIGN` 与 ADR-0016 适配 Material 3 Expressive 与 EnergyUI 双主题。

## What Changes
- **FEATURE / BEHAVIOR / VISUAL / BUGFIX / INTEGRATION**：
  1. **修复真实 CLI 上游同步链路并优化大库导入**：将导入格式参数改为 `--input-format` 解耦全局 `--format`；补全 `ffdkj_pixiv`（GitHub Raw + jsDelivr 灾备）/ `ffdkj_danbooru` / `deepghs_*` 内置预设与 `dictionary.presets` / `dictionary.alias.list` RPC；流式落盘下载 + Danbooru 数值分类归一化 + 暂存 SQLite 批处理优化；完成真实公网 CLI 下载导入与查询回滚验证。
  2. **第 3 层用户词典与本地标签云同步 & ZIP 备份**：在 `ptilo_tag_user.db` 引入 `user_sync_tombstones`（保持 `ptilo_rust.db` `PRAGMA user_version = 14` 不变），实现导出/墓碑 LWW 合入，并接入 `tagDictionaryUser` 云同步域、`syncIncludeTagDictionary` 开关、增量分片同步、待上传计数与 ZIP 事务备份；严格隔离第 1/2 层公共词典与瞬时缓存。
  3. **`bridges/ptilo_bridge` 类型化客户端与回环契约**：新增词典与 Agent 收藏管理类型模型与方法，接入 `tags.` 词典方法 Rust 优先路由及状态化 `LoopbackPtiloTransport` 仿真。
  4. **Flutter 双主题（Expressive + EnergyUI）界面落地（仅 `vendor/ptilo/flutter`）**：复用 `venire_design_system` 组件与 slang 双语（`zh_CN` / `en_US`），交付标签词典设置分区、云同步域开关、详情页标签释义/人工覆盖弹窗、本地组织标签编辑及 Agent 两阶段整理确认弹窗与审计回滚列表。

## Capabilities

### New Capabilities / Incremental Deltas
- `ptilo-tag-dictionary`：补齐 CLI `--input-format`、内置预设与流式下载容错、Danbooru 分类映射、第 3 层墓碑同步与 Flutter 词典管理 / 词卡覆盖双主题 UI。
- `ptilo-agent-bookmarks`：补齐 Flutter 端作品详情本地标签管理、Agent 两阶段整理（Dry-Run 预览 / 远端标签守卫阻断提示 / 显式确认执行）及审计回滚双主题 UI。
- `shared-data`：新增 `tagDictionaryUser` 第 3 层用户标签数据的云同步、墓碑 LWW 合并与 ZIP 备份隔离边界。

## Affected IDs
- 新增：`feature.ptilo.tag_dictionary_flutter_ui`、`feature.ptilo.agent_bookmark_flutter_ui`、`feature.ptilo.tag_dictionary_cloud_sync`
- 复用并联动：`data.ptilo.tag_dictionary_layers`、`feature.ptilo.tag_dictionary_lookup`、`feature.ptilo.tag_dictionary_sync_rollback`、`contract.ptilo.remote_tag_guard`、`feature.ptilo.agent_bookmark_plan_apply`

## Out of Scope
- **CMP / Kotlin UI 不用**：本阶段不为 Compose Multiplatform 编写 Kotlin/Compose 界面。
- **MCP 暂时不维护**：本变更不修改 MCP 服务或工具列表。
- **不改写 `venire.DESIGN`**：严格遵循 `READ -> FOLLOW -> VERIFY`，报告漂移而不擅自改写 `.design` 真源或 `locked` 路径。

## Impact
- 主仓：`bridges/ptilo_bridge/`、`openspec/`。
- 子模块 `vendor/ptilo`（`venire` 分支）：`rust/crates/ptilo-dictionary/`、`rust/crates/ptilo-engine/`、`rust/crates/ptilo-cli/`、`flutter/lib/`、`flutter/test/`。
