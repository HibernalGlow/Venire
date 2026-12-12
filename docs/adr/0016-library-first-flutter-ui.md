# ADR-0016：Flutter UI 库优先，禁止手搓标准控件

- 状态：已采纳
- 日期：2026-12-05
- 相关：[ADR-0005](./0005-shared-ui-packages-and-fushi-md3e.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0008](./0008-pluggable-design-system-themes.md)、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)

## 决策

覆盖所有自有 Flutter 应用壳、业务模块及公共包。按钮、图标按钮、分段选择、列表组、卡片、开关、菜单、滑块、导航等标准控件，有现成且符合要求的实现就必须复用。旧实现按功能区域替换，不因正在工作的迁移而重写无关布局或业务状态。

1. 优先复用 Venire 已有公共组件。Expressive 组件先查仓库已依赖的 `material_3_expressive` 和 `m3e_collection`，新的共享接入由 `venire_design_system` 对外提供；已在使用的组件不因名称重叠而被批量换库。若不需要 Expressive 专有行为，Flutter SDK 已满足要求时直接用 SDK。
2. 用库的主题、尺寸、内容槽和状态参数适配。严禁用 `Material + InkWell`、`GestureDetector + Container`、固定圆角或自建动画重写同等的标准控件。业务代码保留文案、内容、布局及动作绑定，不复制组件实现。
3. 禁止因单一控件叠装一套组件库。只有现有方案存在可复现缺口，且核对新依赖源码、许可、平台、维护和交互语义后，才可在公共包引入。备选包有组件同名、主题体系冲突，或仅展示静态效果，不构成引入理由。
4. 只在确实没有等价能力时允许定制，例如媒体阅读画布手势、工作区拖拽驻留与产品特有布局。评审须记录候选组件、不能覆盖的行为、为什么不能只组合已有组件，并为必要实现提供测试；通用缺口在公共包做最小适配，不允许各模块复制。

## 验收

- 核对使用的版本和实际 API。组件包装层不得接管库已有的按压、焦点、悬停、选中、形状或弹簧。
- 检查操作语义：原点击、长按、取消、选中、禁用、键盘/焦点和无障碍行为均不得回退；有后端接线的场景保留原真实读写回调。核对桌面和紧凑尺寸，不靠扩行高或缩掉内容掩盖问题。
- 设置列表核对整组首尾轮廓、行间接缝、按下/释放及持久选中。选中行变形与相邻行联动是两个不同的验收项。`MEListGroup`（`expressive_ui_kit` 0.3.2）只分配静态列表位置，不协调相邻行按压形状；公共包 `VenireSettingsToggleList` 基于已存在的 `M3EList.borderRadiusBuilder` 与原生 `M3ECardRadiusMotion` 协调按压行与上下相邻行对向圆角（并在 `VenireExpressiveThemeBridge` 将 `listTheme.cardList.radiusSpring` 对齐为临界阻尼 `M3EMotion.aospSpatial`），已在 `expressive_settings_list_test.dart` 验证按下联动、松开复位与禁用行隔离。
- 按 ADR-0006 验证；Ptilo 迁移以 `task verify:migration` 和对应行为/视觉证据为准，不能因改用了现成库就升级账本状态。

## 已验证的选型边界

