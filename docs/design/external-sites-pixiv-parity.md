# 外部站点 Pixiv 同级适配设计（Kemono 系 / Booru 系 / Moebooru 系）

- 日期：2026-12-10
- 关联：ADR-0003、ADR-0010、ADR-0020、ADR-0026
- 范围：Pawchive / Kemono / Coomer（类 Kemono）；Danbooru / Gelbooru / Safebooru / Realbooru 等（类 Booru）；Yande.re / Konachan（Moebooru）及 `booru.*` 已有长尾站点

## 1. 目标

外部站点作品与 Pixiv 作品在 Ptilo 工作区中享有同等能力：

1. **原生功能**：搜索 / 自动补全 / 热门、详情（标签、评论、注释、相关、wiki、画师注释）、画师页（作品/标签/链接/公告）、收藏与账号同步。
2. **拓展功能**：快速回顾（QuickReview）、工作区气泡（WorkspaceBubble）、项目采集（下载 → Rossi 单份落盘，ADR-0020）、阅读器交接、收藏镜像。

## 2. 现状结论

| 层 | 现状 | 缺口 |
| --- | --- | --- |
| Rust `ptilo-engine::external_sites` | Pawchive、几十种 booru 方言、fanout、`artist.resolve/works`、黑名单、DText、wiki、挑战页，RPC 均已暴露 | 缺统一的 `source.capabilities(sourceId)` 能力描述供 Flutter 分支；下载请求未按来源自动派生 referer/cookie |
| Flutter `vendor/ptilo/flutter` | 画师工作区已调 `artist.*`、`pawchive.creator_*` | 约 30 处 `sourceId == 'pixiv'` 硬分支，外部作品被跳过或降级只读 |
| `module_prisma` | Dart HTTP 传输 + 方言翻译 + 演示数据 | 与 Rust 单一真源重复（违背 ADR-0026） |
| `venire_quick_review` | 复合键 `{sourceId}:{workType}:{workId}` 已支持 | 默认值 `pixiv`，调用方未传 sourceId |
| 下载 | `execute_range_download` 支持 referer/cookie | Flutter 侧只为 pximg 设置头 |

## 3. 设计决策

### D1 能力驱动替代 sourceId 硬分支
Rust 新增 RPC `source.capabilities`，返回每个来源（含 booru 引擎实例、pawchive 服务）的能力集：

```text
SourceCapabilities {
  source_id, engine, display_name,
  search, autocomplete, popular, detail, comments, notes, related, wiki,
  artist_page { works, tags, links, announcements },
  bookmark { local, remote_sync }, account_login,
  download { referer, needs_cookie, original_quality },
  rating_filter, blacklist, pagination: page|cursor
}
```

Flutter 新增 `PtiloSourceCapabilityRegistry`（启动时拉取并缓存），所有 `== 'pixiv'` 判断改为 `registry.of(art.sourceId).<capability>`。Pixiv 也注册进同一注册表，不保留特例路径（`numericId > 0` 等 Pixiv 专属校验收进 Pixiv 能力实现）。

### D2 统一作品身份
`PtiloArtwork` 的规范键为 `{sourceId}:{workType}:{nativeId}`，`sourceId` 去掉默认值 `'pixiv'`（构造时必须显式传入）。快速回顾已读键、气泡项 ID、收藏镜像、采集 comic_id（`illust:<sourceId>:<id>`，Pixiv 保留旧 `illust:<id>` 兼容）全部使用该键。

### D3 下载与采集
- Rust 在 `booru_download_and_diag` 前加 `DownloadHeaderPolicy::for_source(source_id, url)`，由来源自动派生 Referer / Cookie（会话来自 `booru.session.*` 与 pawchive cookie）；Flutter 不再拼私有头（ADR-0020 反模式）。
- 采集走 ADR-0020 `RossiDownloadSink`：类 Kemono 帖子映射为多页单章书（附件 zip 单独作为附件条目，不解包为页面），booru 单帖为单页书，画师合集为 `artist:<sourceId>:<id>` 多章书。

### D4 快速回顾 / 气泡
- `QuickReviewController` 移除 `sourceId = 'pixiv'` 默认值，调用方必须传；批次数据来自 `booru.search` / `booru.fanout_search` / `pawchive.creator_posts` 的统一 `PtiloArtwork` 流。
- 回顾动作（收藏 / 跳过 / 采集）按能力启用：无远端收藏的站点降级为本地收藏，并在 UI 标注。
- 气泡：`WorkspaceBubbleItem` 增加 `sourceId` 字段与来源角标；打开外部画师/标签池复用 `loadArtistWorkspace` 与 `artist.resolve`。

