# Tasks

## 1. 通用桌面窗口身份

- [x] 1.1 在 `venire_shell_ui` 增加值语义窗口目标和可选窗口化模块构建契约，保留模块级 API；用定向 Dart 测试验证无实例与多实例键互不冲突。
- [x] 1.2 将桌面窗口 controller、shell state、焦点和关闭生命周期改为按窗口目标管理；用 fake window host 测试验证重复打开复用、独立关闭和最后窗口退出行为。
- [x] 1.3 在 `VenireWindowService` 增加窗口实例打开入口，并保留 Android/单窗口模块回退；运行 `flutter test` 覆盖 `venire_shell_ui` 窗口服务测试。

## 2. Ptilo 站点窗口与选择器

- [x] 2.1 扩展工作区选择器的可选“在新窗口打开”模式，保持调用方未启用时原行为不变；运行工作区选择器 Widget 测试覆盖鼠标、键盘和窄屏。
- [x] 2.2 将 Ptilo 规范站点身份接入窗口目标，物化虚拟站点并提供站点选择入口；运行站点 catalog 与窗口路由测试验证重复请求聚焦既有窗口。
- [x] 2.3 为站点窗口绑定独立 registry、导航和会话，并阻止窗口级站点选择写入全局活动站点；运行 registry 与 Ptilo workspace 测试验证两个窗口并行及跨站点跳转。
- [x] 2.4 将共享设置/全局服务绑定调整为多窗口安全生命周期，并加入窗口启动队列、重复任务合并与站点窗预热裁剪；运行并发测试验证关闭窗口只取消其独占任务且活动窗口优先。

## 3. 集成验证

- [x] 3.1 运行受影响包的 `flutter analyze` 与定向测试，并验证单窗口回退。完整 Ptilo analyze 报 102 项发现，改动相关文件定向分析通过。Flutter stable 3.50.0 显示 `enable-windowing: Unavailable`，真实桌面检查保留未完成。
- [x] 3.2 检查新增源码和配置均少于 1000 行，复核 `venire.DESIGN` 未规定站点窗口动作的独立视觉样式并沿用现有选择器组件，运行 `openspec validate --specs --strict`。

- [ ] 3.3 接通聚合壳双窗口参数，修正 macOS 单引擎多窗口启动顺序，验证 Rossi、Ptilo 和独立站点窗口共存及菜单聚焦。

- [ ] 3.4 增加 macOS 菜单和设置操作，验证原生标签页合并、拆分及标题栏设置联动。

## Out of Scope

- Android、iOS、Web 的每站点多任务/多窗口实现。
- Ptilo 后端数据格式、Rust 迁移账本或 Flutter SDK channel 发布策略变更。