- 侧栏切换器长按会立即替换当前侧栏，`material_3_expressive` 1.2.3 的 `M3EButton` 在旧按钮卸载后仍可能收到同一次手势的 pointer-up，访问已释放的 notifier。此入口使用 Flutter `FilledButton.tonal` 承担点击和长按，右键仅由薄适配接线；不移植上游的指针或动画实现。
- Flutter 各包的组件测试从各自的包目录运行，保证第三方组件所需的 shader 等资源进入测试包。不要为了从工作区根目录跑测试而关闭组件的交互反馈。
- 阅读画布、工作区气泡/泳道、卡片栈回顾优先复用各自已有公共宿主或引擎。不能因为发现 `GestureDetector` 就认定需要换成按钮；拖拽、缩放、二次点击和页面导航必须分开审查。
- Flutter `ThemeData` 和上游 `material_ui` 的主题类型不同。Ptilo 通过 `VenireExpressiveThemeBridge` 一处适配宿主色板与字型，并将 `listTheme.cardList.radiusSpring` 对齐为临界阻尼 `M3EMotion.aospSpatial`，禁止逐页另建默认色板；深浅色、用户色板、AMOLED 颜色沿用宿主。
- 几何形状容器优先使用 `material_3_expressive` 导出的 `M3EShapeContainer`（如 `M3EShapeContainer.cookie7Sided`），避免因 `m3e_collection`（`material_new_shapes`）与 `m3_expressive` 两套独立 `RoundedPolygon` 类型混用而在工程内拷贝 `MaterialShapeBorder` 源码。

### 手机悬浮底栏

- Compose 真源 `PtiloNavigationDock.kt` 的 `HorizontalFloatingToolbar` 外壳内，选中项由 `AnimatedVisibility` 水平展开或收拢，使用 `defaultSpatialSpec`；不是固定宽度的目的地，也不是整条工具栏展开。
- 检查 `material_3_expressive` 1.2.3 与 `ref/morph_expressive` 的宽版导航：允许选中才显示标签，仍为各目的地预留同宽槽位。`expressive_ui_kit` 0.3.2 的 `MENavigationBar` 同样不是选中项让位伸缩；其悬浮工具栏不是这类导航。`google_nav_bar` 5.0.7 有展开，却在切换动画期间显式锁定点击，不能用于快速反向切换。
- `venire_design_system` 采用 MIT 授权的 `salomon_bottom_bar` 3.3.2。它以外部索引驱动同一行中各项的宽度和标签透明度，不锁点击，不接管路由。公共包装只提供悬浮表面、安全区、主题角色、无障碍标签和窄屏适配；动画由库执行。标签槽在超大文字下无法容纳内容时回退到 SDK `NavigationBar`，非底栏路由用无选中态的 SDK 图标按钮。
- 验收覆盖 360/390 dp 下展开与收拢的中间帧、相邻项位置、动画中反向点击、非底栏路由、键盘与读屏语义、减少动效及放大文字。该版本用缓动和 tonal 选中背景，不是 Compose 的弹簧与按压变形；发布较久且标签槽高度固定，因此锁定版本，不在业务模块复制其实现。实机动效与原版视觉对账尚未完成。

### 发现页下拉刷新

- `m3_expressive` 的 `M3RefreshIndicator` 可设距离，却没有通知过滤或从顶部起手的选项；Flutter `RefreshIndicator` 支持从边缘起手，距离随视口计算，不可单独配置。发现页改用现有 `material_3_expressive` 1.2.3 的 `M3ERefreshIndicator.contained`，由组件负责拖拽反馈、动画和刷新周期。
- 上游的 `onEdge` 仍允许在普通拖拽中途越过顶部后才开始刷新。公共包 `VenireTopEdgeRefresh` 只放行主滚动区从顶部开始的拖拽，保留宿主滚动物理和输入设备；发现页把组件的有效拉距设为 160 逻辑像素。`ptilo_discover_refresh_test.dart` 验证回顶后须重新下拉、短拉和反向收手取消、桌面滚轮不触发，以及达标松手才调用原后端刷新路径。

### 艺术作品详情画布与底栏滚动交接

- CMP 的 `SpatialAdaptiveGestures.kt` 在底栏展开后，将上推和从列表非顶端起手的纵拖交给列表；从顶端下拉则还原画布。同一拖动锁定后，每次增量作用于当前夹紧位置。
- Flutter `SingleChildScrollView` 负责原生手势识别、滚动物理和惯性。`NestedScrollView` 用于协调两个滚动位置，刷新指示器则在达标时触发操作；两者都不能把这一整段顶端拖动交给非滚动的主图几何。`venire_bento_detail` 的 `DetailEdgeDragScrollController` 仅在手势从顶端向外起步时转发 `Drag` 生命周期，仍由原来的 `SpatialAdaptiveEngine` 和 `VenireMotion` 决定状态与吸附，不新增识别器或重写列表控件。
- `ptilo_detail_vertical_drag_test.dart` 覆盖解码缓存键稳定、主图淡出后同手反向、点图打开阅读器以及列表滚动与顶端还原的交接。Widget 测试不替代双端实机帧时间对照。

