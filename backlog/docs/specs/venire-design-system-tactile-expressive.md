---
id: doc-13
title: "spec: venire-design-system-tactile-expressive"
---
# venire-design-system-tactile-expressive Specification

## Purpose
定义 `venire_design_system` 中四套新增触感表现力原语的行为、跨端形态与可访问性契约。所有视觉数值均以仓库根 `venire.DESIGN` 点路径为准，不在本规格中硬编码或复制 token 数值。

## Requirements

### Requirement: 独立触感浮空积木底栏与跨端收拢
系统 SHALL 提供 `components.tactile_dock_cluster` 原语，用于在存在后台活跃任务或常驻工作区气泡时提供无外框包裹的独立几何触感控件簇，并按屏幕形态在触控端浮空、在平板与桌面端自动收拢进侧栏。

#### Scenario: 手机端呈现独立触感积木
- **WHEN** 设备处于 Compact 触控宽度且存在活跃后台任务或常驻气泡
- **THEN** 底栏上方 SHALL 以 `patterns.unboxed_tactile_cluster` 渲染 3 至 4 枚无统一外框包裹的独立几何零件（辅助圆键、圆角实时缩略图、主控超圆角方键、次动作圆角方键），遵循 `components.tactile_dock_cluster` 的状态与形状契约，且不堆叠冗余文本跑马灯

#### Scenario: 平板与桌面端自动收拢进侧栏
- **WHEN** 窗口宽度进入平板横屏或桌面端布局
- **THEN** 该控件簇 SHALL NOT 浮空遮挡主内容区，而 SHALL 自动收拢至左侧常驻 Navigation Rail 或 Sidebar 底部槽位，并切换为 `components.desktop_interaction_layer` 的交互态层

#### Scenario: 工作区气泡随导航布局切换
- **WHEN** 展开或收起左侧常驻导航栏
- **THEN** 工作区气泡 SHALL 留在导航栏底部，随栏宽切换列表与头像，不在页面顶栏、更多菜单或内容上方重复显示
- **WHEN** 窗口切回底栏导航
- **THEN** 气泡 SHALL 恢复移动端的顶栏、底栏或悬浮偏好，保留工作区与选中状态
- **WHEN** 打开顶部功能区设置并切换桌面端与移动端预览
- **THEN** 初始视图 SHALL 匹配当前导航布局。桌面端显示自动停靠位置，移动端可修改气泡摆位。切换预览不移动实际导航栏，单独编辑桌面顶栏不覆盖移动端气泡偏好与按钮位置
- **AND** 视图选择沿用分段按钮的悬停、按压与选中反馈，位置说明即时替换。侧栏展开与收起复用 `navWorkspace`，气泡选择与拖放复用原有反馈，减弱动态效果时直接显示终态，无新增循环动效

#### Scenario: 无障碍目标尺寸与降级
- **WHEN** 用户开启系统减弱动态效果或进行单手触控操作
- **THEN** 每枚独立零件的可点击目标 SHALL 满足 `policy.a11y.target_size`，且按压形变遵循 `tokens.motion.reduced_motion` 与临界阻尼零过冲约束

### Requirement: 桌面端原生交互手感与锚点浮层
系统 SHALL 提供 `components.desktop_interaction_layer` 与 `patterns.desktop_instant_feel` 契约，在桌面端剥离移动端水波纹、悬停弹跳与底部抽屉习惯，统一为即时绘制态层、外扩不裁剪文字态层、常驻胶囊滚动条及锚点浮层/紧凑右键菜单。

#### Scenario: 桌面端悬停与按压反馈
- **WHEN** 指针在桌面端控件或封面卡片上悬停或按下
- **THEN** 控件 SHALL 禁用 Material Ripple 与悬停回弹，并按 `tokens.desktop_feel` 的绘制态层规则即时呈现悬停与按压反馈；若卡片包含贴边文字，态层 SHALL 支持外扩而不裁剪边缘文字

