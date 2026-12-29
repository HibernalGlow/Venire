---
id: 20261229-r80_hel-nsh60-catalog-spec
from: group-spec-r80-hel
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-29
---

# V29-R80-HEL / NSH-60 `catalog.gen.ts` 高频调用方与 `nshm` 薄适配器迁移批次规范

- **任务编号**：`V29-R80-HEL-NSH60-CATALOG-SPEC`
- **承接上游**：`nsh/migration/handoffs/20261229-r77_hel-nsh60-gen-audit.md`
- **额度与执行策略**：当前 5h Neon 额度 0%（00:57 重置），本任务以可用 Helium（`--neon-limited`）完成只读盘点与规范产出。
- **边界与约束**：严守 `AGENTS.md` —— **未修改任何源码**、未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`；**未执行 `git commit`**；未写 `done_queue.jsonl`。
- **目标基线**：`nsh/workbench/src/ptilo/catalog.gen.ts`（**589 行 / 45,439 字节 / 576 个 RPC 方法 / 72 个域前缀**，另注上游基础 RPC `system.ping` 不在 `catalog.gen.ts` 中）。
- **现有薄适配器基准**：`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（已落地 4 个 `#[module]`：`PtiloSearchFacade`、`PtiloArtworkFacade`、`PtiloDownloadFacade`、`PtiloSystemFacade`，共 **13 个方法**；统一复用 `normalize_rpc_envelope`、`invalid_argument_json` 与整数/非空字符串校验）。
- **验收状态**：本轮为只读架构盘点与迁移批次规范（未改源码、未运行构建/UI 回归），**不标为 `VERIFIED`**。

---

## 1. 前 10 个核心高频调用方（生产文件与测试/契约文件全仓实测）

> 统计口径：扫描 `nsh/` 下 **914 个**非 `.d.ts` `.ts`/`.tsx` 文件（排除 `node_modules`/`dist`/`build`/`.nsh`/`target`/`archive`/`screenshots`），按匹配 `catalog.gen.ts`（576 方法 + `system.ping`）的字面量 RPC 引用数排序，同时标出实际分发入口。

### 1.1 前 10 个高频调用方总表（PROD 生产/迁移代码优先）

