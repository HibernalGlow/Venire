# NSH-94 滚轮翻页

原版 Rossi 的 ReaderInputController 在绑定命中后处理位移累计、方向冷却和惯性。NSH 过去将每个原始滚轮事件派发一次。现由 RossiNativeReader 在解析绑定后调用 OperationBinding.acceptWheelPage，手势状态由 venire_state_core 的 reader_wheel 按阅读会话持有，未放行的事件不推进页面 revision。鼠标按行、触控板按点处理。默认值和可调范围见 NSH-94 任务卡。

「阅读器与操作」沿用保存绑定按钮。Breeze 将 operationBindingSetting.wheelPaging 和绑定表一起写入原设置事务。设置与宿主需同时包含新版 venire-breeze-ffi 和 venire-reader。旧进程需要重启加载原生代码。

后台回归通过 Rust core 4 项、image-viewport 原生桥和默认翻页 11 项、Breeze 1 项、Bun 26 项。另在临时目录通过两个进程验证动态库保存和读取相同参数。设置与阅读器定向类型检查通过，完整 workbench 类型检查仍有独立问题，包括旧截图 shim 的 Glyph 和详情组件的 Canvas 类型。

已编译 with-full GPUI 宿主与 Breeze 动态库。未启动 GUI，留待隔离环境核对实物鼠标、触控板、明暗主题和控件布局。保留任务 In Progress，不更新共享账本。
