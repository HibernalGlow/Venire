# `flutter/modules/module_prisma` 工程与上游复用约束

1. **职责边界（ADR-0004）**：
   - `module_prisma` 是 Venire 的原生 Dart/Flutter 多源适配模块，对应上游 [`RarDog/Prisma`](https://github.com/RarDog/Prisma)（`vendor/prisma`）。
   - 负责统一承接并维护 3 大类 13 个站点适配器：
     - **创作者归档**：Pawchive、Kemono、Coomer（Patreon / Fanbox / Fantia / Gumroad / SubscribeStar / Discord / Boosty / OnlyFans / Fansly）；
     - **Booru 图站**：Danbooru、Gelbooru、e621、Rule34、Realbooru、Safebooru、Yande.re；
     - **漫画与轻小说**：MangaDex、MangaLib、RanobeLib。
2. **零横向模块耦合**：
   - 严禁直接 `import` `module_ptilo`、`module_rossi`、`module_fushi` 或 `ptilo_bridge`。
   - 所有站点适配器通过 `venire_source_contracts` 的 `ContentSourceRegistry` 注册暴露，供 `module_ptilo` 零耦合继承；图集/漫画阅读通过 `CapabilityDispatcher`（`OpenMediaRequest`）移交 Rossi 阅读器。
3. **单文件行数约束**：
   - 本模块下所有 Dart 源码文件单文件严格 `<= 1000` 物理行。
