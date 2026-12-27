# Design

## Context

共享 `venire_media_ai` 当前维护 Shaft ncnn 模型目录和 Android CLI 调用。Rossi 自有 Rust API 已使用 ORT；普通 mImage 图像增强使用现有 CoreML/DirectML/CPU provider；着色模型在 Apple 使用 CPU，Windows 使用 DirectML 并回退 CPU；其阅读器已有图像增强与缓存路径。模型需要运行于 Reader 原有的页面输入/输出生命周期，权重放入宿主注入的 `.freya/shared/models`。详情见 proposal.md 和 `specs/shared-media-colorization/spec.md`。

## Goals / Non-Goals

**Goals:**
- 共享模型清单、下载校验、许可元数据及设置契约。
- 复用 Rossi 已有 ORT 会话和页面图像处理边界，输出原尺寸 RGB 页面。
- 对模型输入进行 512 正方形推理，Lab 融合用原页面 L 与预测 a/b，并把色度权重纳入持久设置和结果缓存键。
- Reader 缺模、禁用、彩色页或运行失败时保留原始页面。

**Non-Goals:**
- 把 ONNX 推理后端复制到新的 Dart 或 Flutter 运行时。
- 复刻 Sana 或 mImage V6 的权重、名称或模型卡行为。
- 将权重提交到源码仓库，或在未取得设备证据前承诺实时速度、M4 利用率或所有平台硬件加速。

## Decisions

### 共享目录仅管理权重，Rossi Rust 承担推理

`venire_media_ai` 增加 Manga Light Colorizer 的固定模型描述、共享目录解析、下载/摘要校验、安装状态和许可元数据 API。Rossi Flutter 通过现有 package path 使用该契约，将权重路径、输入输出页面和设置传递给现有 FRB API。推理与色彩变换留在 Rossi Rust ONNX 边界。

备选方案是在 `venire_media_ai` 加入第二套原生 Rust FFI 或 Dart 图像推理。它们会重复 Rossi 已有的 ORT/图像路径，并增加平台构建与桥接负担，因此不采用。

### 独立推理标识及色差融合

新增独立 colorizer 模型 ID 和会话类型，不进入超分模型枚举或 MangaJaNai 覆盖流程。模型输入按 512×512 RGB 预处理，输出恢复到源页面尺寸。融合阶段转到 Lab，按 `sourceL` 与可调 `modelChromaWeight` 混合色度，默认权重从用户已提供的测量基线确定；源 L 为主。可选的模型 L 混合使用独立的受限权重，默认关闭。

备选方案是直接采用模型 RGB 输出。用户提供的 2560×3615 页面测量显示锐度保留率约为 0.2%–0.6%，不满足漫画阅读细节目标。

### Reader 页面级可选阶段

在 Rossi Reader 现有增强流水线中加入可跳过的着色阶段，限定输入为满足用户设置的近黑白分类条件的页面。缓存键包含模型 revision、推理分辨率、融合参数和输入页面身份。失败时记录阶段错误并回退源页面，不覆盖来源文件。第一版采用按需当前页推理，是否预取由 Reader 现有调度能力决定。

备选方案是无条件着色所有页面或阻塞页面解码等待模型，均会影响彩色插页和翻页可用性，不采用。

### 固定来源和许可元数据

生成器采用 Hugging Face revision `a7f6e8c30343379c6526c2a1e9340cf28cd6e222` 的 `models/v6_generator.onnx`，文件大小 191,335,312 bytes，LFS SHA-256 `48284fcf0b7a606270702630f559af88eecf95bc6cdec1ff8bce8663d12b4bb6`。首版不下载 SAM encoder（108,983,556 bytes），符合用户给出的无 SAM 基线。展示来源为 `sharky172/manga-light-colorizer`，权重许可为 CC BY-NC-SA 4.0，安装界面提供署名与许可文本入口。模型权重不进 Git。后续更新模型必须显式变更 revision、摘要和许可记录。模型仓库的推理脚本另标 GPL-3.0，本实现不复制或改写该脚本。

### 上游代码边界

以 Rossi 现有 ONNX API 的扩展点承接必要推理适配，改动保持为独立 colorizer 模块并向共享 package 暴露调用契约。所有 Rossi 子模块改动遵循先子后主，并在专属 Rossi 仓库同步本 OpenSpec 和精确文件/符号边界；若 dedicated repo 无法取到该共享 package，则先以可独立发布的适配接口保持可构建，不引入 Venire 工作区绝对路径。

## Risks / Trade-offs

- [模型输出张量值域在不同导出版本间可能变化] → 当前固定权重的 ONNX graph 和三页实测通过，更新 revision 时重跑 metadata 与样页验证。
- [不同平台 ORT provider 支持可能不同] → 复用现有会话生命周期。M4 实测该图 CoreML 第二次推理会挂起，故 macOS/iOS 固定 CPU EP，Windows 优先 DirectML 并回退 CPU，并按平台分别记录真实推理耗时。
- [Lab 转换和全尺寸处理可能增加 CPU 时间] → 在独立 AI CPU 池做有界并发，融合按像素行分块，测量 2560×3615 输入的耗时与内存峰值。
- [NC-SA 模型许可与项目分发条款需要在制品侧兑现] → 以用户已确认的授权为前提，随安装器保留署名、许可副本和来源 revision，不把模型文件直接打入应用包。
- [共享安装器对本次固定 revision 的真实网络下载仍未做端到端冒烟] → 已有 .freya 权重完成大小与摘要核验，并在 Rust 模型加载中使用。固定下载地址的联网安装冒烟仍需验证。

## Migration Plan

1. 增加共享模型元数据和下载/校验契约，不改变现有模型目录。
2. 增加 Rossi Rust colorizer API 与像素级 Lab 融合测试。
3. 接入 Rossi 设置和 Reader，默认关闭，沿用缺模回退。
4. 执行单元、桥接和 Reader 测试，并在 macOS Apple Silicon 实机验证 provider、耗时、色彩和锐度。
5. 回滚时移除 Reader 调度调用即可，已下载文件仍可通过共享模型管理 API 清理。

## Open Questions

- 模型文件名、字节数、SHA-256 与固定 commit revision 已由 Hugging Face API 元数据确认；输入张量布局与输出范围仍需对固定权重进行 graph metadata 核验。
- 融合权重的样页审美最终值仍需可调预览验收；首版使用持久化可调参数并将默认值保持为源 L 全保留。


## M4 sample-page evidence

The fixed generator was run on extracted pages 0003–0005 at source size 2560×3615 with CPU EP. The quality script measured luminance correlation and Laplacian variance ratio over the full page and an 800×800 1:1 crop centered at x=880, y=1400:

| Page | Full lum correlation | Full sharpness ratio | Crop lum correlation | Crop sharpness ratio | Inference time |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0003 | 0.99819 | 0.97457 | 0.99822 | 0.97999 | 1.719s |
| 0004 | 0.99815 | 0.97133 | 0.99733 | 0.97363 | 1.471s |
| 0005 | 0.99714 | 0.98299 | 0.99703 | 0.98574 | 1.304s |

The separate total wall times were 2.069s, 1.856s, and 1.690s. No screenshot parity or human visual crop review was run. A CoreML session stalled after the first sample, so Apple execution stays on CPU pending investigation.