#### Scenario: 桌面端滚动条与动态取色切换
- **WHEN** 桌面端长列表滚动或切换主内容动态主题种子
- **THEN** 滚动条 SHALL 按 `tokens.desktop_feel` 渲染为常驻胶囊并在悬停时瞬切不透明度；桌面端切换内容主题种子时 SHALL 采用单帧直切而非整窗长时渐变

#### Scenario: 桌面端弹出菜单与工具浮层
- **WHEN** 桌面端触发设置浮层、选项菜单或右键菜单
- **THEN** 系统 SHALL 使用 `components.desktop_interaction_layer` 定义的锚点浮层或紧凑右键菜单（带边缘自动翻转与防越界约束），SHALL NOT 弹出移动端样式的 BottomSheet

### Requirement: 隐喻可视化粗分段滑块与非模态侧边抽屉
系统 SHALL 提供 `components.metaphor_segmented_slider` 与 `components.non_modal_side_drawer` 原语，用于在阅读器与设置页调节离散档位参数时，提供大字号当前值、隐喻可视化图示、粗分段 Detent 滑块、带 Glyph 图标的底部 Connected Group，以及不遮挡主画面的非模态侧边抽屉。

#### Scenario: 调节离散档位参数
- **WHEN** 用户在支持离散档位的调参面板拖动或点按分段滑块
- **THEN** 面板 SHALL 按 `components.metaphor_segmented_slider` 同步更新大字号当前值、对应隐喻可视化状态（如点阵密度或形变残影）与 Detent 刻度吸附；若底部附带互斥选项组，该组 SHALL 为包含 Glyph 图标的 Connected Button Group

#### Scenario: 横屏与桌面端非模态打开侧边抽屉
- **WHEN** 用户在阅读器或播放器横屏/桌面视图打开参数调节抽屉
- **THEN** 系统 SHALL 按 `components.non_modal_side_drawer` 与 `patterns.non_modal_in_place_adjustment` 从右侧滑入抽屉，同时让主画面向左侧温和退让并保持可见，SHALL NOT 覆盖全屏暗色模态遮罩

#### Scenario: 减弱动效与键盘调节
- **WHEN** 用户启用减弱动效或使用键盘方向键调节档位
- **THEN** 滑块与抽屉 SHALL 按 `tokens.motion.reduced_motion` 收敛动效，并支持逐步切换档位且同步播报当前值语义标签

### Requirement: 实体语义形状体系与封面取色 Bento 卡片
系统 SHALL 提供 `tokens.entity_shapes`、`tokens.surface_tint` 与 `components.cover_tinted_bento_card` 契约，在全站统一内容实体的几何轮廓语义，并为榜单与发现卡片提供封面取色染色底板、荣誉名次印章及底部 Connected 互动条。

#### Scenario: 跨模块实体形状一致映射
- **WHEN** 任意模块渲染图包/专辑、单图/创作者、收藏夹/标签池、评分/荣誉/选中态或破坏性清除态
- **THEN** 控件 SHALL 按 `tokens.entity_shapes` 与 `patterns.entity_semantic_shapes` 映射对应语义轮廓，且不得引入弹簧过冲导致的负圆角渲染异常

#### Scenario: 封面取色 Bento 卡片与对比度护栏
- **WHEN** 渲染榜单英雄卡或封面染色卡片
- **THEN** 卡片容器 SHALL 按 `tokens.surface_tint` 的混合比例与暗色冷静容器护栏派生底色，前景文字与色带标签 SHALL 满足对比度底线；名次或荣誉印章 SHALL 使用对应语义多边形轮廓

#### Scenario: 卡片底部互动栏收束
- **WHEN** 信息流或作品卡片展示多个并列互动操作（如收藏、下载、翻译、分享）
- **THEN** 互动操作 SHALL 按 `components.cover_tinted_bento_card` 收拢为带 Glyph 图标的 Connected Button Group，而非松散无收束的孤立图标行
