# ADR-0006：Parity Matrix 与截图/自动化验收门禁

- **状态**：已采纳（2026-12-03）
- **核心原则**：任何模块迁移必须通过「核心引擎真跑 + 功能对账表 + Golden/实机截图对齐 + 布局比例门禁」，绝不允许只复刻 UI 外壳。

## 四道验收门禁

### Gate 1：Rossi 阅读器 + 上游 Breeze 插件体系 + 泳道核心
- [ ] `core/` Rust Workspace 复用 `/Volumes/BOX/rossi-target` 与 `/Volumes/BOX/rossi-target/native-assets-hook` 增量编译通过。
- [ ] 上游 Breeze `.js` / `.cjs` / `.br` 插件在 `rquickjs` 沙箱内实测跑通：列表拉取、聚合搜索、标签排除、章节详情、图片反混淆解码与缓存落盘。
- [ ] Rossi 6 种阅读模式、每本独立覆写、本地 CBZ/CBR/JXL/AVIF 直读、Apple M4 Metal 零拷贝呈现与成品页 OCR 回归全绿。
- [ ] `venire_swimlane` 继承并跑通 `strip_metrics_check`、`dwell_check`、`lane_focus_check`、`reveal_zones_check` 及 Widget 焦点/重建预算测试。
- [ ] `flutter/apps/rossi_standalone` 独立出包启动正常，不混入其他模块原生库。

### Gate 2：Prisma（Pawchive + Booru）接入与跨源打通
- [ ] `vendor/prisma` 作为独立上游挂载至 `flutter/modules/module_prisma`，接入 `venire_source_contracts`（Pawchive、Danbooru、Gelbooru、e621、Rule34、Realbooru、Kemono/Coomer）。
- [ ] Prisma 作品经 `venire_bento_detail` 展示，并可一键/上滑移交 Rossi 阅读器全屏无损浏览与超分/OCR。

### Gate 3：Ptilo 全功能与 UI 细节 1:1 对齐（分批验收 + 强制截图并排对比）
- [ ] **P0 核心闭环**：Android 单入口通道（ADR-0014 `MethodChannel` + `EventChannel`）+ Desktop 懒启动 JVM Daemon 跑通 Pixiv 登录/Cookie 复用、发现流、搜索（12 维榜单 + 本地镜像）、收藏/本地留存（Keep）分离、断点续传下载队列、WebDAV/GitHub/ZIP 同步备份。
- [ ] **P1 UI 与交互对齐（强制截图对比 + 比例门禁）**：发现瀑布流（4 种画师状态、多图指定页直达）、设置中心（Bento 视觉首页 + 17 分区详情页）、我的页面（9 枚 Bento 小组件）、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`（`StackReviewEngine` 三态）；**所有 UI 项升为 `VERIFIED` 前必须按 [VISUAL_SCREENSHOT_PARITY_GUIDE.md](../VISUAL_SCREENSHOT_PARITY_GUIDE.md) 产出原版 Ptilo CMP 与 Venire Flutter 并排截图（`screenshot_evidence.baseline` + `screenshot_evidence.venire`）及 6 维视觉对账单（`parity_evidence`）**，并由 `task verify:migration` 机械门禁强制检查。
- [ ] **P2 进阶能力**：按需标签池 5 表查询与 CLI/MCP 互通、端侧常驻翻译（直接替换/对照切换）、`venire_gesture_engine` 录制与同步。

### Gate 4：Fushi 模块、MD3E 主题复用与统一同步闭环
- [ ] `venire_design_system` 完成对 `vendor/fushi` MD3E 主题/颜色/形状系统的提取与复用，且静态扫描确认零 `liquid_glass_widgets` 与零 `cupertino_ui` 残留。
- [ ] `flutter/modules/module_fushi` 独立跑通小说/EPUB、音频、音乐、视频与 `fushi_p2p`（iroh），并与 WebDAV/S3 一起完成 `venire_library` 跨设备同步测试。
