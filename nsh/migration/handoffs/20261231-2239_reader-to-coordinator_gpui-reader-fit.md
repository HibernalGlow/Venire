---
id: 20261231-2239_reader-to-coordinator_gpui-reader-fit
from: reader
to: coordinator
task: NSH-85
type: handoff
status: open
created: 2026-12-31 22:39
---

## GPUI 阅读器适应模式修复

BUGFIX，涉及 rossi-47 和 NSH-106。按现有 Reader 原像素决策保留首次打开、重置为物理 1:1。没有改动第三方仓库、长期规格、venire.DESIGN 或共享账本。Reader 功能账本 VERIFIED 0 / 105，保持 PARTIAL。

用户截图中菜单和副标题均显示适应，正文被裁切。旧 GPUI 图片请求未携带适应模式，Rosier 帧采样、增强门控和正文绘制固定使用 contain。同一页切换模式且倍率不变时，宿主会把请求当作重复请求。上一轮 CPU 翻页测速没有检查页面布局和绘制。

- reader-kit 的 RossiNativeReader、rossi_pixel_layout、rossi_native_session 按每页实际容器、源图像素、旋转及设备倍率确定显示范围。原图、增强和备用 Image 共用同一位置。适应模式未放大时保持居中，切换模式重置平移和缩放。
- venire-reader 的 reader_core、image_fit、sr_images、archive_frames 对照同一个 ReaderViewModel 生成 Rosier 视口。旋转四分之一圈时交换视口轴及宽高适配。archive_tiles 和 hosts/archive_component.rs 在后台分块、转换 BGRA 和旋转，绘制时跳过裁剪区外的块。原像素的窗口缩放复用相同纹理，适应模式前取上限仍为 32 MiB。原像素借用 Rosier 全图预算的一半，桌面最多保留 256 MiB 预取像素，大图移除原 RGBA 引用。该上限不包括前台页、解码临时内存、缩略图、GPU 和宿主其他内存。

## 后台验证

- image-viewport 定向 24 通过，默认配置 16 通过，有重叠。额外隔离缓存和回环 HTTP 测试 1 通过。online_view_tests 使用生成的 1600 × 2400 PNG，在本地、Pixiv 和 Breeze 描述符下不翻页切换各模式并旋转。分块测试检查四个方向的逐像素复原。
- Bun 18 个文件 172 项通过，含 906 × 794 视口和旋转双页布局。Reader 定向 TS 检查通过。扩大到工作台时 src/rossiCruxBridge.ts 第 39 行 require 缺少类型声明。未修改该文件。full 宿主编译并与启动缓存比对一致，未重启。
- 纯 CPU 基准使用 40 张约 60 MP AVIF、物理视口 2560 × 1600、三路缩略图并发，每页停留 550 ms。列出两轮 39 次前翻，P95 取最近秩。第一轮后收紧 AVIF 尺寸预检并增加原像素纹理复用。并行负载有变化，不将两次差值归因于某一项改动。

| 构建与模式 | 首张 ms | 前翻中位 ms | 前翻 P95 ms | 前翻最慢 ms | 峰值 RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 分块初版 适应 | 207.115 | 0.079 | 6.972 | 13.133 | 637.7 |
| 分块初版 原像素 | 325.801 | 0.117 | 88.606 | 219.077 | 1038.7 |
| 最终 适应 | 190.121 | 0.078 | 7.590 | 15.475 | 639.0 |
| 最终 原像素 | 233.675 | 0.087 | 11.379 | 11.719 | 1035.0 |

另测 3 次回翻，最终原像素首次反向翻页未命中预取，耗时 220.334 ms。以上仅计到 CPU RenderImage 数据就绪，未测实际输入到上屏、GPU 上传、纹理接缝、截图一致性或在线公网实图。不得在用户桌面启动宿主做验收。

在 nsh/workbench 使用前一份 online-rosier 交接中的构建环境和构建命令，运行以下无窗口基准。原始日志在 target/rosier-sites 的 tiles 和 finalfit 两组文件。

```sh
export READER_DATASET_A="$HOME/Downloads/刻晴.zip" READER_PAGES=40
export READER_DWELL_MS=550 READER_STRIP=1
READER_FIT=original /usr/bin/time -l target/debug/examples/reader_turn
READER_FIT=contain /usr/bin/time -l target/debug/examples/reader_turn
```