### 作品多图轮播

- `VenireExpressiveCarousel` 直接复用 Flutter 官方 `CarouselView` / `CarouselView.weighted`，由 SDK 负责加权尺寸变化、超椭圆裁切、手势和吸附，不在业务页自写 `ScrollPhysics`、RenderObject 或几何停靠。
- `venire_bento_detail` 的 `CenteredMediaCarousel` 默认使用官方 weighted `[1,8,1]`：中间页显示左、右两张收窄的超椭圆露边，首页和尾页由真实子项边界自然裁掉不存在的一侧；两页场景切换为 `[8,1]` / `[1,8]`。`MediaCarouselLayout.leading` 仅作为兼容入口保留旧的一侧主图模式。
- `centered_media_carousel_test.dart` 检查中间页双侧 Expressive 露边、首尾切换、露边二次点击、宽度变化和兼容模式；`venire_detail_media_view_test.dart` 检查侧栏默认布局和键盘切页。

### 设置容器（避免超长瀑布）

- 设置页的分区组织与预览编辑统一复用 `venire_settings_kit` 的同一组组件，业务模块不得另写容器、气泡定位或引线绘制：
  - `VenireSettingsFocusAccordion`：分区相互独立时使用，同一时刻只展开一个，其余收为摘要行；展开态可受控。
  - `VenireSettingsModeSwitcher`：仅用于多选一（如播放器后端，默认 Rossi），复用 `VenireSettingSegmentedTabs`，默认禁用横滑以免与页面横滑/返回手势冲突。
  - `VenireSettingsLivePreview`：有预览时优先在预览元素上直接编辑，不为每项另加开关行。默认 `overflow: auto` 即「原地优先」：每项先在元素旁原地弹出气泡（按实测尺寸定位，下方不足翻到上方、碰边收回、随滚动跟随；窄屏在预览下方原地展开）；气泡实测仍放不下，或该项在预览画面中不出现（无对应 `VenirePreviewTarget`，引线锚到预览边缘），才退到虚线引线 + 两侧控件卡片（窄屏退化为编号列表）。单项可用 `placement: inline / callout` 固定方式；`overflow: popover / callout` 保留为整体强制模式。隐藏元素保留虚线占位；引线卡片即等价列表视图，承担读屏与键盘路径。
- 组件不持有文案，标题、摘要与无障碍标签由调用方经 slang 传入；持久化仍走调用方原有真实读写（如 Ptilo `PtiloSettingsStore.setValue`）。
- 参考接入：Ptilo 设置「浏览」分区的 `PtiloBrowseSandboxStage`，原 9 个重复开关（足迹、私密收藏、取消收藏、关注、私密关注、相关推荐、三场景已收藏过滤）改在预览中编辑：足迹、私密收藏、关注（内含默认私密关注）、相关推荐、取消收藏与当前场景的已收藏过滤走原地气泡；另外两个场景的过滤在画面中不出现，走引线卡片。分组标题与搜索直达锚点保留。
- 测试：`venire_settings_containers_test.dart`、`venire_settings_popover_layout_test.dart`、`venire_settings_auto_overflow_test.dart` 覆盖 auto 下原地气泡与不出现项走引线、单开折叠、多选一往返、气泡弹出/Esc 关闭/窄屏内联、跟随滚动与翻转、callout 隐藏标记。尚未完成：Ptilo 沙盒的 widget 测试（`tmp_stage_preview_test.dart` 因既有构造参数过期无法编译）、真机原版/Venire 截图对账、`ModeSwitcher` 测高副本对有状态页面的影响验证。
