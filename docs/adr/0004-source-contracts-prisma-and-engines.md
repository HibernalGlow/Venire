# ADR-0004：统一图源协议、Prisma 与 Fushi 模块接入及权威引擎收敛

- **状态**：已采纳（2026-12-03）

## 决策

1. **统一内容源协议（`venire_source_contracts`）**：
   - 定义统一的 `ContentSource`、`MediaWork`（`singleImage` / `imageGallery` / `chapteredManga` / `novel` / `audioVideo`）与 `ProviderCapabilities`（`native` / `emulated` / `unsupported`）。
   - 四路内容源汇入同一协议层，支持跨源聚合搜索与标签映射：
     - **Breeze JS 插件沙箱**（`core/windcore` + `rquickjs`）：保持上游 `.js` / `.cjs` / `.br` 插件 100% 兼容。
     - **Ptilo Kotlin Core**（`core_jvm/ptilo`）：Pixiv 全能力（12 维榜单、本地镜像、登录与 Cookie 复用）与按需标签池 5 表。
     - **Prisma 模块**（`flutter/modules/module_prisma` ← `vendor/prisma` / `RarDog/Prisma`）：原生 Dart/Flutter 零 FFI 接入 **Pawchive、Kemono/Coomer、Danbooru、Gelbooru、e621、Rule34、Realbooru** 等创作者归档与 Booru 源。
     - **本地文件库**（`core/local_core`）：散图目录 / CBZ / CBR / JXL / AVIF 无损直读。
2. **Fushi 作为一等隔离模块（`flutter/modules/module_fushi`）**：
   - 完整接入为 Venire 的独立模块，挂载 Fushi 的小说/EPUB、音频、音乐、视频、有声书与 `fushi_p2p`（iroh）能力；
   - EPUB/小说暂直接复用 Fushi 现有分页引擎（外围书架、进度气泡与设置页走 Venire 纯 Flutter MD3E），不重造轮子。
3. **跨源两段式阅读流**：
   - Pixiv / Booru / Pawchive 作品点击先入 `venire_bento_detail`（自适应 Bento 信息卡、标签、评论弹幕、相关推荐），点击全屏或上滑后封装为「单章节临时会话」直通 **Rossi 阅读器**（无损高分 Metal/wgpu 渲染、6 种阅读模式、超分、成品页 OCR）。
4. **旧组件退役清单**：
   - 退役 Ptilo 原 `V3 漫画阅读器` / 原生图片阅读器 → 统一归 Rossi 阅读器；
   - 退役 Ptilo 原 `NovelReaderV3` → 统一归 Fushi 小说引擎；
   - 退役 Ptilo 原 `Zipline` 插件体系 → 收口至 Rossi `rquickjs` 沙箱与 Prisma 原生 Dart 源；
   - AI 分工：超分与漫画成品页 OCR 归 Rossi；端侧轻量常驻文本/标签/标题/评论翻译（直接替换/对照切换）归统一翻译服务。
