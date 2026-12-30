# R180-HEL-SPLIT-SITE-ARCH 回执

- 状态：已完成文件拆分（零编译/测试/构建/提交，交由宿主机 AGY 兜底）
- 新增：`nsh/workbench/src/siteArchetypeMeta.ts`
- 瘦身：`nsh/workbench/src/siteArchetype.ts`（拆分后约 374 行，目标 `<380` 行）

## 拆分内容
- 移至 `siteArchetypeMeta.ts`：
  - 类型：`PtiloSiteArchetype`、`PtiloSiteArchetypeMeta`、`ActiveSiteWorkspaceInput`、`PtiloActiveSiteContext`
  - 元数据常量表：`PTILO_SITE_ARCHETYPES`、`PTILO_SITE_ARCHETYPE_LIST`、`globalSpineTabNames`、`DEFAULT_TAB_LABELS`、`RUST_ENGINE_BY_SOURCE`（77 项 1:1 映射）、`CREATOR_ARCHIVE_INSTANCE_IDS`（11 项 1:1 集合）
- `siteArchetype.ts` 保留全部运行时函数与解析逻辑，并完整导入再导出既有公共类型/常量：
  - `globalSpineTabNames`、`PTILO_SITE_ARCHETYPE_LIST`、`PTILO_SITE_ARCHETYPES`
  - `type ActiveSiteWorkspaceInput`、`type PtiloActiveSiteContext`、`type PtiloSiteArchetype`、`type PtiloSiteArchetypeMeta`
  - 既有导出函数 100% 保留未改签名：`isPtiloSiteArchetype`、`getSiteArchetypeMeta`、`isStandaloneArchetype`、`isGlobalSpineTabName`、`allowsTabName`、`tabLabel`、`isSiteBrowseTab`、`ptiloResolveRustEngineForSource`、`ptiloCanonicalSiteKey`、`resolvePtiloSiteArchetypeForInstance`、`resolvePtiloSiteArchetypeFromInstances`、`resolveActiveSiteContext`

## 关键约束核对
- `allowsTabName` 对 `pixiv` 保持原样显式合法路由集（`RECOMMEND`/`DISCOVER`/`RANKING`/`FOLLOWING`/`SEARCH`/`KEEP`/`WATCHLATER`/`WULFPERL` + 全局 spine tabs），未放宽 `unknown_route` 拦截。
- `ptiloResolveRustEngineForSource` 使用 `Object.prototype.hasOwnProperty.call` 防原型链键误命中。
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。
