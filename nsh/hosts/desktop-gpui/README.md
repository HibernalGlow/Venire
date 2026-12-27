# Desktop GPUI Host (`nsh/hosts/desktop-gpui`)

参考 Apache Maka（PR #6255）将共享 NSH 工作台嵌入原生 GPUI 桌面窗口的宿主目录。

## 启动前必须先验证的两项技术门禁

1. **NSH 0.11 + `nsh-ui 0.2.x` 与 Wulfperl GPUI 版本对齐**：
   - Wulfperl 现有 `embed/skwir-nsh-host` 使用 NSH 0.10.1 + GPUI 0.2.2。
   - 接入 `nsh-ui 0.2.x` 需升级至 NSH 0.11，需在此宿主中先验证 `nsh-platform-gpui` `AppView` 的 GPUI 版本能否与 Wulfperl / Skwir 兼容并统一编译（Cargo target 仍指向 `/Volumes/BOX/rossi-target`）。
2. **原生 Rust 阅读视口同窗合成**：
   - NSH 0.10.1 GPUI 后端中 `MountItem::GpuView` 为空实现。
   - 需验证在 NSH 0.11 下是通过 `GpuView` 挂载还是由 GPUI 宿主直接分栏合成 Wulfperl 原生阅读画布与 NSH 工具栏/检查器。
3. **Host 断连与重连恢复**：
   - 关闭桌面窗口仅断开 UI 客户端，后台下载、Breeze 插件抓取、Skwir 索引和 AI 管线在 Rust Host 持续运行；重开窗口恢复多标签与阅读会话。
