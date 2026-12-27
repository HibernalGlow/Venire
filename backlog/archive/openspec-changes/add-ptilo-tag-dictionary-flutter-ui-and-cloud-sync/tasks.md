## 1. OpenSpec 与稳定 ID 登记
- [x] 创建变更 `add-ptilo-tag-dictionary-flutter-ui-and-cloud-sync` 并完成 `proposal.md` / `design.md` / delta specs。
- [x] 更新 `openspec/ids.yaml` 注册 Phase 4 新增稳定 ID 并通过严格校验。

## 2. 修复真实 CLI 上游同步缺陷与大库导入性能
- [x] 解耦 `ptilo-cli` `--input-format` 与全局 `--format`，新增 `ptilo dictionary presets` 命令。
- [x] 在 `dictionary_rpc.rs` 补全 `ffdkj_pixiv` / `ffdkj_danbooru` / `deepghs_*` 预设、`dictionary.presets`、`dictionary.alias.list` 与流式下载 + 备用直链/镜像回退。
- [x] 在 `ptilo-dictionary` 修复 Danbooru 整型分类映射并优化暂存库导入（预编译语句 + PRAGMA）。
- [x] 实跑真实公网 CLI `dictionary sync` 导入 Pixiv/Danbooru 词典并验证查询与回滚。
  - Pixiv `ffdkj_pixiv`：169,441 行 / 12,598 别名 / 169,441 译文；`tags lookup 初音ミク` → 初音未来（VOCALOID）。
  - Danbooru `ffdkj_danbooru`：342,361 行；`category` 已规范化为 `character`。
  - 二次 sync 生成新 revision（`rollbackAvailable=true`），`dictionary rollback` 回到上一版且查询仍正常。

## 3. 第 3 层云同步与 ZIP 备份集成
- [x] 在 `ptilo-dictionary` 增加 `user_sync_tombstones` 与 `export_user_sync_state` / `apply_user_sync_state` 及单测。
- [x] 将 `tagDictionaryUser` 接入 `ptilo-engine` 云同步、增量 `.delta`、待上传计数、`syncIncludeTagDictionary` 与 ZIP 备份。
- [x] 增加多设备墓碑 LWW 同步与 ZIP 恢复 Rust 单测，校验 `ptilo_rust.db` 保持 `user_version = 14`。

## 4. `bridges/ptilo_bridge` 类型化客户端与回环传输
- [x] 新增 `ptilo_core_client_dictionary_ext.dart` 并导出全部词典 / 收藏整理 / Agent 接口模型与方法。
- [x] 检查并补全 `tags.` 词典方法在 `PtiloBackendRouter` 的 Rust 路由规则，并实现状态化 `ptilo_loopback_dictionary.dart`。
- [x] 编写并运行 `bridges/ptilo_bridge/test/ptilo_dictionary_client_test.dart`。

## 5. Flutter i18n 与双主题 UI 接入（Expressive + EnergyUI）
- [x] 在 `vendor/ptilo/flutter/lib/i18n/{zh_CN,en_US}.i18n.json` 增补完整词条并运行 `dart run slang`。
- [x] 实现并接入标签词典设置分区、预设同步/回滚弹窗、人工覆盖/别名编辑器及 Pawchive 观察标签浏览。
- [x] 在 `PtiloSyncSettingsPane` 接入 `sync_include_tag_dictionary_switch` 同步域开关。
- [x] 实现详情页离线词典翻译合入、`PtiloTagMeaningSheet` 5 概念词卡与 `PtiloBookmarkOrganizeSheet`（本地标签 + Agent Dry-Run / 守卫阻断提示 / Confirm Apply / Rollback）。
- [x] 在“详情翻译设置”弹窗增加标签词典入口与已导入站点/词条统计，并可直接打开完整词典管理面板。

## 6. 全量验证与完成门禁
- [x] 编写并运行双主题 Widget 测试（覆盖 Material 3 Expressive 与 EnergyUI 亮/暗配色）及既有回归测试。
- [x] 完成行数审计（<= 1000 行）、零硬编码中文检查、OpenSpec strict 校验与 `venire.DESIGN` VERIFY 报告。

## 7. 标签分类（作品 / 角色 / 载体）展示
- [x] `ptilo-dictionary` 新增 `normalize_category_tokens`，`ResolvedTagCard` 暴露 `categories` 稳定 token 并保留原始 `category`。
- [x] `ptilo_bridge` 模型解析 `categories`（旧回环载荷回退按分隔符拆分），回环传输同步该契约。
- [x] 详情标签 chip 显示分类图标、词卡显示全部分类本地化标签，i18n 补齐 `zh_CN`/`en_US`。
- [x] Widget 测试覆盖多标签去重/优先级排序、分类 chip 与 chip 徽标渲染。

## 8. 标签译名来源徽标
- [x] Rust `TranslationPlan` 返回每个字段实际使用的 provider 索引，`translation.translate` 同步返回 `providers`。
- [x] `ptilo_bridge` 解析 provider 索引；详情翻译状态按文本记录实际引擎并在缓存恢复时保留。
- [x] 详情标签 chip 显示来源徽标：离线词典（含来源细分）、站点官方译名、网页/云端/本地模型引擎，悬停与无障碍语义说明来源。
- [x] Widget 测试覆盖词典/官方/本地模型徽标区分，以及详情翻译引擎徽标。
