# Danbooru 站点核对

2026-12-13，规范 ID 为 `danbooru`，别名为 `booru.danbooru`。以下记录来自工作区源码和公开只读测试。

| 参考仓 | 与站点插件有关的差异 |
| --- | --- |
| BooruFlow · `ref/BooruFlow/rust/src/booru/adapters/danbooru.rs` | 显式 order 优先，按类别读标签，详情用 uploader[name] 获取上传者。 |
| Prisma · `vendor/Prisma/lib/sources/booru/danbooru_provider.dart` | 查询限制属于站点能力。周期热门直接调用站点热门接口，评分排序保留在搜索里。 |
| LoliSnatcher_Droid · `ref/LoliSnatcher_Droid/lib/src/boorus/danbooru_handler.dart` | 核对 posts.json 的页码、条数、用户名与 API Key 参数，画师来自 tag_string_artist。 |
| Boorusama · `ref/Boorusama/packages/booru_clients/lib/src/danbooru/danbooru_client_posts.dart` | 搜索和探索分别建模。插件分开处理 search 和 popular。 |
| StreamBooru · `ref/StreamBooru/src/adapters/danbooru.js` | order:rank 与按 score 排序含义不同。 |
| Booru-Studio · `ref/Booru-Studio/src/js/booru-sources-manager.js` | 核对 posts.json 和站点认证参数配置。 |
| booruview · `ref/booruview/README.md` | 该仓面向 Gelbooru，未找到 Danbooru 适配。 |

匿名普通查询按两项预算预检。评分排序会增加 order:score，rating 不占预算。超限保留查询，返回 tag_limit。复杂表达式及已配置账号由服务端判定。预检和服务端返回超限后均不重试 Rust。

使用 [QJS 验证命令](qjs.md) 检查匿名查询、排序和详情。用明确的 Ptilo 客户端标识。实测 landscape、score_desc 和 safe 返回 24 条，详情同时包含画师和上传者。不得在日志中记录完整参数。官网登录属于浏览器会话，应用通过站点 API 配置读取授权内容。真实账号路径另行验证。
