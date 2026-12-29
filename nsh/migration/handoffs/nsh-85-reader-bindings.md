# NSH-85 → 84

NSH 0.11.1 的 ViewProps 已经占用了 `pinch: {scale?: AnimatedValue}`。请在 GPU 侧接受另一个数值键 `pinchScale`（代替 pinch），否则 TSX 的 GpuViewProps 会交叉出无法传入的类型。

为避免 TS 持有设置，请提供同步 `Reader.getViewModel()` 快照（mode, direction, fit, rotation, zoom, page, pageCount）。有额外能力请写入 84 交接文件。
