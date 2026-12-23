# Rossi / Ptilo 漫画翻译：先出译文成品，再超分

- 日期：2026 年 12 月 12 日（2026 年 12 月 23 日核对源码默认值并补录 `AutoArea` 成本路由）。
- 状态：**Rossi 本地 GPU 阅读已接先译后超分、可选 1600 px 成品限幅，以及「超分擦字底图 → 高清烤字」（代码 `OcrSettings.defaultCleanBaseTranslationSr = true`，已设为默认；成品限幅仍默认关闭）。在线与 Ptilo 尚未接入新路线。**
- 实现基线：`vendor/rossi` `445c2008`（成品限幅与先译后超分）、`b6883ca3`（高清烤字）。本轮补共享纹理竞态和 Breeze 真机对照，见 §7。
- 基线：`vendor/rossi` `558f20a5`；`vendor/ptilo` `c6725921e`。Rust 擦字／识别用独立 release 台架，排版用 macOS 上的 Flutter 测试引擎，均非 installed app 的端到端验收。

## 1. 结论

**保留 Rossi 的 Rust/ONNX + FRB 和现有 Flutter 阅读器；Koharu 仍是按块清理和排版的主要参考，不引入整套 runtime。** 两种路线共用「以原图识别和擦字 → 合成普通译文并上屏」。macOS 超分选型只看 **Rossi 的 Breeze CoreML**。现行代码默认已切到[超分擦字底图后高清烤字](#7-breeze-真机对照超分擦字底图再高清烤字)（`OcrSettings.defaultCleanBaseTranslationSr = true`），保留关闭以回退带字成品直接超分。两条路线都只给 Metal 一张成品纹理，不恢复实时覆盖层。

- 擦字：可信纯底直接填；保留 Telea 作为待扩大验证的渐变候选；复杂背景按预计成本在局部分簇 LaMa 与现有整页 LaMa 间选择，不硬切成固定 512 tile。掩膜与排版区域明确分开，先补真正的字形掩膜与气泡轮廓。
- OCR：PP-OCRv6 Manga CTC 适合先跑，`manga-ocr` 留作按需补识别与人工校对参考。本次只证明速度优势，没有人工真值可证明准确率或确定回退阈值。
- 排版：先补对比色、描边、可用气泡轮廓与溢出反馈。默认不把所有气泡都缩到一个固定内切框。真竖排、竖排标点、纵中横仍需专门 A/B，不用兼容字符替换冒充完整整形。
- 阅读体验：用已合成的译文图先上屏；再异步换成**同一译文版本**的超分成品。保留原图对照、点框改稿、整章预处理入口，不在阅读时画一层放大译文覆盖超分原图。
- 项目边界：先在 `vendor/rossi/rust/ocr_core` 迭代框架无关逻辑，Flutter 由现有异步 FRB 接入。Ptilo unified 复用 `VenireImageReaderHost` 内嵌的 `ComicReadPage`，不写第二个 Dart/Kotlin 漫画后端，也不做跨模块 import。确实需要 Ptilo 独立端直接消费时，再定义共享 Rust crate 与生成绑定的发布边界，保持 Rossi 可独立构建，不引入到 Venire 父仓的绝对路径依赖。

## 2. 现状和外部参考

| 位置／方案 | 源码核对 | 采用范围 |
|---|---|---|
| Rossi | `rust/src/api/ocr.rs` 把检测、逐框识别和可选擦字绑在同次分析；`ocr_core/src/inpaint.rs` 生产默认整页 `max_side=768`，也自带 bbox、分簇裁剪。现掩膜来自扩大后的矩形。`ocr_analyze_local_page` 已有 FRB 入口，主译页控制器仍从文件路径取图。 | 复用推理、缓存及阅读器；拆阶段、分离掩膜和合成。 |
| Rossi 翻页与超分（调研时的基线） | `ReaderAutoTranslatePage` 的本地自动翻译默认关闭；当前页成功后再串行预翻后两页。在线用 `ReaderOnlineTranslatedPageChip`；未看到在线入口接到同一队列。`OcrPageScheduler.focus()` 只改下一次挑页，不中止正在跑的推理。`TranslatedPageController` 与 `gpu_present_enhance_part.dart` 当前让成品译文占轨并让原图超分跳过。 | 统一成品选择器、超分输入与预处理队列；不在现有「译文占轨」闸门后另起一条覆盖路径。 |
| Ptilo | Flutter unified 有 Rossi 宿主时走原位内嵌；CMP 并非只有文本翻译，`MediaAI/mediaai-comic` 有 `MangaPageTranslatePipeline`、基于掩膜／采样背景色的 `TextEraser` 和 `TextRenderer`，另有批量翻译中心。 | CMP 用于行为对照；不搬它的 Kotlin 图像处理实现，也不把缺宿主的 Flutter fallback 当成已接入。 |
| [Koharu](https://github.com/koharu-rs/koharu/tree/78d354aec8701b0abd230185e9ccd2be0e5d5e95) | 本次核对 0.119.1 源码。`koharu-pipeline/.../inpaint/{flat,telea}.rs` 确有纯底、平滑渐变、神经修补分层；renderer 当前依赖 **Harfrust、Skrifa、Fontique、Vello/WGPU**，不是提案中的 `swash` + `fontdb`。Workspace 声明 MIT OR Apache-2.0；各 crate、移植代码、模型和字体仍按各自 NOTICE／条款判定。 | **主要清理与排版参考**。台架直接调用这两个清理文件，没有把 Koharu 的 Torch、场景渲染器或模型随包引入。 |
| [XianScan](https://github.com/ArbenApura/xianscan-rust) | Rust/ONNX 阅读服务，与 Rossi 推理栈相近。Rossi ADR-0018 已将其作为既有源码参考。 | 同栈检测、清理和章节上下文的对照；不引入整个服务。未做本轮性能排名。 |
| [Link Manga Translator](https://github.com/Bitlcraft/link_manga_translator)、[FrankYomik](https://github.com/akitaonrails/FrankYomik)、[VeneraX](https://github.com/Kyosee/VeneraX) | Link 上游 README 明确有 Overlay／并排／标注、按住空格看原图和 Text Inspector；FrankYomik 可参考原位查看译文的交互；VeneraX 的章节队列与阅读器共用缓存，能暂停、续跑、重试。 | 只参考交互与队列设计：改一框、按住看原图、章级预翻；不采用其叠加渲染方式，不借其性能宣传推断 Venire 时延。GPL 项目只作产品参考。 |

Rossi 的既有约束见 [ADR-0018](../../vendor/rossi/docs/adr/0018-ocr-translation-completed-page.md) 与 [ADR-0025](../../vendor/rossi/docs/adr/0025-fushi-inspired-ocr-and-reader-enhancements.md)；上游代码进入产品前需核对 Rossi 的代码来源白名单，不把实验中直接调用上游视为已获准落库。模型权重的使用／再分发与项目源码许可证分别核对。

## 3. 真机实验

### 3.1 环境和口径

- Apple M4 MacBook Air、16 GB、macOS 27.2.1 (`26B131`)。Rossi 参考数据的 8 张真漫画页：`ctd_Aisazu`、`mangaocr_random` 和 6 张 `mokuro_*`，另有 6 个知道干净底图的合成控制样本。不是 2K/4K 书库代表性抽样。
- 使用现有 `PP-OCRv4` 检测框、聚块、`dilate=3`；擦字四组共享同一矩形掩膜、同一 LaMa ONNX 会话、CPU 4 个 intra 线程、`max_side=768`，一页每组两次，轮换组序。分簇 `gap=40`、外圈上下文 `pad=32`，仍走 Rossi 的 resize/8 像素对齐，**不是固定模型输入，也不是严格 1:1**。测量区间含清理判断、推理及内存像素合成，不含检测、OCR、翻译、文件编码、传输或上屏。
- 三级原型直接用 Koharu 上游 `flat.rs`／`telea.rs`，接到 Rossi 的 mask；`Place::default()` 无真实气泡轮廓，未导入 Koharu 的文字分割。文字检测漏召回、遮罩误伤和气泡内布局，不能从时间表推出。台架额外检查所有方案均不改声明掩膜外的像素，不等于掩膜里面没有误擦。
- 原始证据：[擦字 88 行记录](../performance/manga-translation-m4-2026-12-12/cleanup.jsonl)、[OCR 逐页记录](../performance/manga-translation-m4-2026-12-12/ocr-page-timings.jsonl)、[Flutter 原始像素探针输出](../performance/manga-translation-m4-2026-12-12/layout-probe.txt)。本机临时复跑夹具和完整产物在 `/tmp/venire-manga-m4/`；未将模型、真实漫画或上游源码放进主仓。Rossi 现有的 `inpaint_ab` 可复跑整页／分簇基线，`--ep cpu --threads 4 --dilates 3 --modes full,cluster --max-side 768`。

### 3.2 擦字：固定分簇不是赢家

单位秒；每页取该组两次的中值，再在八张页之间比较。样本很小，表中「最慢」不是 P95。

| 同一批真页 | 中位 | 最慢页 | 解释 |
|---|---:|---:|---|
| Rossi 整页 LaMa | 5.50 | 6.11 | 参照基线 |
| 固定分簇 LaMa | 4.62 | 17.57 | 稀疏页快，密集页尾延迟很大 |
| Koharu 分流 + 剩余整页 LaMa | 5.20 | 7.43 | 省了掩膜面积，未必省掉一次整页推理 |
| Koharu 分流 + 剩余固定分簇 LaMa | 4.19 | 17.86 | 中位虽快，不能默认全量启用 |
| **按裁剪总面积选整页／分簇** | **3.90** | **7.43** | **事后回放**：分簇模型输入面积总和 ≤ 整页就选分簇，否则选整页；不是实现后的新实测，也未验证留出集 |

真实页的 `mangaocr_random` 最能证伪强制局部方案：整页 **3.29 s**，固定分簇 **17.57 s**，三级后固定分簇 **17.86 s**，该页的剩余分簇总模型面积约是整页的 **5.24 倍**。八页共 121 个聚合块，**17 个纯底、0 个整块走平滑分支、104 个仍有内容要交模型**。分类及廉价清理中位 **1.67 ms/页**；不是 85% 纯底就绪，也不能承诺 5–10 倍提速。回放中位约少 29%，最慢页仍比基线慢，必须保留退路并在新的页面分布复测。

已知干净底图的合成样本（原矩形区域的 RGB 平均绝对误差，0 最好；`oracle_glyph` 是人工/程序已知字形掩膜，不是检测器实现）：

| 控制样本 | 整页 LaMa／矩形 | 分簇 LaMa／矩形 | 三级清理／矩形 | 三级清理／已知字形 |
|---|---:|---:|---:|---:|
| 白底 | 1.64 | 2.57 | **0** | **0** |
| 黑底 | 3.36 | 1.59 | **0** | **0** |
| 平缓渐变 | 4.03 | 2.86 | 3.18 | **1.29** |
| 网点 | 21.95 | 12.34 | 12.34 | **8.68** |
| 穿过文字的线条 | 14.40 | 7.99 | 7.99 | **3.37** |
| 被粗框完全遮住的细线 | 7.17 | 6.93 | 3.86 | **2.05** |

最后一例的宽框外圈看起来平坦，仍被分到纯底填充，把藏在掩膜里面的细线抹掉了；已知字形掩膜保留更多线索并触发神经修补。**快路由的前提是掩膜足够好，不该用「外环平坦」为一个大矩形担保。** Telea、真机固定 shape CoreML/ANE、原尺寸 padding／tile 边界与大分辨率都未建立本轮性能结论。

### 3.3 OCR、排版、翻译后端

- 同一 PP-OCRv4 检测输出、8 页 228 个行框，轮换两识别器调用顺序；CTC 跑现有去振假名预处理。CPU 已加载会话下，`manga-ocr` 识别中位 **3.249 s/页**，21.33 MB 的 PP-OCRv6 Manga CTC **0.215 s/页**，约 **15.1×**；计入检测后分别 **3.502 s** 和 **0.424 s**，CTC 这组的最慢页 **0.800 s**。未做批推理，也不含文本翻译。CTC 5 个空结果；NFKC 和去空白后仍有 **96/228** 行与旧模型不同，包含高置信分歧。两模型出入不是 CER，也不能把旧模型当真值。首发应保留低置信／截断／异常的补识别与用户锁定，先用标注集定阈值。
- 用现有 Flutter renderer 源码、同一 bundled 字体，在 Mac 测试引擎照同一句中文渲染黑白椭圆气泡。**黑底高对比文字像素 0 → 1,957，气泡外达阈值像素 121 → 0**。白底基线并未溢出，强制固定内切矩形反而把高对比像素从 2,565 减到 1,523：先自适应取色，依轮廓逐行找宽度或按需收框。候选探针知道底色和轮廓，不等于自动取色分类器或真竖排已经验证。样图：[黑底现版](../performance/manga-translation-m4-2026-12-12/black-stock-layout.png)、[黑底候选](../performance/manga-translation-m4-2026-12-12/black-candidate-layout.png)、[白底现版](../performance/manga-translation-m4-2026-12-12/white-stock-layout.png)、[白底候选](../performance/manga-translation-m4-2026-12-12/white-candidate-layout.png)。
- Apple Translation 用真实 OCR 行逐页批跑 `ja → zh-Hans`。首次无头系统会话返回 `notInstalled`；未安装或修改系统语言包，重启探针后成功完成 **8 批 / 223 行**，每批均返回非空译文；八批中位 **337 ms**，最慢 **1,758 ms**。这是 OS API 批量行翻译，不含漫画上下文、没有人工译质判定，也没有经过 Rossi 或 Ptilo 的完整调用栈。见 [Apple 探针原始输出](../performance/manga-translation-m4-2026-12-12/apple-translation-probe.txt)。本轮无同机云端／本地 LLM 准确率排名，也没测现场翻页命中率、超分成本或编辑到上屏时延。

## 4. 目标实现：原图 → 译文成品（默认原尺寸）→ 可选译文超分

```text
原图（始终保留）
  ├─ 检测 → 气泡轮廓、行框、字形掩膜 ────┬─ 按块清理 → 局部修补数据
  │                                      └─ OCR → 带稳定块 ID 的整页翻译 → 排版
  └──────────────────────────────────────────┴─ 合成完整译文成品 → 立即显示
                                                                       └─ 超分译文成品 → 同版本时原子换图
```

### 显示与版本

1. `raw`、`translated(revision)`、`translated_sr(revision, srProfile)` 是可区分的产物。翻译模式下优先级只允许 `同版本 translated_sr > translated > raw`。成品图已含新文字，超分输入是它的像素，不是原图；UI 不附带第二份逐像素对齐的译文字层。关闭翻译或按住看原图时走原图分支，不能把原图超分缓存和译文超分缓存混读。
2. 翻译、擦字和排版不等超分；超分失败或较慢时留在译文成品。超分缓存键至少含译文成品内容哈希／修订号、模型/尺度/配置版本；不能只按原图路径或页码。快翻、切书、改稿、开关超分时，旧任务无论成功与否都不能覆盖新版本。
3. 编辑态保留 `block_id / shape / glyph_mask / patch / source / translated / style / locked` 和块修订。改译文只重排及合成该块，改 OCR 只重译受影响块并合成；改掩膜只重擦局部。只在确认或短防抖后给最新译文成品排超分。慢模型的旧结果不得覆盖手改锁定块。几何坐标留在原图空间供点选，不改变成品显示路径。
4. 还需实测超分模型是否让译文字形发毛、粘笔、改符号；不能为了追求清晰度把译文变得更难读。失败回退应是**整张未经超分的译文成品**。导出默认不依赖超分完成，可显式选导出译文超分成品。

### 调度、I/O 与降级

- 优先级：阅读交互和当前页的首张可读译文最高；当前页译文超分与紧邻页轻量预处理使用各自的资源预算，均先于相邻页超分、整章后台。具体后台用量受阅读解码、内存、设备温度和网络策略约束。按原图身份复用一个在途分析；预取命中被提升为前台，不重复起同页 OCR。相同页缓存版本跨本地、在线和 Ptilo 内嵌入口生效，授权和 headers 仍按来源隔离。
- 快阶段是**原图拿到后的检测、轻量 OCR、可安全做的清理，以及不是强制阻塞当前阅读的翻译**。复杂块如果还没译或不确定，不擦掉原文冒充成品；可选旁路展示双语台词。完整译文合成之后才开超分，不能把半成品先超分再覆盖到原图。没有实时上屏覆盖路径。
- 切页取消待处理任务并在框间／分簇间／阶段间检查取消令牌。已进入一次原生推理时，仅在执行提供方明确支持时做真正中止，否则让其返回并丢弃过期产物。`focus` 不是抢占证明。会话按设备预算复用，不为每个相邻页建独立 ORT 会话。
- 本地图经原生页像素或归档会话走 FRB，避免把所有页先写到临时目录；在线图复用现有字节／文件缓存。译文按块 ID 请求、对账及部分回退；用 `venire_translation_core` 做后端适配，是否跑进程内 `venire_model_runtime`、Apple 或云端由设备与质量测量决定，不将其当成本轮已获胜的引擎。

## 5. 落地顺序与验收关口

| 次序 | 做什么 | 拦截失败的证据 |
|---|---|---|
| 1. 清理／OCR | 在 Rossi 现有 Rust core 做气泡轮廓与字形掩膜原型，逐块纯底快路；用预计输入面积、裁剪数和上下文预算择整页／局部，先保持原基线开关。CTC 带旧识别器回退。 | 同页盲评残字、误擦、线条与网点；分辨率拉到实际 2K/4K 数据；真人标注 OCR；记录冷、热、尾延迟和峰值内存。不能只看均值或掩膜内亮度。 |
| 2. 成品链 | 做出「完整译文成品先上屏 → 成品超分」的垂直切片；复用现有超分模型与呈现器，优先改输入身份和过期丢弃。 | Rust 假引擎断言 SR 收到译文像素而非原图；FRB 集成断言确实走指定路径；Flutter 端验证 `raw → translated → translated_sr`、超分失败、改稿过程中旧 SR 返回、快速翻页／切书及原图比对。两种倍率下不重复绘字，并检查真实书页的字形。 |
| 3. 编辑和预处理 | 构建逐框撤销／锁定／复用缓存和可暂停整章预翻。接 Rossi 本地、在线与 unified 内嵌 Ptilo，不另造 UI 宿主。 | 测点击当前页到首次可读译文、再到超分、手改到看到新图、自然翻页命中率与跳页响应；记录等待时间分位数、过期任务数量与帧时间。实际 Ptilo UI 改动按迁移账本要求另做 CMP／Flutter 真截图对照。 |

**发布前不承诺**：每页 150–400 ms、85% 纯底命中、0 ms 重排、固定 512 的 ANE 加速、自动对比色普适、全端可用，或先译后超分的实测速度收益。已选定的是产物和调度方向；整条链路的最终收益仍由上述验证决定。


## 6. 已落地：可选的本地漫画快速翻译

本节 mImage ONNX 数据为早期成品限幅的台架／上屏实验，**不是 Rossi macOS 的超分选型依据，也不参与 §7 的 A/B**。后者复用用户指定的 Breeze CoreML 路线。

- **位置**：Rossi「漫画翻译 → 成品页显示 → 本地漫画快速翻译」，默认关闭。开启后仅本地 GPU 阅读的新译文成品按原比例压到 **长边最多 1600 px**。小页不放大；同一页暂存的两档成品互不混用；当前正在显示的页关闭译文再打开才重新选择档位。在线阅读、双语台词栏、Ptilo 不切流。
- **缩小什么**：检测、识别、擦字和送翻译的文字不变；只在擦字完成后用限幅的输出画布，按原坐标映射文字，沿用同一断行和字号策略，直接输出 PNG。Flutter 对 PNG 的目标尺寸解码不等于原始 PNG 无需解码；节省量以实测为准。档位切换导致成品缓存未命中时，现阶段仍会重新走分析；不承诺跨档复用擦字结果。
- **超分顺序**：先显示译文成品；超分关着就停在这张图，开着才按现有阈值与模型增强这张图。条件超分比较的是译文成品实际尺寸，所以限幅可能让原本未达运行条件的页面进入超分。失败或切回关闭时保留译文。快速档会损失部分细线、网点和小字细节，后续超分不能保证恢复，故不作为默认档。
- **实机发现**：在没有其他初始化的独立 SR 测试里，旧实现能工作；在同进程先执行 OCR 后再执行 ONNX 超分，旧实现在本机返回 `ONNX Runtime environment commit failed`。`ort` 的进程级环境配置只允许首次提交。已把 CoreML／DirectML 放在 SR 的 `SessionBuilder` 上单独配置，不改变 OCR 的后端选择，不吞掉 EP 注册失败。
- **后续优先级**：缩成品不缩短 LaMa、OCR 或译文生成。要降低首张可读译文的等待，优先验证气泡轮廓／字形掩膜、纯底快路和复杂块成本路由，再推进块编辑与可取消的预翻。暂不因本轮的合成收益下调 OCR 默认精度。

### 6.1 M4 成品限幅 A/B

使用 Rossi 生产 Flutter 合成器和真实 FRB OCR。四张本地真页各跑一次检测、旧识别器和 LaMa，随后从同一份擦字图与识别框分别合成两档成品。固定中文样句替代翻译后端。每档跑六次，首轮预热，其余五次取中位数并交替运行顺序。合成计时包括底图解码、文字绘制和 PNG 编码，文件写入在计时外。

| 样本 | 原尺寸 → 快速档 | 合成中位数（毫秒） | 成品 PNG（MB） | 共享的检测／识别／擦字（秒） |
|---|---:|---:|---:|---:|
| `0026.webp` | 2560×3615 → 1133×1600 | 1077 → 372 | 7.17 → 1.81 | 0.395 / 2.083 / 7.025 |
| `0030.webp` | 1280×1807 → 1133×1600 | 270 → 229 | 2.14 → 1.71 | 0.623 / 4.053 / 6.292 |
| `mokuro_001a.jpg` | 827×1170 → 827×1170 | 193 → 193 | 1.19 → 1.19 | 0.156 / 2.338 / 6.149 |
| `ctd_Aisazu.jpg` | 1654×1170 → 1600×1132 | 197 → 216 | 1.76 → 1.58 | 0.243 / 3.604 / 6.457 |

大页的合成少等约 705 毫秒，缓存 PNG 缩小约 75%。小页两档 PNG 哈希一致。仅略高于上限的横页在本轮合成反而慢约 18 毫秒，成品缩小约 10%。这张大页的清理依旧占约 7 秒，改善首张可读译文仍优先缩短擦字。

两档输出放回同一尺寸后，两张大于 1600 的竖页分别得到 23.3、30.2 dB PSNR；这是像素差异，只反映限幅丢了多少信号，不能替代阅读者对细字、笔画和网点的盲评。没有把真实漫画页写入仓库。[PNG 哈希和像素比对](../performance/manga-translation-m4-2026-12-12/compact-pixel-check.jsonl)。

### 6.2 为什么没有直接缩小 OCR 输入

同一台 M4 另做了一组输入 A/B。两张 WebP 都先用系统 `sips` 转为 PNG，分别保留原尺寸或用 `-Z 1600` 等比缩小，再交给**同一** Rossi FRB 探针。限幅转换本身每张约 0.13–0.20 秒。每个输入只跑一轮检测、识别、擦字；合成各跑六轮，取后五轮的中位数。两条路线比较的成品均为 1133×1600。这组未调用语言翻译或超分。

| 样本 | 原输入 → 先缩输入的识别块数 | 检测／识别／擦字之和（秒） | 同尺寸成品的合成中位数（毫秒） |
|---|---:|---:|---:|
| `0026.webp` | 16 → 11 | 7.877 → 8.426 | 228 → 190 |
| `0030.webp` | 15 → 15 | 11.769 → 12.020 | 210 → 345 |

块数变化可能是合并，也可能是漏字，未做人审真值，不按块数计算召回率。两张样页都未观察到核心分析加速。现有检测本就限到 960，LaMa 限到 768，旧 OCR 还会将单框裁图调整到固定输入尺寸；1600 像素的前置整图缩放不会成比例缩小模型工作量。因此本轮只提供**成品限幅**快档。要调低检测或 LaMa 的分辨率上限，应分别测识别召回和修补质量，不把它们绑到这个开关。详见[配对原始数据](../performance/manga-translation-m4-2026-12-12/input-resize-paired.jsonl)。

### 6.3 真 ONNX 与 Metal 上屏

- **同进程真实 OCR → SR 已打通**。同一张 2560×3615 的页，用 `Real-CUGAN 4×`、请求 256 tile，完整尺寸译文走 192 块、耗时 **169.2 / 244.9 秒**；限幅译文走 35 块、耗时 **42.2 / 17.6 秒**。这些是并行开发环境下的两个配对观察值，混有冷热会话差异，不是同条件吞吐基准。无论哪档，该模型的 SR 都显著慢于这页合成前的检测／识别／擦字之和；没有实测其快于完整翻译链，也没有把异步 SR 加进首张译文等待时间。[原始阶段记录](../performance/manga-translation-m4-2026-12-12/compact-render-and-sr.jsonl)。四页长跑的 10 分钟超时发生在第二个 SR 样本；第一对数据已完整写出，探针超时现已放宽。
- **真窗口纹理取帧通过**：本机的 Flutter 窗口从 Metal 收到 `2560×3615 原图 → 1133×1600 译文 → 4532×6400 译文超分 → 1133×1600 译文`；生产 ONNX 文件管线记录实际读入 `1133×1600` 成品并耗时 64.1 秒。全量 Xcode 构建在 GPU 库的旧缓存上遇到 `E0463`，因此在临时独立 bundle 用重新编译的 Dart kernel 和 `windcore`，复用未改动的 macOS 宿主及 GPU 库验证。证明了 Flutter 引擎获取四张对应尺寸及轨道的真实纹理帧，不等于已验收发布包、系统设置点按或字形主观效果。[取帧记录和产物哈希](../performance/manga-translation-m4-2026-12-12/compact-metal-texture.txt)。
- **同进程小页复验通过**：`827×1170` 两档译文 PNG 的 SHA-256 一致，实际 OCR 后分别走两轮 ONNX，均输出 `3308×4680`、24 个 tile。四次耗时 18.3–40.9 秒，即使输入相同也有明显波动，不用单次数据报速度倍数。[小页原始输出](../performance/manga-translation-m4-2026-12-12/compact-small-page-smoke.txt)。
- **窄气泡回归**：旧引擎在 9.3 px 内宽排 `〔译〕あ`，省略号使第二行实际宽度为 0，画面只剩很淡的开括号。现在只有在截断且末行被清空时放弃省略号，保留能容纳的文字并继续裁在原框内。原像素测试未放松，已通过。已生成的普通档缓存不批量作废，修复在重新生成时生效。[旧版复现](../performance/manga-translation-m4-2026-12-12/baseline-tiny-layout-test.txt)、[整形对比](../performance/manga-translation-m4-2026-12-12/tiny-layout-shaping.txt)。
- **Dart 回归**：20 个文件静态分析无问题。管线回归 10 个文件 139 项通过，含限幅产物几何、原图分析输入、两档缓存隔离、SR 阈值、FRB 调用形态（模拟实现）及关闭 SR 回退。[测试摘录](../performance/manga-translation-m4-2026-12-12/compact-regression-excerpt.txt)。设置页另 12 项通过，含真实点击开关、持久化、视图同步及原生 EP 提示。为避免旧 native asset，测试显式使用同版 `windcore`。[设置页测试](../performance/manga-translation-m4-2026-12-12/compact-setting-test.txt)。Windows 的 DirectML 和 Android 未进行实机回归。
- **Rust OCR core 测试**：43 通过、3 失败。失败均是既有 `ruby_trim` 测试，涉及贴靠注音列、反白注音、右侧竖排注音；当前 `rust/ocr_core` 与记录基线一致，未动注音清理实现。[原始报告](../performance/manga-translation-m4-2026-12-12/ocr-core-regression.txt)。 单独的 `windcore` ONNX 单测构建遇到 `rquickjs_macro` `E0463`，没有执行；SR 的验证来自上述真实 FRB／ONNX 探针。[构建错误](../performance/manga-translation-m4-2026-12-12/onnx-unit-build-blocker.txt)。

### 6.4 复跑

在 `vendor/rossi` 运行下列探针。`PAGES` 用冒号连接本地真页路径。`SR_PAGES` 用逗号连接要跑超分的文件名。`OCR_MODELS` 是现有 OCR 权重目录，`SR_MODEL` 是工作目录中可生成 CoreML 模型缓存的 `realcugan_4x_conservative.onnx`。`OUT` 是可写目录，建议留足空间保存 4× 成品。

```sh
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
ROSSI_COMPACT_PROBE_PAGES="$PAGES" \
ROSSI_COMPACT_PROBE_OUT="$OUT" \
ROSSI_COMPACT_PROBE_OCR_MODELS="$OCR_MODELS" \
ROSSI_COMPACT_PROBE_SR_MODEL="$SR_MODEL" \
ROSSI_COMPACT_PROBE_SR_PAGES="$SR_PAGES" \
flutter test --no-pub --reporter expanded test/ocr/compact_translation_m4_probe_test.dart
```

该探针通过真实 FRB，把同一进程里 OCR 后生成的两张译文 PNG 分别喂给 mImage ONNX。记录实际尺寸、分块数、推理和编码时间。

```sh
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
flutter build macos --debug --no-pub -t tool/translated_gpu_macos_probe.dart \
  --dart-define="ROSSI_GPU_PROBE_ORIGINAL=$ORIGINAL" \
  --dart-define="ROSSI_GPU_PROBE_TRANSLATED=$TRANSLATED" \
  --dart-define="ROSSI_GPU_PROBE_MODEL=$SR_MODEL"
build/macos/Build/Products/Debug/Rossi.app/Contents/MacOS/Rossi
```

第二个探针使用真实 Metal 呈现器、Flutter `Texture` 与真实 ONNX。它在独立临时缓存中使用上一步生成的成品，校验原图、快速档译文、译文超分、关闭超分后回到快速档，共四次 Flutter 纹理取帧。GPU 探针不点设置页；设置开关的真实 Widget 交互、偏好写回、控制器接线和快速档输出尺寸由各自回归覆盖。若 Flutter 解析到旧 native asset，可通过 `ROSSI_COMPACT_PROBE_DYLIB` 指定与 Dart 绑定同一版本的 `windcore`。

Ptilo 迁移账本保持不变，见 [门禁原始报告](../performance/manga-translation-m4-2026-12-12/migration-gate.txt)。

## 7. Breeze 真机对照：超分擦字底图，再高清烤字

**A（可选关闭回退）**：先交出普通译文，Breeze 超分带字成品。**B（译文高清烤字，代码默认 `OcrSettings.defaultCleanBaseTranslationSr = true`）**：首张同样是普通译文，Breeze 只超分擦字底图；以目标图的真实宽高分别映射排版，再烤一次字，把整张高清译文图交给同一 Metal 纹理。普通档用原尺寸，快速档长边上限 1600 px。不延迟普通帧等待 SR，也不承诺未缓存页的 OCR、擦字和语言翻译秒出。

- **改稿路径**：B 在正常本地成品页可从译文菜单改当前文本框，只在本次阅读有效。底图键含擦字内容、工作尺寸与增强配置，不含译文字串；改字复用高清底图，不重新 OCR、翻译、擦字或调用 SR。保留普通译文，用于关闭超分和损坏／失败降级。现阶段仍整页合成、低压缩 PNG 编码、上传，不是局部纹理更新；尚未提供字号、几何编辑和跨次保存。
- **竞态修复**：上传期间不把增强槽误当成已核实的旧图；关闭超分要等当前纹理操作完成，再恢复当前稿的普通译文。旧高清重绘不能吞掉新稿的重绘；换书不能重用旧书增强路径。原图对比与定向回归覆盖了这些分支。
- **预算与质量**：B 仅在当前页做高清合成，超过 32 Mi 像素保护阈值不运行此路径。`4532×6400` 一份 RGBA 约 111 MiB，另有画布、编码和上传开销。新字形不会经过模型，仍是光栅输出，不是新排版器，也不会修好 OCR 行框、真竖排、描边或背景擦伤。早期 [4× 合成微基准](../performance/manga-translation-m4-2026-12-12/hd-bake-timing.jsonl)只用插值底图与软件光栅器：23 ms 光栅化、285 ms 解码、2.23 s PNG；不可替代真机上屏时延。

像素对比脚本见 [`compare_rasters.py`](../performance/manga-translation-m4-2026-12-12/breeze-ab/compare_rasters.py)（原计划的 `breeze-ab/README.md` 尚未补写落盘）。**默认策略说明**：源码已将 `OcrSettings.defaultCleanBaseTranslationSr` 设为 `true`（优先改字后快速恢复高清），同时保留关闭开关以回退 A 路线；冷页首张可读译文提速仍依赖擦字成本路由（`ocr_core` 已补 `CropPolicy::AutoArea` 候选）与模型/EP 横评。

## 8. 下一阶段：先降冷页等待，再扩大接入

1. **擦字、OCR**：先接无降采样的字形掩膜／局部纯底快路，对无法证明安全的块保留现有 LaMa。按细线、网点、反白、注音和压线等样本分层，逐框验残字与误擦；识别接 FRB 归档内存入口并验证快识别器回退，不用 1600 px 成品档替代 OCR 输入策略。
2. **排版**：复用同一份块布局给普通和高清合成，先解决低对比、气泡越界和溢出，再用真竖排标点与纵中横试样比较 Rust 排版实现；质量优先于压小字号。
3. **预翻与 Ptilo**：把识别／翻译缓存与擦字、合成拆开，试前方一页的低优先级预翻，可取消、可失效；以命中率及跳页时延扩窗。Ptilo 先验证已有 `VenireImageReaderHost` 的 Rossi 复用路径，不写第二套漫画算法；这两项不计为本轮已完成。
