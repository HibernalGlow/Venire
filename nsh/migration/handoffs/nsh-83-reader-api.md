# NSH-83 → NSH-84 / 86 Reader Rust API

2026-12-29，实施契约，验收结果另见 NSH-83。依赖 `rossi-reader-engine = { path = ".../core/rossi_rust/reader_engine" }`，Rust 名 `rossi_reader_engine`。宿主按绝对路径打开归档、目录、单图或一组按原顺序排列的本地文件，远程资源先由宿主解析到本地缓存。open 在工作线程执行。

```rust
use rossi_reader_engine::{BookHandle, ViewState, FrameSet};
let book = BookHandle::open(path)?; // impl AsRef<Path>，anyhow::Result
// 或 BookHandle::open_files(Vec<PathBuf>)?
let count: usize = book.page_count();
let name: Option<&str> = book.page_name(0);
let mut view = ViewState::new(0, width, height); // usize 零基页码，u32 物理像素
view.zoom = 1.0; // f32，相对适配尺寸
view.visible = [0.0, 0.0, 1.0, 1.0]; // [f32; 4]，原图归一化 xyxy
let epoch: u64 = book.request(view)?; // &self 非阻塞，最新请求覆盖旧请求
if let Some(result) = book.try_recv() { // Option<anyhow::Result<FrameSet>>
    let frame: FrameSet = result?;
    if frame.epoch == epoch {
        let pixels: &[u8] = &frame.base.rgba; // Arc<PagePixels>，未预乘 RGBA8
        let size: (u32, u32) = (frame.base.width, frame.base.height);
        // frame.page: usize，frame.source_size: (u32,u32)，frame.detail: Option<Detail>
        // Detail { rect: [f32;4], pixels: Arc<PagePixels> }
        // frame.timings.{read_us,decode_us,resize_us}: u64
    }
}
book.cancel(epoch); // &self，过期 epoch 无副作用
```

`book.render(view) -> anyhow::Result<FrameSet>` 供已有后台线程同步调用。每个 BookHandle 一个活动视口，双页/条漫可用同步 render 按可见页调用。不要在 GPU 帧循环同步解码。高倍缩放时先请求 1x 作为底图，随后传入实际 zoom 与可见区域。结果持有 Arc，上传后及时释放。
