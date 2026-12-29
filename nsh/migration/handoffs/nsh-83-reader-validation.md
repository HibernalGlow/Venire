# NSH-83 → NSH-84 / 87 接口验证

实现位于 `core/rossi_rust/reader_engine`，独立 Cargo workspace。首份接口见 `nsh-83-reader-api.md`。在后台线程调用 `BookHandle::render` 时宿主负责请求队列、过期检查与预取。`request` + `try_recv` 使用引擎的合并队列与方向性预取。两条路径都复用 Wulfperl 页加载许可，同一本书仅保留一份当前页全尺寸缓存。系统内存告警时先取消已知 epoch，再调用 `trim_memory()`，宿主同时释放 GPU 持有的 Arc。

- `ViewState::placement((w,h), (pan_x,pan_y))`、`viewport()`、`Rect::visible_in(screen)` 与 `Rect::subrect(n)` 使用物理像素，`n` 是归一化 xyxy。旋转后需先将可见区域变回原图坐标。首次无尺寸时用 `Fit::Contain`，后续可用 Width、Height、Original、Cover、Stretch。
- `layout::spread(layout, page, len, alone)` 直接按屏幕顺序返回页码。`layout::Column::new(&sizes, width, gap)` 的 `visible(scroll,height,overscan)` 返回左闭右开页范围。`layout::loupe(screen,at,scale,zoom)` 返回放大镜位置和视口采样区域。
- `BookHandle::with_budget(paths, Budget::for_memory(bytes))` 可注入设备物理内存分档。默认桌面 8K，移动端 4K。读档预算和缓存预算有不同作用，不能将它们当作进程峰值。
- 未做全链路性能验收。开发环境下数据集 A 的首张 9504×6336 AVIF 经 1920×1280、8K 底图与局部层、局部平移三阶段探针通过。平移没有重复读档或解码。复测命令为进入 crate 后指定内置盘 CARGO_TARGET_DIR 并运行 `cargo run --release --offline --locked -j2 --example probe -- "$DATASET_A" 0`，正式比较仍需 NSH-82/87 的基线和对照。
