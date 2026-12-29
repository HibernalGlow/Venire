# NSH Reader 技术路线决策：Rust `nsh-gpu` 视口 + TSX Rossi 顶栏/底栏，以 Rosier 性能为硬门槛

- **状态**: 提议（2026-12-29），实现前由 NSH-82 基线与 NSH-84 门禁 G1–G4 实测确认后转为「已采纳」
- **适用范围**: NSH 版 Ptilo / Rossi 的图片与漫画阅读器（点图进入的 Reader），覆盖 macOS（AppKit 后端）与 Android；Web / 无 GPU 设备只保留降级路径
- **取代**: `NSH-61` 中「纯 NSH TSX 实现 Reader」、`NSH-70` #2 中「主画面用多层 `<Image>` 合成」的路线；`NSH-71` 中 Reader 相关验收由 `NSH-87` 接管
- **关联任务**: NSH-81（总控）、NSH-82 … NSH-87
- **参考上游**: `vendor/rossi/vendor/rosier`（`nao1215/rosier` @ `8ff696f9`，`v0.23.0`，只读子模块，零本地修改）

## 1. 问题

用户目标：在 NSH 版 Ptilo 里点击图片进入 Reader，功能全部迁移自 Rossi `ComicReadPage`，顶栏与底栏外观保持 Rossi 原样，**性能绝对优先**，不能比 Rosier 慢，最好更快。

Rosier 快的原因在渲染链路的每一段：按视口分辨率解码、8K 封顶后再走局部裁剪（`viewer.rs::full_picture` / `update_detail`）、`detail_busy` + `detail_again` 合并连续请求、翻页许可与预取（`turn.rs` / `turns.rs`）、可取消的线程池（`thumbpool.rs` / `queue.rs`）、显式内存预算（`thumbcache.rs`）、GPUI 直接把解码结果作为纹理绘制，交互帧不经过脚本层。

## 2. 选项对比

| 方案 | 画面绘制 | 结论 |
| :--- | :--- | :--- |
| A. 纯 TSX：`<Image>` / `Scroll` 多层叠放 | NSH 运行时的图片管线负责解码和上传 | **否决**。解码器、取消、内存预算和局部裁剪都不在我们手里；60 MP AVIF 只能整图交给运行时；缩放、平移、翻页的每帧回调都会经过 JS。达不到 Rosier 的链路形态。 |
| B. 整个 Reader 用 GPUI 写，嵌入 NSH | GPUI | **否决**。NSH 在 macOS 默认走 AppKit 后端；NSH 0.10.1 GPUI 后端的 `MountItem::GpuView` 为空实现（见 `nsh/hosts/desktop-gpui/README.md`）；Android 无法承载 GPUI。顶栏/底栏还得再写一遍。 |
| C. **混合：Rust `nsh-gpu` 渲染器负责视口，TSX 负责上层控件** | `gpuView("venire-reader/viewport")` 在独立渲染线程用 wgpu 绘制，TSX 子节点叠在上面 | **采纳**。NSH 0.11.1 的 `gpuView` 官方支持：渲染器在自己的线程按需每帧绘制，props 中的数值和颜色可以是动画值，不经 JS 直达渲染器。`nsh/spikes/reader-gpu` 已在 macOS 用真实 CBZ 跑通「Wulfperl 解码 → wgpu 纹理 → TSX 外框」。 |

## 3. 决策

**2026-12-30 用户确认的原像素约束，优先于旧卡的视口适配默认值。** 首次打开和重置均按 1:1 显示，一个源像素对应一个物理像素。保留全部图像，超出视口时可平移到四角。禁止默认裁边、放大小图、降低清晰度或将低清占位作为就绪画面。分块上传不得丢失像素，Retina 和 Android 需验证设备像素比、整数像素对齐和纹理接缝。用户主动适配或缩放后，按实际物理显示尺寸取样，源尺寸为上限。

1. **视口层用 Rust**：页面合成、单页/双页/条漫纵向滚动、缩放平移、翻页过渡、局部高清覆盖层、放大镜、纹理图集防串色，全部在 `nsh-gpu` 渲染器中完成。
2. **Rosier GPUI 前端只复用逻辑，不复用视图树**：GPUI 的 `Element` / `div` / `Window` 代码无法在 NSH 中运行。复用的是 `viewer.rs`、`viewer/pages.rs`、`viewer/column.rs`、`viewer/loupe.rs`、`viewer/crisp.rs`、`turn.rs`、`turns.rs`、`resize.rs`、`ui_split.rs::pane_layers` 里的算法、状态机和常量。按 `rosier_sources.json` 白名单抽取的方式移植到框架无关的 `rossi-reader-engine`（零 `nsh-core` / `gpui` / `frb` 依赖），渲染器只是薄适配层。
3. **控件层用 TSX**：Rossi 顶栏、底栏、菜单、设置面板、详情侧栏作为 `gpuView` 的子节点叠放，沿用 `nsh/packages/reader-kit/src/rossi/` 已有的栏组件与 `nsh-m3 0.3.3`，不手写平行的通用 M3 组件。
4. **热路径零 JS**：翻页、缩放、平移、滚动、预取、解码完成通知期间，帧循环不得进入 JS。TSX 只发高层意图（如 `goTo(page)`、`setMode`），渲染器上报低频事件（页码变化、加载状态）。字节和像素只通过句柄与资源 ID 传递，禁止 JSON 搬运。
5. **业务状态走 Crux**：阅读进度、模式、设置、书签由 `core/venire_state_core` 管理，TSX 不另建状态仓库（遵循 ADR-0028 与 AGENTS.md）。
6. **降级路径**：Web 或无 GPU 设备沿用现有 TSX `RossiReaderSurface`，不承担性能指标。

## 4. 性能红线

性能红线由 NSH-82 / NSH-87 执行：完整渲染链路（输入 → 读档 → 解码 → 缩放 → 上传 → 呈现）**每个操作都不得慢于 Rosier**。判定规则、数据集与共享结果目录见 NSH-82。任何实现 PR 都必须附 NSH-82 harness 的对比报告，出现回归即不合入。

## 5. 必须先验证的门禁（未验证前本决策保持「提议」）

- **G1**：`gpuView` 渲染器在 NSH 0.11.1 的 macOS AppKit 与 Android 后端均可运行，帧回调与 `present` 时间可观测。
- **G2**：缩放、平移、滚动可以通过原生手势或动画值直达渲染器，不经过 JS。若做不到，需评估 `nsh-gpu` 的输入 API 或给上游提补丁，并记录在 OpenSpec / 本文件。
- **G3**：纹理上传支持暂存缓冲环与分块，60 MP 页面不会在渲染线程单帧卡顿。
- **G4**：Rosier 参考版能在本机读取测试包 `艾西-刻晴.zip`（AVIF 依赖 libmpv）。
