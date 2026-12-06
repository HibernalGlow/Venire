# Venire 架构细节设计文档与 ADR 合集（v1.0 定稿）

> 状态：已通过 Grill-Me 逐项敲定（Q1–Q12）  
>
> Ptilo 后端以现行 [ADR-0018](adr/0018-ptilo-rustification-and-dual-bindings.md) 为准：Flutter → Rust 优先 FRB，Kotlin/CMP → Rust 优先 Gobley + UniFFI。下文的 Kotlin Core 方案是历史设计与过渡回退，不是新增能力的默认路径。
>
> 适用仓库：`/Users/glow/Base/Code/Freya/Venire`  
> 上游源码复用：Rossi（Breeze + mImageViewer）、Ptilo（Pixiv-Shaft + PiPixiv）、Fushi（[`hajisensai/Fushi`](https://github.com/hajisensai/Fushi)）、Prisma（[`RarDog/Prisma`](https://github.com/RarDog/Prisma)）

---

## 0. 全局设计铁律

1. **源码复用优先于 Clean-Room 重写**：全仓统一按 **GPL-3.0** 治理，凡上游或已有仓库能直接复用源码的模块，一律通过源码直连 / 子模块 / 同级软链复用，禁止为了许可证洁癖推倒重写。
2. **四层严格隔离**：`apps/`（薄分发壳）→ `packages/`（领域无关公共 UI/交互/协议包）→ `modules/`（按项目隔离的业务适配包，**严禁横向互相 `import`**）→ `upstreams/`（原始仓库只读层）。
3. **动态主入口 + 懒加载零驻留**：每个子项目在未切入或未被跨模块能力路由命中前保持 `dormant`，其底层数据库、Rust 线程池或本地 JVM Daemon 不得提前初始化，确保 16 GB 内存设备低占用运行。
4. **权威引擎单点收敛**：图漫阅读与图像增强统一归 **Rossi**；小说/EPUB/音视频/P2P 统一归 **Fushi**；Pixiv 核心与上游同步归 **Ptilo Kotlin Core**；Pawchive 与 Booru 站点优先复用 **Prisma（Flutter/Dart）** 并与 Ptilo 按需标签池互补。
5. **非画皮原则**：任何迁移模块必须通过「功能对账表（Parity Matrix）+ 自动化测试 + 实机/Golden 截图与布局比例门禁」，不得仅交付静态 UI 外壳。

---

## ADR-0001：目标平台矩阵、独立分发壳与许可证治理

- **状态**：已采纳（Q1-A、Q2-B）
- **决策**：
  1. **当前一等目标平台**：
     - `apps/unified` 与 `apps/ptilo_standalone`：**macOS + Android**（一等），Windows / Linux（二等）。
     - `apps/rossi_standalone`：完整保留 **macOS / Android / Windows / Linux / iOS / HarmonyOS NEXT**。
  2. **未来 iOS 扩展预留**：所有跨语言边界（尤其是 `PtiloCoreTransport`）必须抽象在纯 Dart 接口之后，禁止在 UI 层硬编码 `dart:io` 子进程或 Android JNI 细节，确保未来若要给 `unified` 补齐 iOS（例如改为远端/局域网 Daemon 或纯 Rust/Dart 传输层）无需改动业务 UI。
  3. **薄壳独立分发**：
     - `apps/rossi_standalone` 仅依赖 `venire_shell_ui`、公共交互包与 `module_rossi`，打包产物不含 Ptilo JVM/Daemon、Fushi 或 Prisma 依赖。
     - `apps/ptilo_standalone` 仅依赖 `venire_shell_ui`、公共交互包与 `module_ptilo`（可按需挂载 `module_prisma`）。
     - `apps/unified` 装配全部模块，支持 `--dart-define=VENIRE_ENTRY=rossi|ptilo|fushi|prisma` 与设置页动态指定默认主入口。
  4. **统一许可证治理**：Venire 根仓采用 **GPL-3.0**，允许无障碍直接复用 Ptilo、Fushi、Rossi/Breeze 与 Prisma 源码，不再为规避 GPL 进行 Clean-Room 重写。

---

## ADR-0002：Ptilo Kotlin Core 双端接入与三库分治策略

- **状态**：已采纳（Q3-A、Q4-A）
- **决策**：
  1. **Ptilo Kotlin Core 零重写双通道桥接**：
     - **Android 端**：通过 `gradle/shared-cache.gradle.kts` 使用 Gradle `includeBuild` 直接挂载 `upstreams/ptilo` 的纯核心模块（`:core:domain`、`:core:application`、`:infrastructure:pixiv-network`、`:infrastructure:booru-network`、`:infrastructure:storage`），经由 [Flutter JNIgen](https://docs.flutter.dev/interop/jnigen) 同进程直调。
     - **Desktop 端（macOS / Windows / Linux）**：复用 Ptilo 现有 `:cli` / `:core:application` 边界，封装为**按需懒启动本地 Daemon**（Unix Domain Socket / localhost JSON-RPC）。开发期复用本机 OpenJDK 21，正式分发版打包 `jlink` 精简运行时；未激活 Ptilo 模块时进程不启动（0 内存）。
  2. **共享构建缓存**：
     - Rust（Cargo）：`.cargo/config.toml` 与 `Taskfile.yml` 统一指向 `/Volumes/BOX/rossi-target`，与 Rossi 共用增量编译缓存。
     - Gradle：共用本机 APFS `~/.gradle/caches` 与 `org.gradle.configuration-cache=true`（严禁将 `GRADLE_USER_HOME` 指向 `/Volumes/BOX` macfuse）。
  3. **数据库分治 + 统一索引层（`venire_library`）**：
     - **底层引擎各管各库**：Rossi 保留既有 SQLite/ObjectBox，Ptilo 保留 Room v14（含按需标签池 5 表），Fushi 保留 Drift，Prisma 保留自身缓存库——确保任何上游 schema 升级零冲突。
     - **顶层统一索引库 `venire_library`（SQLite）**：仅记录跨源统一状态：
       - `unified_favorites`（统一收藏 / 收藏夹分组）
       - `unified_keeps`（独立本地留存 Keep，无数字评分）
       - `unified_reading_progress`（跨源漫画/小说/视频阅读进度）
       - `unified_tag_aliases`（跨 Pixiv / Booru / Pawchive / Breeze 标签映射与黑名单）
       - `workspace_bubbles_state`（全局气泡栈持久化）

---

## ADR-0003：统一图源协议（`venire_source_contracts`）、Prisma 接入与阅读器收敛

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

---

## ADR-0004：独立公共交互包与桌面/移动 UI 协同规范

- **状态**：已采纳（Q7-A、Q8-搁置、Q9-A）
- **决策**：
  1. **全部抽离为 `packages/` 独立包**，禁止从具体 `modules/*` 内部路径反向引用：
     - `packages/venire_design_system`：MD3E 主题、多套预设色板、`material_new_shapes`、弹簧动效（彻底移除 Liquid Glass / Cupertino）。
     - `packages/venire_swimlane`：从 Rossi 抽离的多泳道条带（`strip_metrics`、`60ms` 静置预备态 + `150ms` 悬停聚焦、Reader 独占不塌陷平移、首次点击直达）。
     - `packages/venire_workspace_bubbles`：从 Ptilo 抽离的全局气泡工作区（圆形画师气泡 + 方形阅读进度气泡、逐级回退栈、`IndexedStack` 保活不重载）。
     - `packages/venire_bento_detail`：从 Ptilo 抽离的零外层滚动多列 Bento 详情页、超长/超宽留白回收、居中轮播 + 缩略图条、多源评论弹幕。
     - `packages/venire_quick_review`：从 Ptilo 抽离的 `StackReviewEngine` 独立包（先服务 Ptilo 与 Prisma 发现流，**反哺 Rossi 的具体入口暂搁置**）。
     - `packages/venire_gesture_engine`：合并 Ptilo `$1 Unistroke` 单笔手势与 Rossi `operation_binding_core` JSON v2。
  2. **桌面端「全局气泡 × 多泳道」协同**：
     - 最左侧导航轨承载**跨模块全局常驻气泡**（桌面/平板嵌入左侧栏，支持悬浮/集成切换，溢出悬浮）；
     - 右侧主视口为 `venire_swimlane` 多泳道区，点击左侧任意模块气泡即在泳道区切回对应保活上下文。
  3. **移动端交互**：底栏 + 可拖拽边缘气泡把手 + 居中悬浮详情，保护系统状态栏上滑不被强制隐藏，顶部搜索栏/工具条占比 `< 50%`。
  4. **键位与手势裁决**：桌面端**右键短按透传右键菜单，拖动超阈值触发 `$1 Unistroke` 单笔手势**，并将单笔手势作为一类标准触发器统一纳入 `operation_binding_core` JSON v2（区分全局与阅读器两套上下文）。

---

## ADR-0005：Upstreams 挂载治理与多端云同步主干

- **状态**：已采纳（Q10-A、Q11-A）
- **决策**：
  1. **同级仓库 + 软链零拷贝**：
     - 所有上游仓库统一 clone 至 `/Users/glow/Base/Code/Freya/` 同级目录（`rossi`、`Ptilo`、`Fushi`、`Prisma`），通过 `task link:siblings` 软链到 `Venire/upstreams/`；
     - `upstreams/*` 默认列入 `.gitignore`，保持各自独立 git 历史与上游同步脚本（`git submodule update --remote` 等）零冲突。
  2. **统一云同步主干**：
     - **冷备与跨网同步**：WebDAV / S3（含 path-style 开关），以统一压缩快照同步 `venire_library`、账号凭证（脱敏加密）、标签池、手势与阅读进度；
     - **多设备局域网 / 端到端直连同步**：直接复用 Fushi 的 `fushi_p2p`（Rust `iroh`）独立子包，免中转服务器完成 macOS ↔ Android 实时状态同步。

---

## ADR-0006：Parity Matrix 与截图/自动化验收门禁

- **状态**：已采纳（Q12）
- **门禁执行铁律**：任何功能迁移必须同时通过「核心引擎/逻辑测试 + UI Golden/实机截图对齐 + 布局比例门禁」，否则不得标记完成。

### Gate 1：Rossi 阅读器 + Breeze 插件体系（首期优先）
- [ ] `upstreams/rossi` 的 Rust `windcore` 通过 `/Volumes/BOX/rossi-target` 在 `Venire` 内增量编译通过。
- [ ] 上游 Breeze `.js` / `.cjs` / `.br` 插件在 `rquickjs` 沙箱内完成：列表拉取、聚合搜索、标签排除、章节详情、图片反混淆解码与缓存落盘实测。
- [ ] Rossi 6 种阅读模式、每本独立覆写、本地 CBZ/CBR/JXL/AVIF 直读、Apple M4 Metal 零拷贝呈现、成品页 OCR 翻译回归全绿。
- [ ] `venire_swimlane` 继承 Rossi 原有 `strip_metrics_check`、`dwell_check`、`swimlane_runtime_test`、`lane_rebuild_budget_test` 全绿。
- [ ] `apps/rossi_standalone` 独立出包启动正常，且产物不混入 Ptilo/Fushi/Prisma 原生依赖。

### Gate 2：Prisma（Pawchive + Booru）接入与跨源打通
- [ ] `upstreams/prisma` 的 Pawchive、Danbooru、Gelbooru、e621、Rule34、Realbooru、Kemono/Coomer 源适配器接入 `venire_source_contracts`。
- [ ] Prisma 作品通过 `venire_bento_detail` 展示，并可一键/上滑移交 Rossi 阅读器全屏无损浏览与超分/OCR。

### Gate 3：Ptilo 全功能与 UI 细节 1:1 对齐（分批验收，绝不画皮）
- [ ] **P0 核心闭环**：Android JNIgen + Desktop 懒启动 JVM Daemon 跑通 Pixiv 登录/Cookie 复用、发现流、搜索（含 12 维榜单与本地镜像）、收藏/本地留存（Keep）分离、断点续传下载队列。
- [ ] **P1 交互与 UI 对齐（截图 + 比例门禁）**：
  - 发现瀑布流（4 种画师状态、收藏/屏蔽标签高亮、多图轮播指定页直达详情）；
  - `venire_workspace_bubbles`（左侧栏嵌入/悬浮切换、逐级回退栈、切换保活不重载）；
  - `venire_bento_detail`（竖屏 3 列侧翼 / 中屏浮卡 / 超宽底部 Bento、无外层滚动、居中轮播无多余左下圆点、无悬停弹跳、评论弹幕过滤与预览）；
  - `venire_quick_review`（`StackReviewEngine` 三态空间动画、下拉隐藏/上滑显示顶栏、点击标已看）；
  - 双端视口 Golden 截图对比 + 布局比例门禁脚本（移动端顶部搜索区 `< 50%`、状态栏保护）。
- [ ] **P2 进阶能力**：按需标签池 5 表查询与 CLI/MCP 互通、端侧常驻翻译（直接替换/对照切换）、`venire_gesture_engine` 录制与同步。

### Gate 4：Fushi 独立子包与统一同步闭环
- [ ] 仅挂载 `fushi_audio`、`fushi_music`、`fushi_p2p`、`fushi_engine` 与小说阅读引擎，验证零 `liquid_glass_widgets` 与零根 `AppModel` 污染。
- [ ] WebDAV/S3 冷备 + `fushi_p2p` (iroh) 双通道同步 `venire_library` 跑通端到端测试。

---

## 附录：后续仓库落盘路径建议

将本文件内容拆分放入 `/Users/glow/Base/Code/Freya/Venire/docs/`：
- `docs/adr/0001-platform-distribution-license.md`
- `docs/adr/0002-ptilo-core-bridge-and-storage.md`
- `docs/adr/0003-source-contracts-prisma-and-engines.md`
- `docs/adr/0004-shared-ui-packages-and-interaction.md`
- `docs/adr/0005-upstreams-and-sync.md`
- `docs/adr/0006-parity-and-verification-gates.md`
