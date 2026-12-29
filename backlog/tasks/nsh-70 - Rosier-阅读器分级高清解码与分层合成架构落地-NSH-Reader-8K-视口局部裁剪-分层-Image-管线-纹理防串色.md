---
id: NSH-70
title: Rosier 阅读器分级高清解码与分层合成架构落地 NSH Reader（8K 视口局部裁剪 + 分层 Image 管线 + 纹理防串色）
status: To Do
assignee: []
created_date: '2026-12-28 16:20'
updated_date: '2026-12-28 16:20'
labels:
  - nsh
  - rossi
  - rosier
  - reader
  - performance
  - p0
dependencies:
  - NSH-61
  - NSH-69
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于对 `vendor/rossi/vendor/rosier`（`v0.23.0`）源码 `src/viewer.rs`、`src/viewer/crisp.rs`、`src/ui_split.rs` 与 `src/ui.rs` 的逐行核验，将 Rosier 阅读器的高性能图像分层与按需高清管线映射到 NSH TSX + Rust `nshm`（保留 Rossi 顶栏/底栏 UI，不内嵌原生 GPUI 界面代码）：

1. **严格区分两种高清管线（源码核验结论）**：
   - **放大视口局部高清裁剪（源自 `viewer.rs::full_picture` + `update_detail`）**：常规打开仅按视口分辨率解码；缩放超出当前解码分辨率时先升档至 `WHOLE_MAX`（8K），超过 8K 或放大看超大图（如 1 亿像素/超高清漫画）时仅解码一次全尺寸缓冲，随后按归一化可见区域 `n = [x0, y0, x1, y1]` 裁剪出屏幕分辨率局部图（`resize::cut`），通过 `detail_busy` + `detail_again` 合并连续拖拽/缩放请求，始终只渲染最新视口。
   - **小图锐化放大 / 漫画线条 2x 增强（源自 `viewer/crisp.rs`，可选开关）**：当显示尺寸 > 源图 `1.05x` 时在后台生成高质量放大图（含 256 MB 像素预算 `MOST = 64_000_000` 与原子 `stop` 取消标志），避免与局部高清裁剪职责混淆。
2. **声明式分层合成与 Canvas 职责剥离（源自 `ui_split.rs::pane_layers`）**：
   - NSH Reader 主画面采用 `<View>` + 多层 `<Image>` 叠层（底图/渐变旧帧 -> 当前页/锐化层 -> 缩放局部高清覆盖层 `(ox + n[0]*dw, oy + n[1]*dh)`），**禁止使用 NSH `<Canvas>`（GPUI Backend 下经 `tiny-skia` 栅格化再上传）承载主图像呈现**。
   - NSH `<Canvas>` 仅用于直方图、过曝/欠曝裁切提示、选区标注与辅助 HUD。
3. **GPUI Backend 纹理图集边缘防串色验证（源自 `ui.rs::media` & `ui_browse.rs::tile`）**：
   - 验证 NSH GPUI Backend（`gpui-fast 0.1.x`）在缩放图片与缩略图卡片边缘是否出现纹理图集邻接串色；如复现，按 `pad = ceil(shown / (2 * (n - 1))).max(1)`（或卡片 2 px overscan + `overflow: hidden`）在 Reader / Gallery 图片容器层统一封装防串色。
4. **格式与视频边界**：AVIF/JXL 继续走 `wulfperl` 的 `dav1d` + `jxl-rs-mt` 管线；视频不在本任务移植 `libmpv`，保持分类 `Unsupported` 由宿主播放器处理。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在 `rosier_backend` / `wulfperl` + `nshm` 实现分级高清解码接口（视口首帧 -> 放大重解码 -> 归一化视口 `update_detail` 局部裁剪与 `detail_busy`/`detail_again` 合并取消）。
- [ ] #2 NSH Reader 采用多层 `<Image>` 合成主画面与局部高清覆盖层，主图零 `<Canvas>` 栅格化路径；直方图/标注等辅助层独立走 `<Canvas>`。
- [ ] #3 完成 NSH GPUI Backend（桌面）与 Android 端纹理边缘防串色实测验证，超高清图缩放到 200%–400% 无整图卡顿与边缘色边。
- [ ] #4 `nsh check --offline` 零报错，配套 Rust 与 TSX 单元/交互测试通过。
<!-- AC:END -->


> **2026-12-29 路线更新**：Reader 改为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，以 Rosier 性能为硬门槛，见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 NSH-81（总控）… NSH-87。本卡与之冲突的条目（纯 TSX 实现 / 多层 `<Image>` 主画面）以新卡为准，其余内容已并入 NSH-83 / NSH-84 / NSH-85 / NSH-87。
