---
id: doc-7
title: "spec: navigation"
---
# navigation Specification

## Purpose
定义 Venire 的顶层工作区切换契约与 Ptilo 模块的主导航结构。只描述跨模块/跨页面的导航行为；页面内部布局与视觉见 venire.DESIGN 与各模块规格。

## Requirements

### Requirement: 顶层工作区保活切换
系统 SHALL 以保活方式切换顶层工作区：切走的模块 SHALL 保留其状态而不被销毁或重载；顶层 SHALL NOT 使用页面路由栈驱动工作区切换。

#### Scenario: 在两个顶层工作区间切换
- **WHEN** 用户从 Rossi 工作区切换到 Ptilo 工作区再切回
- **THEN** 两个工作区 SHALL 都保持挂载（IndexedStack 式保活），切回时 SHALL 保留切换前的滚动位置、表单状态与播放进度

#### Scenario: 通过控制器切换
- **WHEN** 模块或系统菜单请求切换工作区
- **THEN** 系统 SHALL 经统一外壳控制器更新活动模块，并同步导航选中态；切换 SHALL NOT 触发目标工作区的重新初始化

### Requirement: Ptilo 主导航 Tab 集合
Ptilo 工作区 SHALL 提供一组固定的主导航 Tab，其集合与顺序 SHALL 与原版 Ptilo 导航保持一致；每个 Tab SHALL 具有选中/未选中两态，并支持桌面、平板、手机三态布局。

#### Scenario: 遍历主导航 Tab
- **WHEN** 用户查看 Ptilo 主导航
- **THEN** 系统 SHALL 展示推荐、发现、榜单、动态、搜索、收藏、留存、收件、回顾、数据、我的、下载、设置共 13 个 Tab，顺序固定

#### Scenario: 切换 Tab 状态表现
- **WHEN** 用户选中或取消选中一个 Tab
- **THEN** 该 Tab SHALL 在选中态使用填充图标、未选中态使用描边图标，并遵循 venire.DESIGN 的 floating_navigation 组件契约

#### Scenario: 不同屏幕尺寸下的导航
- **WHEN** 应用在桌面、平板或手机布局下显示主导航
- **THEN** 系统 SHALL 按对应布局模式显示完整或精简的 Tab 集合，且所有 Tab SHALL 可达

### Requirement: 紧凑布局随列表滚动收起导航
Ptilo 与 Rossi 的紧凑布局 SHALL 分别读取 `navigation.topBarHideOnScroll` 和 `navigation.bottomBarHideOnScroll`，两项默认开启。缺少底栏设置时沿用旧的 `navigation.autoHideBottomBar` 偏好。

#### Scenario: 上滑浏览与反向恢复
- **WHEN** 主纵向列表单次向后浏览的偏移增量大于 10 个逻辑像素
- **THEN** 系统 SHALL 收起启用隐藏的标题栏和底部 Dock，释放占位并保留安全区。反向增量大于 10 或回到顶部时 SHALL 恢复显示。横向滑动、回弹和仅由视口扩展引起的偏移修正不触发切换。

#### Scenario: 切换主列表与输入
- **WHEN** 用户切换工作区、标签或进入新的主列表
- **THEN** 导航 SHALL 以展开状态开始。键盘出现时底栏继续避让输入法，详情与阅读器独立管理各自的工具栏。

### Requirement: Rossi 普通漫画详情的当前页全屏
Rossi SHALL 在漫画详情的站点设置中提供「当前页全屏」，默认关闭并在整站共用。开启「此漫画源单独设置」的来源使用独立偏好。阅读器和悬浮台各自管理窗口。

#### Scenario: 普通详情切换全屏
- **WHEN** 用户在普通漫画详情开启当前页全屏
- **THEN** 详情 SHALL 占满当前工作区，隐藏站点标题、页面栏和主导航，保留返回及详情设置。切换不创建悬浮台、不重置预览页码。关闭后恢复原有导航布局和滚动避让。

#### Scenario: 离开详情或进入悬浮台
- **WHEN** 用户返回列表、跳转至标签搜索或把详情放入悬浮台
- **THEN** 目标页面 SHALL 按自己的导航规则显示。悬浮台的窗口切换 SHALL 不改写普通详情的全屏偏好。
