# NSH-83 → 总控，原像素预取、排序与读档

2026-12-30。路径前缀为 `vendor/rossi/rust/reader_engine/`。排序契约见 `nsh-83-sorting.md`。下列均为局部证据，正式账本由总控合并。

- rossi-24 显示顺序和源索引映射。见 `src/sorting.rs::PageOrder`、`BookHandle::render_ordered`、`tests/order.rs::natural_order_and_manual_move_preserve_source`、`displayed_neighbor_warms_only_encoded_bytes_and_cancel_releases`。四档排列、双向映射、无效排列回退、拖动插槽、自然序稳定平局及实际源页像素已覆盖。NSH-84 的 session.rs 已引用排序接口，未在此卡验证宿主事件或持久化。
- rossi-37 邻页预取。见 `src/engine.rs::read_ahead`、`render_source`、`src/scheduler.rs::Queue::schedule` 和 `tests/order.rs`。本地书同步和异步路径按显示方向预读一个邻页，保留编码数据，命中时移交所有权。预取上限为 16 MiB 与剩余缓存预算的较小值。PDF 跳过后台栅格化。远程单文件句柄无法推知下一 URL，在线预取仍归宿主。
- rossi-92 邻页预取生命周期。见 `src/scheduler.rs::pan_keeps_one_read_but_reversal_cancels_before_dispatch`、`src/engine.rs::cancel`、`examples/probe.rs`。平移复用同一预取任务，换向取消，过期任务禁止写回。已进入同步归档或解码库的调用不能强制中断。未知归档成员尺寸读取前按 64 MiB 预留，16 MiB 限制针对常驻预取，读档瞬时分配可能更高。
- rossi-16 前后台与缓存释放。见 `src/engine.rs::trim_memory`、`tests/order.rs::async_trim_and_oversize_budget_do_not_retain_pixels`。内存告警撤销当前代次并清除就绪帧、邻页、原图及缩放缓存。宿主持有的帧与 GPU 纹理由宿主释放，系统前后台通知未验。
- rossi-46 页面排序。Rust 排序 API 已提供，顶栏和手动编辑 UI 验收归 NSH-84/85。未将引擎测试记为 UI 通过。

## 后台验证

在 crate 目录指定内置盘 `CARGO_TARGET_DIR=$VENIRE/build/perf/reader-target/nsh83` 后运行 `cargo test --no-fail-fast --lib --test reader --test order --test archives -j2 --offline --locked`。19/19 通过，含 ZIP/CBZ、固实 7z、RAR5、TAR、EPUB 书脊与 PDF 页像素。覆盖 AVIF 及 PNG。未穷举分卷、加密包或损坏包。

`READER_VERIFY_PREFETCH=1 cargo run --example probe -j2 --offline --locked -- "$DATASET_A" 0`，开发构建，无窗口，A 共 40 页，9504×6336 原图为 240869376 字节，缩放缓存 0，下一页编码缓存 3423732 字节。平移复用同一 Arc，无读档、解码或缩放。取消后所有缓存归零且原图 Weak 失效。进程峰值 650526720 字节，包含临时解码分配。此探针只验证一张原图和相邻页读档，邻页命中由临时图组测试确认。无 Rosier 正式对照。
