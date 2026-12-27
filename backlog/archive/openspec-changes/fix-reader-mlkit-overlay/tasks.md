## 1. 验证宿主与阅读器

- [x] 1.1 运行 Rossi 定向 flutter test 和 dart analyze，核对缓存、整章回调和当前页开关。12 份文件共 110 项通过，14 个改动文件静态分析无问题。在线路径测试模拟 OCR 和翻译结果，检查实际图层读写及文字像素。
- [x] 1.2 运行 flutter build apk --release --no-pub --target-platform=android-arm64、apksigner verify --print-certs 及 aapt2 dump badging，核对签名、包名和 ABI。com.hibernalglow.venire 1.3.0（1），仅 arm64-v8a，签名与上一测试包一致。已核对两条诊断信息进入 AOT 及 ML Kit 注册器构造器保留。
- [ ] 1.3 Needs Verification — 设备时间 2026-12-25 19:40:18，Freya 的 `shared/models/manga_ocr/ocr.log` 记录 Ptilo 第 1 页 14 ms 命中 ML Kit 缓存，跳过 LaMa 并加载轻量译文层。对照 `p0.json` 的 7 条记录，6 条非空且与原文不同，1 条单字符未变化。7 个 OCR、词表和擦字文件均达到代码大小下限。缓存命中不能证明当前 ML Kit 语言包或首次推理成功。仍需在真机检查未缓存页、关闭后重新打开、原图对比和旋转后的画面。

范围外（out of scope）包括全量迁移验收和公开发布。
