# ADR-0003：统一图源协议（`venire_source_contracts`）、Prisma 接入与阅读器收敛

> 所属合集：[Venire 架构决策记录（ADR）索引](README.md) · v1.0 定稿  
> 适用仓库：`/Users/glow/Base/Code/Freya/Venire`

> 历史决策：其中“Prisma 原生 Dart/Flutter 承担外站运行时”的条款已由 [ADR-0032](./0032-prisma-external-sites-through-ptilo-rust.md) 修订。`venire_source_contracts` 的共享契约及阅读器边界继续有效。

- **状态**：已采纳（Q5-A、Q6-A、Q12）
- **决策**：
  1. **统一内容源抽象**：在 `packages/venire_source_contracts` 定义统一的 `ContentSource`、`MediaWork`（区分 `singleImage`、`imageGallery`、`chapteredManga`、`novel`、`audioVideo`）与 `ProviderCapabilities`（`native` / `emulated` / `unsupported`）。
  2. **四路图源汇入同一总线**：
     - **Breeze JS 插件沙箱**（`module_rossi` / `rquickjs`）：承接第三方漫画站点，保持上游 `.js` / `.cjs` / `.br` 插件 100% 兼容。
     - **Ptilo Kotlin Core**（`module_ptilo`）：承接 Pixiv（含 Shaft/PiPixiv ECH/QUIC/12 维榜单/本地镜像）与按需标签池小库。
     - **Prisma（[`RarDog/Prisma`](https://github.com/RarDog/Prisma)）**（`module_prisma`）：原生 Dart/Flutter 客户端，直接承接 **Pawchive、Kemono/Coomer、Danbooru、Gelbooru、e621、Rule34、Realbooru** 等 Booru 与创作者归档源，零 FFI 开销接入 `venire_source_contracts`（并可向 Ptilo 的按需标签池输出元数据）。
     - **本地文件库**（`rossi_local_core`）：散图目录 / CBZ / CBR / JXL / AVIF 无损直读。
  3. **跨源两段式阅读流**：
     - Pixiv / Booru / Pawchive 作品点击后先进入 `venire_bento_detail`（自适应多列 Bento 信息卡、标签、评论弹幕、相关推荐）；
     - 点击全屏阅读或上滑，自动封装为「单章节临时会话」移交 **Rossi 阅读器**，直接获得 6 种阅读模式、无损高分 GPU 渲染（Apple M4 Metal 零拷贝 / `wgpu`）、超分与成品页 OCR 翻译。
  4. **小说与媒体引擎收敛**：
     - EPUB / 小说阅读直接复用 **Fushi** 引擎（外围书架、进度气泡与设置页采用 Venire 纯 Flutter MD3E，后续视需要再评估替换 WebView 分页层）；
     - 音频、音乐、视频、有声书复用 Fushi 独立子包（`fushi_audio`、`fushi_music`、`media_kit`）。
  5. **退役清单（不在 Venire 重复迁移）**：
     - Ptilo 原 `V3 漫画阅读器` / 原生图片阅读器 → 由 Rossi 阅读器接管；
     - Ptilo 原 `NovelReaderV3` → 由 Fushi 小说引擎接管；
     - Ptilo 原 `Zipline` 插件系统 → 收口至 Rossi 的 `rquickjs` 沙箱与 Prisma 原生 Dart 源；
     - AI 分工：超分与漫画成品页 OCR 归 Rossi；端侧轻量常驻文本翻译（标签/标题/画师名/评论，支持直接替换与对照切换）归统一翻译服务。
