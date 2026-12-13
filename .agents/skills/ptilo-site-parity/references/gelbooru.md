# Gelbooru 站点核对记录

2026-12-13，英文公开网页，https://gelbooru.com/index.php 。规范 ID 为 `gelbooru`，别名 `booru.gelbooru`。下列路径相对 Venire 根目录。仅核对本地参考仓和公开只读请求，未登录。

## 七个本地实现

| 项目与文件 | 对照结果与取舍 |
| --- | --- |
| BooruFlow · `ref/BooruFlow/rust/src/booru/adapters/gelbooru.rs` | DAPI 按页，网页按偏移。保留查询内显式 sort 和随机种子，最新无排序词，最早、得分、更新分别使用 sort:id:asc、sort:score:desc、sort:updated:desc。未实现自动跨页随机种子。 |
| Prisma · `vendor/Prisma/lib/sources/booru/gelbooru_provider.dart`、`vendor/Prisma/lib/sources/mappers/gelbooru_mapper.dart` | pid、rating、补全建议与三级媒体 URL 分开处理。全时段评分排序不能证明日周月榜，首页只声明 latest/search。 |
| LoliSnatcher_Droid · `ref/LoliSnatcher_Droid/lib/src/boorus/gelbooru_handler.dart` | rating:safe 转 general，autocomplete2 使用 tag_query。评论每页 10，视频从 gelcomVideoPlayer 取 poster 和播放源，图片区分样图与原图。 |
| Boorusama · `ref/Boorusama/packages/booru_clients/lib/src/gelbooru/gelbooru_client.dart`、`ref/Boorusama/lib/boorus/gelbooru/tags/query_composer.dart` | DAPI pid=page-1，评论 pid=(page-1)*10。与公开 autocomplete2 和 general 分级相符。 |
| StreamBooru · `ref/StreamBooru/src/adapters/gelbooru.js` | pid 从 0 递增，评分排序，兼容 preview_file_url。其标签 DAPI name_pattern 需要另核授权，当前保留实测可用的公开补全。 |
| Booru-Studio · `ref/Booru-Studio/src/js/booru-sources-manager.js` | Gelbooru 配置从第 0 页开始，读取 @attributes.count、file_url、sample_url、preview_url，默认最新，评分经标签。未据此推断独立周期榜或补全。 |
| booruview · `ref/booruview/api/gelbooru/client.go`、`ref/booruview/api/gelbooru/ratingtags.go` | page-1、autocomplete2、三种媒体地址，保留 general、sensitive、questionable、explicit 四级原值。 |

## 入口与实测

- 搜索与首页调用 search。网页 page=post&s=list，pid=(page-1)*42。landscape 加 safe 和 date_desc，第二页返回 42 条且存在下一页。列表只有缩略图时不得填成原图。匿名 DAPI 返回 HTTP 401，已有 userId 和 apiKey 时使用帖子 DAPI，缺一或请求失败抛错。认证成功仅离线样本覆盖。
- 标签补全 page=autocomplete2&type=tag_query&term=landsc 返回 3 条。使用 value 保留下划线。buildWebLinks 通过配置的站点地址生成帖子、标签和画师搜索链接。
- getDetail 传字符串 postId。图片 948517 使用 section 的 data-id。视频 15412531 没有该字段，首次直连报 ID 不匹配，改用侧栏 Id、Size、Rating 后复测通过。og:image 指向 WebM，poster 是 JPG。未播放视频。
- getComments 传 postId 和可选 1 基 page，返回 items、page、hasNext、hasNextPage。948517 有 7 条，15456648 的空评论已通过匿名网页解析。翻页仅离线测。未声明 getRelated、周期热门和账户操作。
- 公共侧需核对 ptilo_external_work_mapper.dart 的 rating 映射，单靠 isR18 会丢失分级。评论分页需调用方传 page 并读取 hasNext。未验证两个应用冷启动、UI、移动导航、登录与截图。

## 复验

2026-12-13 在英文原站复查 `si_(arknights)`，最高分、一般分级、第一页。帖子 14817026 的标签包含 artist_request，上传者为 danbooru，未署名画师。列表预览缺尺寸时，打开详情后核对应为 1978×2048。注意原始插件回包包含字符串 id 和 nativeId，测试不能省略 id。下载必须检查实际文件的解码尺寸。

在详情点上传者名检索 `user:danbooru`。点本地关注后，在搜索页的更多菜单打开已关注的上传者。复查取消、重连和同名画师及另一站点的隔离。该项只使用本地 source_follow，不写入网站账号。

从 Venire 根目录准备绝对路径 PTILO_WINDCORE 和 PTILO_RUST_LIB，指向 windcore 与 libptilo_uniffi.dylib，使用空的临时数据库。Controller 联网测试会清理临时下载目录，数据库留在临时目录供检查。

```sh
cd vendor/ptilo/flutter
PTILO_RUST_DB_PATH="$(mktemp -d)/site.db" flutter test --no-pub -r expanded ../../../tools/ptilo_gelbooru_download_test.dart
```

在 `vendor/ptilo/flutter/sites` 执行 `pnpm -r test` 和 `pnpm -r run check`，测试直接运行 Dart 内嵌 CommonJS。主仓执行 `dart --packages=.dart_tool/package_config.json tools/ptilo_gelbooru_qjs_smoke.dart <windcore路径>`。样本帖及数量可能随原站变化。
