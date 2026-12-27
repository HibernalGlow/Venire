# Venire NSH Workbench (`nsh/workbench`)

参考 Apache Maka（`products/maka/workbench/`）抽离的平台无关融合工作台。

## 职责边界
- 仅包含平台无关的 TSX 页面、工作台状态编排与 Host bindings 调用。
- 桌面 GPUI 宿主（`../hosts/desktop-gpui`）、独立 NSH 宿主及后续移动端宿主均加载同一份 `workbench/`。
- 所有后台下载、Breeze 插件执行、Skwir 大目录索引与 AI 管线保留在常驻 Rust Host 进程；关闭窗口只断开客户端，重开后直接重连恢复状态。