### D5 module_prisma 收敛
`module_prisma` 收敛为薄 UI：保留账号页、创作者列表/资料页并复用 `venire_design_system` 组件；删除重复的 `DartIoPrismaHttpTransport`、`PrismaQueryDialectTranslator` 与 `prisma_site_catalog` 演示数据，Ptilo 运行时改经 `PtiloBackendRouter` 调 Rust RPC。只有在 app、Ptilo 源码和测试中的全部 live reference 均有可测替代后，才能从 app 与 Pub workspace 依赖图移除 `module_prisma`。不得删去 Pawchive cookie/password 登录、创作者管理或收藏同步行为。ADR-0003 第 2 点（Prisma 走原生 Dart）与相关历史条款由 [ADR-0032](../adr/0032-prisma-external-sites-through-ptilo-rust.md) 修订。

### D6 站点族差异
| 族 | 特有处理 |
| --- | --- |
| 类 Kemono | 服务维度（patreon/fanbox/…）进 `SourceHandle.service`；帖子正文 HTML → 富文本；附件与内嵌图分离；公告/链接 Tab |
| 类 Booru | 标签分类着色、rating 过滤、黑名单、注释叠加层、MD5 跨站去重（`alsoOn[]`）、wiki / 画师注释 |
| Moebooru | 池（pool）映射为多章书；`rating:safe` 默认；tag 类型字段差异由 Rust 方言吸收 |
| 挑战页站点 | `booru.challenge_plan` 驱动 WebView 过挑战后回写会话 |

### D7 待拍板决策（草案，2026-12-10，未经确认，勿据此改代码）

依据 `external-sites-pixiv-branch-audit.md` 复核结论起草。每条给出选项与建议默认值，确认后改为正式决策。

| # | 决策点 | 选项 | 建议默认 | 依据 |
| --- | --- | --- | --- | --- |
| Q1 | 规范键是否含 `workType` | A：沿用 D2 `{sourceId}:{workType}:{nativeId}`；B：`{sourceId}:{nativeId}`，`workType` 另存 | A，另在 D1 补 `id_format`（numeric / composite / hash） | 审计第 1 项：多数外部来源 nativeId 为纯数字，与同号 Pixiv 冲突；Pawchive 为复合 id |
| Q2 | Pixiv 旧键兼容期 | A：只读兼容一个发布版本后退役；B：永久双读；C：一次性迁移不兼容 | A：新写入只用规范键，读取时把 `illust:<id>`、QuickReview 裸 `workId`、`keptIds` 视为 `pixiv:*:<id>` | 审计待复核第 10 项 |
| Q3 | 保留 / 稍后再看 / 屏蔽是否按来源存 | A：表加 `source_id` 列，迁移时旧行填 `pixiv`；B：维持仅 Pixiv，外部仅本地内存 | A | 第 12 项现为 Flutter 侧临时守卫，Rust 仍不识别来源 |
| Q4 | `media.fetch_image` 是否加 `sourceId` / `headers` | A：加参数，Kotlin 按来源选 Referer 与客户端；B：维持仅 `pximg.net` 走代理 | 先 B（已落地 ptilo `631fd8f44`），D3 落地时再做 A | 第 17 项 |
| Q5 | 显示名来源 | A：统一取 `source.capabilities.display_name`，删 `_sourceDisplayFor` 硬编码；B：保留硬编码兜底 | A，注册表缺项时回落原始 id | 第 16 项：三种命名口径，yande.re 被显示为 Moebooru |
| Q6 | `sourceId` 默认值 | A：按 D2 去掉默认值、构造必填；B：保留 `'pixiv'` 默认 | A | 第 15 项：现有 16 处省略调用点均为 Pixiv 语义，改必填仅需补参数 |

## 4. 任务拆分（可并行，按依赖分波）

| 波 | 任务 | 层 | 依赖 |
| --- | --- | --- | --- |
| W1 | T1 Rust `source.capabilities` + `DownloadHeaderPolicy` + 单测 | vendor/ptilo/rust | — |
| W1 | T2 硬分支清点表：列出全部 `'pixiv'` 判断及目标能力字段 | vendor/ptilo/flutter（只读） | — |
| W2 | T3 Flutter 能力注册表 + 替换搜索/详情/动作/阅读器交接硬分支 | vendor/ptilo/flutter | T1,T2 |
| W2 | T4 QuickReview / 气泡 / 收藏镜像 sourceId 贯通 | packages + vendor/ptilo/flutter | T2 |
| W2 | T5 采集：外部作品 → 虚拟书映射 + RossiDownloadSink | core/venire_source_core + ptilo rust | T1 |
| W3 | T6 module_prisma 收敛为薄 UI + ADR-0028 | flutter/modules/module_prisma + docs | T3 |

## 5. 约束与验收
- 先子后主（ADR-0003）：子模块 `venire` 分支提交后再更新主仓 gitlink。
- 模块间禁止横向 import；单文件 ≤ 1000 行；文案走 slang。
- 每任务：`cargo test` / `flutter analyze` / 相关 widget 测试通过并贴原始输出；T3/T4 需对 danbooru、yandere、pawchive 各一条作品走通 搜索→详情→回顾→气泡→采集 的冒烟脚本。
