# Venire 架构决策记录（ADR）索引

所有重大架构调整均在此留档，作为后续迁移、上游同步与门禁验收的唯一权威口径。

| 编号 | 标题 | 核心结论 | 状态 |
| :--- | :--- | :--- | :--- |
| [ADR-0001](./0001-platform-distribution-license.md) | 平台矩阵、薄壳独立分发与许可证治理 | `unified` 主打 macOS+Android；独立 Rossi/Ptilo 由子模块分发；全仓 GPL-3.0，源码复用优先 | 已采纳（ADR-0021 修订） |
| [ADR-0002](./0002-core-flutter-separation-and-rust-first.md) | Core 与 Flutter 物理分离、Rust-First 与缓存/存储策略 | `core/`（纯 Rust）与 `flutter/` 严格分离；Rust-First 迁移；共享 `/Volumes/BOX/rossi-target` 与 APFS `~/.gradle`；引擎分库 + `venire_library` 统一索引 | 已采纳 |
| [ADR-0003](./0003-per-module-vendor-and-upstream-sync.md) | Vendor Git Submodule 治理、独立 `venire` 分支隔离与上游双向反补 | `vendor/rossi` 与 `vendor/ptilo` 均为真实 git submodule 且各自工作在 `venire` 分支，互不撞车并支持随时 merge/cherry-pick 反补原仓库 | 已采纳（2026-12-06 修订） |
| [ADR-0004](./0004-source-contracts-prisma-and-engines.md) | 统一图源协议、Prisma/Fushi 接入与权威引擎收敛 | 四路图源统一进 `venire_source_contracts`；图漫归 Rossi、小说/媒体/P2P 归 Fushi；Prisma 外站运行时由 ADR-0032 修订为 Ptilo Rust | 已采纳（部分条款由 ADR-0032 修订） |
| [ADR-0005](./0005-shared-ui-packages-and-fushi-md3e.md) | 独立公共 UI 包、复用 Fushi MD3E 主题形状与交互协同 | 复用 Fushi 的 MD3E 主题/颜色/形状系统（剔除 Liquid Glass）；泳道/气泡/便当/回顾/手势全部抽成独立包 | 已采纳 |
| [ADR-0006](./0006-parity-and-verification-gates.md) | 四道功能对齐与截图/自动化验收门禁 | 拒绝画皮：覆盖 Rossi+Breeze、Prisma、Ptilo P0–P2（含 Golden/实机截图与比例门禁）、Fushi+同步闭环 | 已采纳 |
| [ADR-0007](./0007-unified-widget-board-and-fushi-scope.md) | 统一小组件体系与 Fushi 复用边界修订 | 以 Rossi `board_layout` 为底座融合 Ptilo `sizeClass`/`supportedSpans`/`accentRole`；Fushi 暂只复用不改动且不设独立 UI/入口 | 已采纳 |
| [ADR-0008](./0008-pluggable-design-system-themes.md) | 可插拔高级主题体系（`VenireThemePack`） | MD3E 作为默认高级主题包深入接管形状/动效/表面令牌，同时通过 `ThemeExtension` 为未来其他风格主题留出插拔空间 | 已采纳 |
| [ADR-0009](./0009-three-mode-sidebar-fushi-and-spring-motion.md) | 三形态侧栏（融合 Fushi Expressive 侧栏）与物理弹簧动效引擎 | 侧栏支持 `fushiExpressiveRail`/`floatingIslands`/`classicRail` 三形态热切换；落地 `SpringSimulation` 物理弹簧引擎与 `IndexedStack` 保活 | 已采纳 |
| [ADR-0010](./0010-cross-platform-direct-network-rhttp-and-fallback.md) | 跨平台免代理直连多通道架构 | 主通道采用 Rust `rhttp`（DoH + ECH + SNI Bypass 兼容模式，借鉴 PixEz-Flutter）；保留原版 Ptilo JVM Conscrypt/Cronet 作为可选回退 | 已采纳 |
| [ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md) | Ptilo 后端纯血 Kotlin（CMP 兼容）与前端 1:1 Flutter 复刻边界 | 历史基线：后端曾要求全部纯血 Kotlin（KMP/CMP 兼容），经 `core_jvm/ptilo_bridge` + `bridges/ptilo_jvm` 暴露；该后端条款已被 ADR-0018 修订为 Rust 单一真源 + 渐进切流，前端 1:1 复刻边界仍有效 | 已被 ADR-0018 修订 |
| [ADR-0012](./0012-behavioral-ui-parity-infrastructure.md) | Behavioral UI Parity 动态验证基础设施与 Prisma 入口收口 | 以 `ParityTrace` 四层轨迹 + 虚拟时钟采样验证交互行为等价；外站能力融入 Ptilo，运行时架构见 ADR-0032 | 已采纳 |
| [ADR-0013](./0013-unified-app-icon-and-brand-assets.md) | 统一应用图标单一来源与 MD3 Expressive 品牌资产导出 | 拱门 + 三个迎面形体，取自庄方宜色板；SVG 为唯一来源，导出脚本只写平台工程与 `branding/`，严禁写入共享的 `asset/` 链接 | 已采纳 |
| [ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md) | Ptilo 桥接协议 `event` 推流帧与 Android 单入口 `MethodChannel` 收口 | NDJSON 协议升至 v1.1 新增 `event` 推流帧（下载进度/收藏/留存变更主动推送，省掉前端轮询）；Android 正式以单入口 `MethodChannel` + `EventChannel` 复用 `PtiloBridgeDispatcher` 取代 JNIgen | 已采纳 |
| [ADR-0015](./0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md) | 阅读器组件原地复用、Rossi/Fushi 专责交付、`ReaderSessionDelegate` 历史/收藏隔离与泳道容器宽度响应式 | 确立阅读器本体由 Rossi/Fushi 专责工作流实现与验收；Venire/Ptilo 只负责宿主接入、契约、来源分账、泳道路由与生命周期 | 已采纳 |
| [ADR-0016](./0016-library-first-flutter-ui.md) | Flutter UI 库优先，禁止手搓标准控件 | 公共组件 → 已采用的 UI 库 → Flutter SDK；标准控件、形变和状态动画优先复用，缺口须记录并验证；设置页复用 `venire_settings_kit` 的聚焦折叠 / 横向模式切换 / 预览直接编辑（原地优先，放不下或画面中不出现才引线） | 已采纳 |
| [ADR-0017](./0017-composable-rust-cli-architecture.md) | Venire Rust 可组合 CLI 架构（Composable CLI Host + CommandDescriptor 单一真源） | 独立 `cli/` Workspace；`CommandDescriptor` 统一驱动 Clap 4 / MCP / JSON-RPC；`venire` 宿主与 `rossi` 独立入口共享同一套 `CliModule`、能力接口与惰性 `RuntimeContext` | 已采纳 |
| [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md) | Ptilo 后端渐进锈化、双绑定（FRB + Gobley/UniFFI）与 Room 原地接管架构 | 修订 ADR-0011/0017：以 `vendor/ptilo/rust/`（软链 `core/ptilo_rust`）为新单一真源，Flutter 走 FRB 2.12.0、CMP 走 Gobley+UniFFI，按 M0–M4 渐进切流并原地接管 Room 3 SQLite | 已采纳 |
| [ADR-0019](./0019-freya-storage-and-breeze-compatibility.md) | Freya 公共数据根与 Breeze 只读兼容 | 确立 Breeze 只读共读、单写入权与不自动选边覆盖的边界；目录布局与平台根已由 ADR-0023 修订为 `.freya/` | 已被 ADR-0023 修订 |
| [ADR-0020](./0020-ptilo-native-source-and-rust-download-transport.md) | Ptilo 作为 Rossi 原生内嵌源、统一虚拟书模型与框架无关 Rust 下载传输架构 | 框架无关纯 Rust 契约（`venire_source_core`）；Ptilo 注册为 Rossi 原生源绕过 QuickJS；Transport 归 Ptilo、Sink/目录归 Rossi 单份落盘，支持 APFS `clonefile` 零拷贝模板导出 | 已采纳 |
| [ADR-0021](./0021-retire-standalone-app-shells.md) | 移除 `rossi_standalone` / `ptilo_standalone` 并行壳，收敛至 `vendor/` 单一真源 | 安全删除两个 standalone 目录；Rossi 独立与内嵌统一以 `vendor/rossi`（`venire` 分支，加入根 Pub Workspace）为唯一真源；Ptilo 独立版直跑 `vendor/ptilo` CMP，Flutter 版留由 `unified` 装配 | 已采纳 |
| [ADR-0022](./0022-prism-rossi-base-and-multi-style-dock.md) | 以 `prism_ui` + Rossi 修改版为 UI 底座，多风格底栏与小组件体系收敛 | 底座 = FlClash `prism_ui` 零拷贝（2026-12-07 修订：全量接入 FlClash 物理动效/拖拽开关等控件，并引入 `VenireMotionTier` 四级按需加载动效等级系统）+ CalmUI 移植改造；形状/弹簧真源 `VenireShapes`/`VenireMotion`；进度加载统一 M3E；底栏 `VenireDockStyle` 六风格；设置层留 rossi；Rossi grid 渲染层进 `venire_widget_grid`；Ptilo 预览舞台/masonry/bento 反向上提 | 已采纳（2026-12-07 修订） |
| [ADR-0023](./0023-freya-dotdir-project-isolated-storage.md) | Freya 统一 `.freya/` 隐藏数据根、子项目隔离架构与版本触发自动迁移 | 统一 `.freya/` 根与 `system/`、`shared/`、`projects/{rossi,ptilo,venire}`、`cache/`、`logs/` 分层；三层模型归属；解耦 `manifest.json`；`core/freya_core` 单一真源与 DB 版本触发自动迁移；Android `/storage/emulated/0/.freya/` 与 iOS App Group 适配 | 已采纳 |
| [ADR-0024](./0024-fushi-novel-reader-deep-integration.md) | Fushi 小说阅读器深度接入、跨模块契约与气泡共生规范 | 扩展 `OpenNovelRequest` 支持 Rust 缓存插图解析、Pixiv 语法（Ruby/跳页/链接）、系列上下章、TXT 导出与 `reserveTopTrailingSpace` 防气泡重叠；`VenireNovelReaderHost.prewarm` + 微任务零帧初始化；Ptilo 全量会话委托与阅读进度持久化 | 已采纳 |
| [ADR-0025](./0025-novel-reader-rust-core-and-fushi-replacement.md) | 小说阅读器 Rust Core 与 Fushi 阅读器替换 | 新建 `core/venire_novel_core`，以 UTF-16 源偏移为位置真源，替换 Fushi Widget 内的解析/分页/进度逻辑 | 提议 |
| [ADR-0026](./0026-ptilo-multi-source-artist-workspace.md) | Ptilo 多站混合画师工作区 | Rust `ArtistIdentity` + `SourceHandle` 统一画师身份；`artist.works` 混合流（复合游标/去重/故障隔离）；来源多选+双击聚焦、按能力显示 Tab、内联搜索/排序/只看收藏/跳页；M1–M5 渐进落地 | 提议 |
| [ADR-0027](./0027-content-first-spatial-widget-spec.md) | Venire 内容优先空间化小组件规范 | 三层解耦（Content Surface / Interaction Overlay / Contextual Inspector）；去强制顶栏与 M3E 双轨异形小组件；跨框架 `VenireWidgetPlacement` v2 契约（含 `presentation` 与未知字段无损保留） | 已采纳（ADR-0029 修订） |
| [ADR-0028](./0028-crux-framework-agnostic-rust-state-core.md) | 基于 Crux 的框架无关 Rust 状态管理核心（`venire_state_core`） | 新建零 UI/零 FRB/零 UniFFI 的纯 Rust `core/venire_state_core`（`crux_core 0.20+`）；Rust 侧 `EffectMiddleware` 消费重副作用；单调 `revision` 快照与 50–100ms 进度节流；Flutter/CMP/CLI 薄壳渐进切流 | 已采纳 |
| [ADR-0029](./0029-composable-settings-widgets-and-activity.md) | 可拼装设置条目、真实组件锚点与本机设置活动统计 | `VenireSettingEntry` 单一真源 + `VenireSettingAnchor` 零开销真实组件锚点 + 实时预览三档宽度 + `setting:<id>` / `settings:{recent,frequent}` 小组件化 + Rust 本机修改次数统计（不同步） | 已采纳 |
| [ADR-0030](./0030-ptilo-multi-site-tag-dictionary-and-agent-bookmarks.md) | Ptilo 多站点标签词典三层架构与 Agent 收藏管理 Core | `ptilo-dictionary` 三层隔离存储、五概念模型、零信任导入回滚、在线沉淀边界、跨站收藏单一真源与 `Plan -> Apply` 安全执行引擎（MCP 暂不维护） | 已采纳 |
| [ADR-0031](./0031-unified-rust-go-native-plugin-host.md) | Rutis Rust 宿主与单 Go Hub 的跨平台原生插件架构 | 保留独立 Rust 宿主和 FRB 边界。Go Hub 暂停构建，根级 xsh 子模块已移除。 | 2026-12-16 移除 xsh 子模块，保留实机和发布门禁 |
| [ADR-0032](./0032-prisma-external-sites-through-ptilo-rust.md) | 外部站点后端收敛至 Ptilo Rust | 外站运行时走 Ptilo Rust/FRB 与共享来源契约；保留 Pawchive 账号、创作者及同步 UI；只在替代通过验证后移除 Prisma app/workspace 依赖 | 已采纳 |
