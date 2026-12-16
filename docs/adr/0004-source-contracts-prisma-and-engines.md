# ADR-0004：统一图源协议、Prisma 与 Fushi 模块接入及权威引擎收敛

> 历史决策：其中“Prisma 模块承担外站运行时”的条款已由 [ADR-0032](./0032-prisma-external-sites-through-ptilo-rust.md) 修订。共享来源契约及阅读器边界继续有效。

- **状态**：已采纳（2026-12-03）

## 决策

1. **统一内容源协议（`venire_source_contracts`）**：
   - 定义统一的 `ContentSource`、`MediaWork`（`singleImage` / `imageGallery` / `chapteredManga` / `novel` / `audioVideo`）与 `ProviderCapabilities`（`native` / `emulated` / `unsupported`）。
   - 四路内容源汇入同一协议层，支持跨源聚合搜索与标签映射：
     - **Breeze JS 插件沙箱**（`core/windcore` + `rquickjs`）：保持上游 `.js` / `.cjs` / `.br` 插件 100% 兼容。
     - **Ptilo Kotlin Core**（`core_jvm/ptilo`）：Pixiv 全能力（12 维榜单、本地镜像、登录与 Cookie 复用）与按需标签池 5 表。
     - **Prisma 模块**（`flutter/modules/module_prisma` ← `vendor/prisma` / `RarDog/Prisma`）：原生 Dart/Flutter 零 FFI 接入 **Pawchive、Kemono/Coomer、Danbooru、Gelbooru、e621、Rule34、Realbooru** 等创作者归档与 Booru 源。
     - **本地文件库**（`core/local_core`）：散图目录 / CBZ / CBR / JXL / AVIF 无损直读。
2. **阅读器实现由 Rossi / Fushi 专责工作流承接**：
   - Rossi 专责图片/漫画阅读器本体及其阅读设置、操作绑定、渲染能力和回归验收；
   - Fushi 专责小说/EPUB 阅读器本体及其排版分页、阅读设置、进度恢复和回归验收；
   - Venire/Ptilo 只负责公开宿主组件、契约转换、来源分账、泳道路由和生命周期接入，不复制阅读器实现。具体边界与验收责任以 [ADR-0015](./0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md) 为准。
3. **Fushi 作为一等隔离模块（`flutter/modules/module_fushi`）**：
   - 完整接入为 Venire 的独立模块，挂载 Fushi 的小说/EPUB、音频、音乐、视频、有声书与 `fushi_p2p`（iroh）能力；
   - EPUB/小说直接复用 Fushi 阅读器组件；外围书架与进度气泡可使用 Venire 公共 UI，阅读设置复用 Fushi 组件。
4. **跨源两段式阅读流**：
   - Pixiv / Booru / Pawchive 作品先进入 `venire_bento_detail`（自适应 Bento 信息卡、标签、评论弹幕、相关推荐）；进入正式阅读时，图漫由 **Rossi** 承接，小说由 **Fushi** 承接。独立窗口与手机端通过 `venire_shell_ui` 原地嵌入对应组件；工作台由宿主路由到阅读泳道。
5. **旧组件退役清单**：
   - 退役 Ptilo 原 `V3 漫画阅读器` / 原生图片阅读器 → 统一归 Rossi 阅读器；
   - 退役 Ptilo 原 `NovelReaderV3` → 统一归 Fushi 小说引擎；
   - 退役 Ptilo 原 `Zipline` 插件体系 → 收口至 Rossi `rquickjs` 沙箱与 Prisma 原生 Dart 源；
   - AI 分工：超分与漫画成品页 OCR 归 Rossi；端侧轻量常驻文本/标签/标题/评论翻译（直接替换/对照切换）归统一翻译服务。
