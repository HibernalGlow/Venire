# Ptilo 内置 QuickJS 站点

源码、测试和预编译产物归属 `vendor/ptilo/flutter`。Rossi 提供唯一的 windcore，不向 Rossi 复制 Ptilo 插件。聚合壳和独立版共用同一注册表和网络配置。

## 用 pnpm 开发

从 Venire 根目录执行。先读 `sites/AGENTS.md` 和站点子目录的约定。所有包共享 `sites/pnpm-lock.yaml`。

```sh
cd vendor/ptilo/flutter/sites
pnpm install --frozen-lockfile
pnpm -r run build
pnpm -r run check
pnpm -r test
```

只改一个站点可在站点目录运行 `pnpm run build`、`pnpm test`。新站点要加入 `pnpm-workspace.yaml`，依赖 `ptilo-plugin-kit` 的 workspace 包。SDK 在 `packages/ptilo-plugin-kit/index.d.ts` 组合 Breeze 的 InfoContract。用 `import type` 引入类型，运行时代码须自包含。更新脚本时同步 package.json 和 getInfo 版本。

公共编译器 `sites/build.cjs` 对内置增强插件的 `index.ts` 做严格类型检查，预编译 CommonJS，检查版本、能力导出、导航与 getNavigation() 回包。生成的 `lib/workspace/ptilo_qjs_<site>.dart` 含版本、清单和 bundle，和 TS、测试、共享锁一起纳入 Git。禁止手改或格式化生成物。普通 Flutter 构建直接编入常量。已有无扩展插件保留原注册方式。

## 注册和调用

Danbooru 和 Gelbooru 复用 `sites/packages/booru-core/index.ts`，由 esbuild 内联进各自的 CommonJS。分页、排序和标签限制留在站点插件，清单的 sorts 驱动搜索栏。Danbooru 超限返回 tag_limit，保留用户输入。外站首页用 Pixiv 的 buildPtiloRecommendationFeed 和 buildPtiloRankingFeed。采集检查 pool.collect 的 items 和实际落库数据，下载只接受原文件，禁止拿预览图替代。

1. 在 `lib/workspace/ptilo_qjs_site_plugins.dart` 注册 VenireQjsSitePlugin，保持 pluginId、runtimeName 唯一。规范 ID 为 pawchive，pawarchive 是别名。getInfo.functions 与实际导出和支持标志一致。TypeScript 的 `export =` 编译为 `module.exports`，返回可序列化对象。脚本只使用宿主提供的 fetch 等 API。
2. PtiloWorkspaceController 启动时注册描述，首次调用由 VenireQjsSitePluginRegistry 单飞安装。RossiQjsPluginHost.ensureRuntimeReady 负责初始化。传入的参数是 `{...args, extern}`，配置优先使用用户镜像。不要记录凭据或包含完整调用参数的异常。
3. 业务层优先使用 PtiloQjsSiteBridge。直接测试注册表时可以这样调用，baseUrl 取自目标站点配置。

```dart
PtiloQjsSiteBridge.ensureBuiltInPluginsRegistered();
final page = await VenireQjsSitePluginRegistry.instance.invokeSite(
  sourceId: 'pawarchive',
  fnPath: 'popular',
  args: {'baseUrl': baseUrl, 'range': 'week', 'page': 1},
  taskGroupKey: 'ptilo_search:pawchive',
);
```

4. `search`、`popular` 返回 items、page、hasNext，桥接兼容 hasNextPage。用 `mapPtiloRustExternalItems` 解析作品。其他能力用 `PtiloQjsSiteBridge.invokeCapability` 按清单分派。详情、评论、关联分别传 postId 调用 getDetail、getComments、getRelated。Pawchive 用 service:user:id，Gelbooru 用数字字符串，后者未声明 popular 或 getRelated。创作者方法使用 service 和 creatorId。
5. 无宿主或未覆盖返回 null，读异常回退既有 Rust，正常空结果保持为空。区分请求尚未发出与写入结果未知，禁止盲目重复写入。按任务组取消过时查询，切站后丢弃过期响应。
6. Pawchive 的 toggleFavorite 和 toggleFollow 分别传 favorite 和 following 目标布尔值。创作者收藏通过共享账号控制器读取 getFavorites(type: artist)，账号会话只用于官方来源。模拟写入超时后要检查只读回一次，没有再次发送写请求。

## 验证

从 Venire 根目录执行，动态库路径可换为本机已编译的 windcore。桌面脚本只读，不依赖用户登录。

```sh
windcore=flutter/apps/unified/build/macos/Build/Products/Debug/venire_unified.app/Contents/Frameworks/windcore.framework/Versions/A/windcore
dart --packages=.dart_tool/package_config.json tools/ptilo_pawchive_qjs_smoke.dart "$windcore"
dart --packages=.dart_tool/package_config.json tools/ptilo_danbooru_qjs_smoke.dart "$windcore"
dart --packages=.dart_tool/package_config.json tools/ptilo_gelbooru_qjs_smoke.dart "$windcore"
dart --packages=.dart_tool/package_config.json flutter/packages/venire_source_contracts/test/qjs_plugin_host_test.dart
cd vendor/ptilo/flutter
flutter test --no-pub test/ptilo_pawchive_qjs_test.dart test/ptilo_site_home_test.dart test/ptilo_pawchive_account_controller_test.dart
```

分别记录 pnpm 模拟响应、Dart 桥接、windcore 直连和两个应用冷启动的结果。空分区另用非空样本验证。原站与应用 UI 对照按主清单单独验收。

Danbooru 的站点限制和参考仓顺序见 [Danbooru 核对记录](danbooru.md)。改动采集或下载后，从根目录执行 `task rust:ptilo`，再到 `bridges/ptilo_bridge` 执行以下隔离测试。使用新数据库，保留现有应用队列。

```sh
PTILO_RUST_LIB=/Volumes/BOX/rossi-target/release/libptilo_uniffi.dylib \
PTILO_RUST_DB_PATH="$(mktemp -d)/site.db" \
flutter test --no-pub test/ptilo_site_frb_test.dart
```

## Dock 和页面归属

当前 Ptilo 由 `shell/ptilo_site_archetype.dart` 定义允许的站点 Tab、文案与默认页，`shell/ptilo_workspace_switcher_state.dart` 管理工作区偏好，`shell/ptilo_navigation_shell.dart` 组合导航，`workspace/ptilo_workspace_surfaces.dart` 选择页面。QJS 的 haveHome 不自动生成入口。

首页由插件声明，Ptilo 渲染。把增强站点加入 `ptiloSiteManifests`，在 getInfo().ptilo 声明 apiVersion 1、capabilities 和 navigation，getNavigation() 返回同一份 {items: navigation}。最小首页如下。

```ts
const navigation = [{
  id: 'home',
  views: [{ id: 'latest', method: 'search' }],
}] as const satisfies readonly SiteNavigation[];
```

`workspace/ptilo_site_protocol.dart` 读取编译时清单，无需先启动引擎。首页复用 PtiloTab.recommend，由 `features/discover/ptilo_site_home.dart` 组合公共控件和作品流。Gelbooru 仅 latest。Pawchive 还声明 day、week、month，对应 popular。通过 readExternalPage 取数。分区缓存、分页、滚动和请求过期由 Flutter 管理。新增分区类型需同步 SDK、编译器、宿主解析、渲染和中英文文案。账户、设置等全局入口仍由宿主管理。
