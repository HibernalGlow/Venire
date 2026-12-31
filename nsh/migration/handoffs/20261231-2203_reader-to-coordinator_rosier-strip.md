---
id: 20261231-2203_reader-to-coordinator_rosier-strip
from: reader
to: coordinator
task: NSH-85
type: handoff
status: open
created: 2026-12-31 22:03
---

## 缩略图生成与全局设置

补充 21:29 的交接记录，涉及 BUGFIX、INTEGRATION、BEHAVIOR 和 VISUAL。核对 backlog 的 doc-3、doc-5、venire.DESIGN 及 Rossi 原版底栏和总览。保留原有主题、控件、卡片和页码结构，按全局偏好支持原图比例。未改共享规范或设计契约。

- 底栏、滑动预览和总览复用详情图及 Breeze 解析器。单章且可核对页数时跳过独立封面。桌面点网格页码、手机从进度区上滑打开同一总览。
- venire-reader/src/preview_rosier.rs 使用 RosierMediaBackend 和 generate_thumbnail_routed。已解码的当前页直接缩放，静态 AVIF 复用阅读器平面缩放，索引不匹配时读取原阅读器定位的页。旧 mImageViewer CatalogDb 不参与。
- GPUI 通过 hosts/thumbnail_component.rs 显示内存 BGRA。会话缓存上限调整到 60 项，长边 320，位图最多 23.44 MiB，不含 GPU 与挂载中的副本。其他宿主保留临时 PNG 传递。缺图重试一次，回收取消订阅。
- Breeze 读写全局 readSetting.showThumbnailStrip 和对应 settingUpdatedAt，读取 thumbnailStripOriginalAspectRatio。明确关闭时保持关闭。NSH 缺字段默认开，与 Flutter 缺省 false 有差异。

## 实测与剩余范围

- Rust reader_preview 在 image-viewport 和默认特性各 6 项，core 4 项，Breeze shared_rossi 2 项通过。临时目录三次独立进程验证关闭、开启、重读。覆盖真实 CBZ、无后缀 WebP 的 Breeze 解析与内存像素、损坏图回退、61 页淘汰与重载、关闭释放。
- Bun 11 个文件 106 项通过。Reader 定向类型检查通过，全工作台仍有 188 条 TS 报错。NSH 编译生成 bundle，模拟回调验证图片替换、比例、重试、过期事件和卸载，另测两种尺寸总览入口和选页。with-full 宿主已编译，核对启动缓存与组件注册。需新进程加载。
- 纯 CPU reader_turn 以 demo.cbz 两页 PNG 循环构造 55 页，缩略图中位 179 微秒，P95 834 微秒，整组缓存再读 11 微秒。不可外推到真实站点或大图。
- 受桌面隔离约束未启动 GUI。原站 55 页、实际绘制、手势冲突、截图和 GPU 帧耗时待验。reader-feature-ledger 实测 VERIFIED 0 / 105。请保留 PARTIAL，暂不归档。
