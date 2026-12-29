# NSH-87 原像素离屏诊断

2026-12-30，状态 PARTIAL。使用原始 ZIP 前两页，经 Reader.open、Reader.next、后台引擎、实际 wgpu 纹理上传与渲染，在 2 倍密度、1280×800 物理像素的离屏画布读回。每页核对中心、四角和设备纹理上限附近，参照同一引擎独立解码的全分辨率 RGBA。未创建窗口或保存图片。

横图 9504×6336、竖图 6336×9504 各检查 6,144,000 个像素，全部一致。常规单元测试 9/9 通过。配套测试位于 `nsh/workbench/ext/venire-reader/src/original_archive.rs`，默认忽略外部素材，在仓库根显式运行。

```sh
READER_DATASET_A='/Volumes/BOX/1Hub/EH/艾西-刻晴.zip' CARGO_TARGET_DIR="$PWD/build/perf/reader-target" cargo +1.98.1 test --lib --locked --offline -j2 --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml archive_native_pixels -- --ignored --nocapture
```

上传改为一次提交最多使用三个独立缓冲区，在一次传输完成后若累计超过 3 ms，留到下一帧继续。该阈值不能保证单次传输小于 3 ms。调试构建首次横图和竖图达到离屏 ready 分别用时 3.126 s、4.916 s，同二进制复测 1.919 s、2.847 s。此前每帧一块的单轮为 3.831 s、3.439 s。并行编译、调试构建、逐帧等待 GPU 和页面缓存均影响测量。不能判定性能改善或达标。

这项测试验证从解码输出到 GPU 目标的像素保真。它不验证解码器色彩准确性、桌面合成、系统呈现、控件遮挡或触控路径，不计入正式延迟样本。
