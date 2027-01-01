# Venire NSH Workbench (`nsh/workbench`)

参考 Apache Maka（`products/maka/workbench/`）抽离的平台无关融合工作台。

## 职责边界
- 仅包含平台无关的 TSX 页面、工作台状态编排与 Host bindings 调用。
- 桌面 GPUI 宿主（`../hosts/desktop-gpui`）、独立 NSH 宿主及后续移动端宿主均加载同一份 `workbench/`。
- 所有后台下载、Breeze 插件执行、Skwir 大目录索引与 AI 管线保留在常驻 Rust Host 进程；关闭窗口只断开客户端，重开后直接重连恢复状态。

## 桌面开发时重新加载 TSX

用 `task nsh` 启动桌面工作台，保存 TSX 后若界面仍沿用旧行为，在「设置 → 调试与性能中心」选择「重新加载 TSX」。设置里可以搜索「重载」。也可以按 macOS 的 `⇧⌘R` 或 Windows、Linux 的 `Ctrl+Shift+R` 打开同一确认框。

确认会退出当前开发宿主，按原入口和渲染目标重新启动开发服务器与宿主。未保存的输入会丢失，进程内任务可能中断。自定义 GPUI 会复用宿主二进制，改了 Rust 代码仍需重新构建宿主。

首次获取这项改动后，需要退出旧会话并重新运行一次 `task nsh`。直接运行 `nsh dev` 时没有外层启动器，可用 NSH 自带的 `⌘R` 或 `Ctrl+R`。有待应用的更新时，第一次按键会先应用更新，提示消失后再按一次可重新加载宿主已收到的完整包。
