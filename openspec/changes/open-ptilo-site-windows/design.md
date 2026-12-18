# Design

## Context

见 proposal.md - Why。当前 Venire 桌面宿主已使用单个 Flutter Engine 和 `ViewCollection` 管理 `WindowController`，窗口表以模块 ID 为键。Ptilo 的每个工作区 Widget 有独立控制器，但共享一个 `PtiloCoreClient` 与 `PtiloSettingsStore`；站点注册表的 `switchTo` 会调用后端全局工作区切换。窗口扩容必须保留单引擎资源模型，并隔离各窗口活动站点。

## Goals / Non-Goals

**Goals:**

- 让共享窗口宿主能以 `(moduleId, instanceId)` 标识同一模块的多个实例，同时保留现有按模块打开接口。
- 将 Ptilo 规范站点键传入站点窗口，窗口内的导航/会话归属当前站点；从站点窗选择其他站点时，路由到另一个窗口。
- 共享一个后端客户端和设置写入队列，窗口活动站点留在各自的注册表状态中。
- 合并重复窗口打开请求，限制额外窗口启动时的繁重任务，并避免重复图片/阅读器预热。
- 不可用 Flutter windowing 的目标继续使用原有站点切换方式。

**Non-Goals:**

- 站点窗口以外的模块多实例、Android 多任务栈改造或跨进程窗口同步。
- 改造 Ptilo Rust 数据模型、账号隔离、同步协议或共享设置键的既有语义。
- 将 Flutter windowing 实验性接口封装成稳定发布契约。

## Decisions

1. **以通用窗口目标作为宿主键。** 在 `venire_shell_ui` 增加值语义窗口目标，包含模块 ID 与可选实例 ID。原有 `openModuleWindow(moduleId)` 保留并映射到无实例目标。`WindowController`、shell controller、焦点与关闭回调均按目标键索引。可选的窗口化模块构建契约接收实例 ID，避免 Venire 宿主依赖 Ptilo 领域类型。

2. **站点窗口使用规范化工作区身份。** Ptilo 选择器先把虚拟直达项物化为既有单站工作区，再以 canonical site key 打开窗口。窗口映射使用规范 site key 做去重，显示名称仍从站点工作区解析。重开已存在的目标只激活已有控制器。

3. **站点窗口在本地注册表中固定当前站点。** Ptilo 窗口构建器接收 workspace ID。刷新共享工作区定义后，仅在当前窗口的 registry 中选择该工作区。窗口内改选其他站点时请求宿主打开目标窗口，不调用会写入后端全局 active workspace 的 `switchTo`。会话继续按既有 workspace ID 持久化。

4. **保留单引擎和共享后端资源。** 多站点窗口不创建新的 Flutter Engine、`PtiloCoreClient` 或设置后端。现有 `PtiloSettingsStore` 按键串行写入继续作为共享偏好写入顺序；各窗口保留独立的页面控制器和 registry。设置写入回调按窗口 owner 登记，各窗口依据当前 view focus 决定是否调度全局同步；关闭一个窗口只移除它自己的回调。QJS 网络设置与 Quick Review 配置绑定也按 owner 登记，关闭一个窗口不会解除其他窗口仍在使用的共享绑定。

5. **给窗口启动加队列和任务合并。** 模块级 startup coordinator 将并行初始化限制为两个任务，并按最近获焦的站点调整待处理任务顺序。相同任务键共享 Future 与消费者登记，关闭一个窗口只取消它独占的排队工作；运行中工作通过取消标记在异步边界停止后续 UI 操作。共享设置 hydration 与相同窗口目标打开继续复用既有进行中任务。站点窗口不启动另一个完整发现货架，也不在启动后重复预热阅读器；阅读器仅在用户显式进入相关内容时按需预热。复用 Flutter image cache 与现有 Ptilo 缓存。

6. **复用现有站点选择器并增加窗口动作。** 在 `venire_design_system` 的站点选择舞台提供可选的“在新窗口打开”选择模式；调用方未提供窗口回调时，视觉与行为保持原样。沿用 `venire.DESIGN` 的工作区切换模式、组件和无障碍目标，不改写 DESIGN 契约。

7. **使用已接入的 Flutter 桌面 windowing API。** 继续使用现有 `WindowController`、`Window` 和 `ViewCollection` 路径，避免引入多窗口插件或原生并行窗口真源。当前 Flutter SDK 3.50.0 stable 把此 API 标记为实验性，并且 `enable-windowing` 在该 channel 不可用；能力门控继续保证默认回退，真实窗口验收需在 main channel 且开启 feature flag 的桌面环境完成。

## Risks / Trade-offs

- [Flutter windowing API 可能在 patch 版本中变化，且当前 stable 无法运行] → 将内部 API 使用集中在现有 `venire_shell_ui` 边界，保留单窗口回退，并把当前 SDK 下的真实桌面验收标为未完成。
- [同一 Flutter Engine 中的窗口共享应用生命周期通知] → 使用 `didChangeViewFocus` 识别当前 Ptilo 视图，只由前台窗口处理恢复同步和启动优先级。
- [多个视图共享单个设置 store 的监听器可能互相覆盖] → 把单例注册移到模块生命周期，或使用带订阅令牌的引用计数；窗口销毁只释放自己的订阅。
- [每个站点窗口仍然有自己的页面控制器和部分网络读取] → 通过启动队列、站点身份去重、共享 hydration 与跳过无关预热限制负载；用不同站点并行打开测试核对请求数和帧时间。
- [一处共享工作区删除时可能仍有窗口引用] → 删除动作需通知窗口宿主，现有打开窗口继续到安全关闭或明确显示不可用状态；不得把窗口 ID 与可变显示名称绑定。

## Migration Plan

1. 先扩展通用窗口目标与窗口化模块构建契约，保持现有模块窗口调用兼容。
2. 为 Ptilo 添加站点窗口入口、局部 registry 选择和站点窗口生命周期协调。
3. 增加选择器操作、重复打开/关闭/并发启动测试，并运行现有窗口与站点测试。
4. 在支持 Flutter windowing 的桌面 main-channel SDK 上做真实多窗口运行验证；若实验 API 暂不可用，单窗口模式保持默认且既有功能继续可用。

## Out of Scope

- 改造应用自动更新、Flutter SDK channel 管理或 CI 发布渠道。
- 更改现有 sidebar material、站点网络设置或账号系统。

## macOS 窗口布局与外观

聚合壳将已注册的 Flutter 视图关联到对应的 NSWindow，按窗口应用标题栏、材质与拖动操作。所有窗口订阅同一份标题栏设置。工作区菜单打开或聚焦主窗口，窗口菜单和导航设置提供合并与拆分。合并使用 AppKit 原生标签页，保留每个 WindowController、Flutter 视图及导航树。隐藏的启动窗口、对话框和系统面板不参与。