| 排名 | 调用方文件路径 | RPC 字面量引用 | 去重方法数 | 静态 `dispatch*` 调用 | 分发通道 | 涉及核心域 |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `nsh/packages/site-shell/src/ptilo_bridge_client.ts` | **38** | **29** | 0（走 `transport.invoke`） | `PtiloHostTransport.invoke` + `PtiloRpcMethod` 联合类型 | `search`(11), `booru`(6), `feed`(5), `source`(4), `ranking`(3) |
| 2 | `nsh/workbench/src/ptiloBackend.ts` | **31** | **29** | **9**（另含动态 1、定义本体 2） | `dispatchRpc` / `PtiloBackend.dispatchJson` / 已接 8 个 Facade 方法 | `search`(3), `media`(3), `workspace`(5), `settings`(3), `recommendation_history`(3), `illustration`(2), `bookmark`(3), `user`(2), `feed`(2), `booru`(2), `ranking`(1), `keep`(1), `auth`(1) |
| 3 | `nsh/workbench/search/searchBackend.ts` | **15** | **11** | **8**（另含动态 1：`L360`） | `dispatchRpc` | `search`(9), `booru`(3), `local_ranking`(2) |
| 4 | `nsh/workbench/search/searchBackendHelpers.ts` | **8** | **8** | **7**（已接 `parseSmartRoute`） | `dispatchRpc` + `PtiloSearchFacade` | `search`(8) |
| 5 | `nsh/migration/ptilo_ast/rpc/contracts.ts` | **7** | **5** | 0（纯类型断言 `import type { dispatch }`） | `catalog.gen.ts`（仅编译期） | `search`(3), `x`(2), `dictionary`(1), `illustration`(2), `recommendation_history`(1) |
| 6 | `nsh/migration/ptilo_ast/lanes/A/LaneAApp.tsx` | **5** | **4** | **2**（另含透传 `L176`） | `PtiloBackend.dispatchJson` | `settings`(4), `system`(1) |
| 7 | `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.ts` | **5** | **5** | 0（模型/配置定义） | 纯模型常量 | `local_ranking`(5) |
| 8 | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter.ts` | **4** | **3** | **4** | `dispatch` 回调注入 | `settings`(4) |
| 9 | `nsh/migration/ptilo_ast/rpc/App.tsx` | **4** | **3** | **1**（另含烟雾 `L36`） | `PtiloBackend.dispatchJson` + `PtiloSearchFacade` / `PtiloSystemFacade` | `system`(3), `search`(1) |
| 10 | `nsh/workbench/src/appBubblesController.ts` | **3** | **3** | 0（经注入 `rpc` 调 `dispatchRpc`） | `dispatchRpc`（`bubbles.load/save/clear`） | `bubbles`(3) |

> **补充活跃页面/测试引用（Top 10 之外但须同步跟进）**：
> - `nsh/workbench/pages/PtiloFollowingPage.tsx:139`：`dispatchRpc("feed.following", { restrict, limit: 24 })`（绕过 `ptiloBackend.ts` 包装直接调）。
> - `nsh/workbench/src/ptilo/search.gen.ts:2,8`：`catalog.gen.ts` 仅剩的 **1 处运行时 `import`**，零业务调用方，Batch 0 同步下线。
> - 高频测试/契约文件：`SharedConfigSync.test.tsx`（14 refs / 9 uniq）、`PtiloNshmFacade.test.tsx`（13 refs / 7 uniq）、`booruCrossSourceContract.test.ts`（7 refs / 4 uniq，读 `catalog.gen.ts` 文本做参数漂移校验）、`appBubblesController.test.ts`（5 refs / 3 uniq）、`LaneA.test.tsx`（2 refs / 2 uniq）。

### 1.2 相对 `r77_hel-nsh60-gen-audit.md` 的补充发现

1. `r77` 聚焦静态 `dispatchRpc("...")` / `import`，未将 **`nsh/packages/site-shell/src/ptilo_bridge_client.ts`**（38 refs / 29 uniq）与 **`nsh/workbench/src/appBubblesController.ts`**（3 refs）纳入调用方榜单；二者在下线 `catalog.gen.ts` / 统一 `nshm` 契约时必须同步纳入收口。
2. **`nsh/workbench/pages/PtiloFollowingPage.tsx:139`** 存在直接 `dispatchRpc("feed.following", ...)`，需随 `PtiloFeedFacade` 一并迁出。
3. **`nsh/workbench/src/ptiloBackend.ts`** 实际包含 **31 处** `catalog.gen.ts` 字面量方法引用（29 个去重方法），其中 8 个已迁至 `PtiloArtworkFacade`，其余 21 个需按模块分批收口。

---

## 2. 前 10 个核心高频方法族（按生产代码引用频次排序）

| 排名 | 方法族（域前缀） | 生产代码引用数 | 涉及生产文件数 | `catalog.gen.ts` 方法数 | `facades.rs` 已落地数 | 高频代表方法 | 目标 `nshm` Facade |
| ---: | --- | ---: | ---: | ---: | ---: | --- | --- |
| 1 | `search` | **43** | **8** | 22 | 1 | `search.illustrations`, `search.trending_tags`, `search.history.*`, `search.presets.*`, `search.autocomplete`, `search.filter_v3_local`, `search.users`, `search.novels`, `search.unified_merge` | `PtiloSearchFacade` |
| 2 | `booru` | **12** | **3** | 28 | 0 | `booru.search`, `booru.popular`, `booru.fanout_search`, `booru.capabilities`, `booru.presets`, `booru.autocomplete` | `PtiloBooruFacade`（新） |
| 3 | `settings` | **11** | **3** | 6 | 0 | `settings.get`, `settings.set`, `settings.export` | `PtiloSystemFacade`（扩展） |
| 4 | `feed` | **10** | **3** | 5 | 0 | `feed.home`, `feed.following`, `feed.new_illusts`, `feed.layout.get/set` | `PtiloFeedFacade`（新） |
| 5 | `local_ranking` | **7** | **2** | 8 | 0 | `local_ranking.list`, `local_ranking.config.get/set` | `PtiloRankingFacade`（新） |
| 6 | `ranking` | **5** | **2** | 3 | 0 | `ranking.feed`, `ranking.dimensions`, `ranking.collected_snapshot` | `PtiloRankingFacade`（新） |
| 7 | `workspace` | **5** | **1** | 16 | 0 | `workspace.list`, `workspace.active`, `workspace.switch`, `workspace.session.get/save` | `PtiloWorkspaceFacade`（新） |
| 8 | `source` | **5** | **1** | 4 | 0 | `source.capabilities`, `source.media.classify/filter/translate_query` | `PtiloSourceFacade`（新） |
| 9 | `recommendation_history` | **4** | **2** | 13 | 0 | `recommendation_history.feed`, `recommendation_history.delete` | `PtiloFeedFacade`（新） |
| 10 | `illustration` | **4** | **2** | 7 | 2 | `illustration.detail`, `illustration.comments`（已落地） | `PtiloArtworkFacade`（已落地基础项） |

> 同列高频补充（引用 3–4 次）：`system`（4 refs / 2 files，`system.capabilities` 已落地 + `system.ping` 待补）、`media`（3 refs / 1 file，`media.fetch_image` 已落地 + `media.fetch_external_image`/`prefetch_images` 待补）、`bookmark`（3 refs / 1 file，`bookmark.add/remove` 已落地 + `bookmark.list` 待补）、`bubbles`（3 refs / 1 file，`bubbles.load/save/clear` 待迁）。

---

## 3. 按模块拆分的 `nshm` 薄适配器迁移批次表

> **统一薄适配器规范（沿用 `facades.rs` 现有约定）**：
> - 每个方法仅做**参数边界校验 + JSON 参数编码 + `dispatch_facade_async` + `normalize_rpc_envelope`**，不重写 `vendor/ptilo` 或 `libptilo_uniffi` 业务逻辑。
> - 非法参数统一返回 `invalid_argument_json(...)`（`{"ok":false,"error":{"code":"INVALID_ARGUMENT","message":"..."}}`）。
> - 空字符串/非法整数校验复用 `validate_non_empty_str` / `validate_positive_int` / `validate_non_negative_int`。
> - 复杂过滤对象（如 `search.illustrations`、`search.filter_v3_local`、`booru.fanout_search`）采用强校验标量参数 + 透传受限 `params_json`（或后续按稳定度升格为 typed struct）。
> - 每批次独立 PR/任务卡，不碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `vendor/`。

| 批次 | 目标模块 / `nshm` Facade | 迁移 RPC 方法清单 | 覆盖调用方（须同步改用 Facade） | 前置依赖 / 风险 | 退出验收门禁 |
| --- | --- | --- | --- | --- | --- |
| **Batch 0**<br>旧生成文件下线 | 清理 `catalog.gen.ts` 与 `search.gen.ts`（无新增 Facade） | 下线 `search.gen.ts`（18 行）与 `catalog.gen.ts`（589 行）；归档 `rpc_catalog.py`、`rpc_codegen.dart`、`paths.dart` 中的 `searchBinding` | `contracts.ts:2`（改对 `Ptilo*Facade` 做类型断言）、`booruCrossSourceContract.test.ts:71`（改读 `facades.rs` / `.d.ts`）、`PtiloSearchSmartRouter.ts:5`（更新注释） | **LOW**；无运行时业务消费者依赖 `search.gen.ts` | 全仓 `git grep` 零代码引用 `catalog.gen`/`search.gen`；`contracts.ts` 类型检查通过 |
| **Batch 1A**<br>搜索核心与历史/预设 | `PtiloSearchFacade`<br>（`ext/venire-ptilo-native/src/facades.rs` 扩展或拆 `facades_search.rs`） | `search.autocomplete`, `search.trending_tags`, `search.history.list/record/remove/pin_toggle/clear`, `search.presets.list/save/delete/reorder/mark_read`, `search.filter_v3_local`, `search.illustrations`, `search.users`, `search.novels`, `search.unified_merge` | `searchBackend.ts`（L166–408）, `searchBackendHelpers.ts`（L219–344）, `ptiloBackend.ts`（L559,607,629）, `ptilo_bridge_client.ts`（search 组） | **LOW–MEDIUM**；`search.illustrations` 与 `search.filter_v3_local` 参数键较多，需锁定 `limit/offset` 非负校验 | `venire-ptilo-native` 单元测试覆盖全部参数编码与空值/越界拒绝；`searchBackend` 相关单测通过 |
| **Batch 1B**<br>媒体与作品补齐 | `PtiloArtworkFacade`<br>（扩展现有模块） | `media.fetch_external_image`, `media.prefetch_images`, `bookmark.list` | `ptiloBackend.ts`（L262,285,505） | **LOW–MEDIUM**；`media.fetch_external_image` 需校验 `url` 非空、`headers` 可选 JSON | `PtiloNshmFacade.test.tsx` 增补外链图与批量预取用例；信封归一化测试通过 |
| **Batch 1C**<br>Booru 多源检索 | `PtiloBooruFacade`<br>（建议独立 `facades_booru.rs`） | `booru.search`, `booru.popular`, `booru.fanout_search`, `booru.capabilities`, `booru.presets`, `booru.autocomplete` | `searchBackend.ts:343-360`（消除动态 `method`）, `ptiloBackend.ts:646-647`（消除动态 `method`）, `ptilo_bridge_client.ts`（booru 组） | **MEDIUM**；已知 `siteIds` vs `sources` 跨源参数漂移（见 `booruCrossSourceContract.test.ts`） | 显式拆分 `search`/`popular` 消除动态分发；`booruCrossSourceContract.test.ts` 零漂移通过 |
| **Batch 2A**<br>系统、设置与工作区 | `PtiloSystemFacade`（扩展）+<br>`PtiloWorkspaceFacade`（新） | `system.ping`, `settings.get`, `settings.set`, `settings.export`, `workspace.list`, `workspace.active`, `workspace.switch`, `workspace.session.get`, `workspace.session.save` | `PtiloSettingsStoreAdapter.ts`（L225,245,301,339）, `ptiloBackend.ts`（L816,826,833,932–968）, `LaneAApp.tsx`（L182,188）, `rpc/App.tsx`（L52） | **LOW–MEDIUM**；`settings.export` 含 `includeAccount` 布尔语义；`workspace.session.save` 校验 `workspaceId` 非空 | `SharedConfigSync.test.tsx` 与 `LaneA.test.tsx` 通过；`system.ping` 裸对象自动包为 `{ok:true,data}` |
| **Batch 2B**<br>Feed、榜单与推荐历史 | `PtiloFeedFacade`（新）+<br>`PtiloRankingFacade`（新） | `feed.home`, `feed.following`, `feed.new_illusts`, `feed.layout.get/set`, `ranking.feed`, `ranking.dimensions`, `ranking.collected_snapshot`, `local_ranking.list`, `recommendation_history.feed` | `ptiloBackend.ts`（L429–548）, `PtiloFollowingPage.tsx:139`（移除直连 `dispatchRpc`）, `searchBackend.ts:514`, `ptilo_bridge_client.ts`（feed/ranking 组） | **MEDIUM**；`feed.following` 存在 `restrict` 与 `limit` 组合校验 | `PtiloFollowingPage` 不再导入 `dispatchRpc`；榜单分页参数校验单测通过 |
| **Batch 2C**<br>气泡、多源能力与收藏 | `PtiloBubblesFacade`（新）+<br>`PtiloSourceFacade`（新） | `bubbles.load`, `bubbles.save`, `bubbles.clear`, `source.capabilities`, `source.media.classify/filter/translate_query` | `appBubblesController.ts`（L144,161,266）, `ptilo_bridge_client.ts`（source 组） | **LOW–MEDIUM**；`bubbles.*` 按 `accountId` 强校验非负整数 | `appBubblesController.test.ts` 通过且默认不再依赖 `dispatchRpc` |
| **Batch 3**<br>按需域（标签/策展/下载/阅读器/快筛） | `PtiloTagFacade`, `PtiloCurationFacade`, `PtiloDownloadFacade`（扩展）, `PtiloReaderFacade`, `PtiloQuickReviewFacade` | `tags.*`(22), `dictionary.*`(14), `curation.*`(16), `download.*`(22), `novel.*`/`reader*`/`ugoira.*`(35), `quick_review.*`(17) | 随对应 NSH 页面迁移按需接入（当前零活跃静态调用） | **MEDIUM**；`quick_review.*` 严守 `NSH-71` 会话级契约（禁止逐帧跨桥 RPC） | 对应页面接入时补齐 Rust 编码单测与端到端冒烟，不提前铺空壳方法 |
| **Batch 4**<br>高敏域（鉴权/代理/社交/AgentOps） | `PtiloAuthFacade`, `PtiloNetworkFacade`, `PtiloSyncFacade`, `PtiloXFacade`, `PtiloTelegramFacade`, `PtiloSocialCacheFacade`, `PtiloAgentOpsFacade` | `auth.*`(7), `network.*`(9), `sync.*`(9), `x.*`(74), `telegram.*`(24), `social_cache.*`(12), `agent_ops.*`(6) | 当前仅 `ptiloBackend.ts:295` 调 `auth.status`（建议优先单独纳入 Batch 2A 或 Batch 4 首包） | **HIGH**；涉及凭据/MTProto/浏览器会话导入与不可逆写操作，`agent_ops.*` 须强校验 `confirmedByUser` + `idempotencyKey` | 安全校验单测（未确认拒绝、会话隔离）+ 人工评审后方可合入 |

> **收口建议顺序**：`Batch 0`（立即可行，净删 607 行生成文件） → `Batch 1A + 1B + 1C`（覆盖 `search`/`media`/`booru` 全部活跃链路，消除 2 处动态分发） → `Batch 2A + 2B + 2C`（清空 `ptiloBackend.ts`、`PtiloFollowingPage.tsx`、`PtiloSettingsStoreAdapter.ts`、`appBubblesController.ts`、`LaneAApp.tsx` 的全部剩余 `dispatchRpc`/`dispatchJson` 直连） → `Batch 3–4`（按页面与高敏评审节奏推进）。

---

## 4. 本轮自主验证记录

| 检查项 | 命令 / 动作 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| 技能文档 | 读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` | — | 已阅读，遵守只读审计与不碰热点/不提交规则 |
| 上游报告 | 读取 `nsh/migration/handoffs/20261229-r77_hel-nsh60-gen-audit.md` | — | 已承接并补齐 `ptilo_bridge_client.ts` / `PtiloFollowingPage.tsx` / `appBubblesController.ts` |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 方法全量核对 | Python 解析 `nsh/workbench/src/ptilo/catalog.gen.ts` | `0` | `589` 行，`576` 个方法，`72` 个域前缀，`UNMATCHED=0` |
| 调用方全仓扫描 | Python 扫描 `nsh/` 下 `914` 个 `.ts`/`.tsx` 文件（排除构建/归档/缓存） | `0` | 产出 Top 10 高频调用方、Top 10 高频方法族、`31` 处静态 `dispatch*` 及 `ptilo_bridge_client.ts` 等全部字面量调用点 |
| 现有 Facade 核对 | 读取 `nsh/workbench/ext/venire-ptilo-native/src/facades.rs` | — | 确认 4 个 `#[module]` / 13 个方法及统一校验与 `normalize_rpc_envelope` 约定 |
| 源码与 Git 洁净度 | 本轮仅新建本 handoff 文件 | — | 未改任何源码、未动 `vendor/`/共享热点、未 `git commit` |
