# Flutter Design System → nsh-m3 0.3.3 AST 映射

状态：只读源码映射，未改源代码、依赖、共享入口或迁移账本。映射目标是将 Flutter Design System 的组件/主题节点归一到 `nsh-m3` 原语，再保留必要的 Venire 领域语义。

## 版本与证据边界

- 本仓 `nsh/workbench/nsh.json` 与 `nsh/workbench/nsh.lock` 已锁 `nsh-m3 0.3.3`。运行 CLI 实测为 `nsh 0.11.1 (9b9260c)`。
- 锁内 package 源码元数据 `~/.nsh/nshms/nsh-m3/0.3.3/nsh.json` 声明 `nsh >=0.11.1`。该版本 `Cargo.toml` 依赖 `nsh-core 0.11.1`、`nsh-base 0.11.1`；本仓 native extension 的 Cargo.lock 分别锁到 `nsh-core 0.11.1`、`nsh-base 0.11.1`。版本线兼容已由清单、锁文件和包元数据确认。当前没有证明所有 Venire native extension 已依赖或编译 `nsh-m3`。
- 0.3.3 实际 Rust 导出以 `~/.nsh/nshms/nsh-m3/0.3.3/src/lib.rs` 为准，TSX 类型以现存 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 为准。源码注册包含 `ThemeProvider`、`M3` 与下文列出的控件。`nsh.json` 给出六个 Material Symbols TSX 子路径。
- docs.rs/搜索缓存仍可能显示 0.3.0。本映射不以缓存版本页补全 0.3.3 的 API；未列出的属性/状态不推定存在。
- Flutter Design System 没有发现独立、显式命名的 Design System AST 类型。下表将其“AST 节点”限定为公开组件、主题/token 入口和领域组件族。共 **28 个映射节点**，不是对 Flutter 全部私有类或页面节点的枚举。

## 映射表

| # | Flutter AST 节点 / 源码路径 | 组件或主题职责 | nsh-m3 0.3.3 对应项 / API（已核实） | 映射方式 | 必须保留的状态与行为 | 验证建议 |
|---:|---|---|---|---|---|---|
| 1 | `ExpressiveThemePack`；`src/venire_theme.dart` | Calm/Expressive 主题构造、light/dark、seed 与系统方案 | `ThemeProvider`；props `seed`, `scheme`, `contrast`, `colors`, `theme`, `shapes`, `typography`, `components`；`M3.theme(ThemeOptions)` 返回含 light/dark CSS vars 的 `M3Theme` | 组合 + 薄适配 | preset 选择、主题模式、OLED 暗面、Venire role override；NSH provider 支持系统 palette、seed 生成及精确 role override，但两端配色生成算法相同未被验证 | 比较两个 brightness 下全部语义色角色，另验 seed preset 与 system fallback |
| 2 | `VenireEnergyTheme` / `VenireEnergyThemePack`；`src/energy/venire_energy_theme.dart`, `src/energy/venire_energy_theme_pack.dart` | Energy 主题扩展、强调色、表面与专属状态 | `ThemeProvider` + `ColorOverrides` / `M3Theme`; 通用控件可使用 `Button`, `Card`, `Chip`, `Shape`, `Icon` | 组合 + 领域薄适配 | Energy token、色彩层级、shader/光效开关、Energy UI 状态属于 Venire 领域；`nsh-m3` 无已核实的 Energy theme pack 等价物 | 对比 Energy light/dark role map；检查 effect tier 开关与 reduce-motion |
| 3 | `VenireSystemColorsBuilder`, `VenireColorScope`；`src/venire_system_colors.dart` | 平台动态配色采集，宿主作用域复用 light/dark 配色 | `ThemeProvider` 在未传 `seed` 且传 `scheme` 或 `contrast` 时使用 `Theme::from_system`; 未触发生成时继承 app/parent theme。`M3.theme` 生成 seed palette | 薄适配 | Flutter builder 的 inherited scope、防重复平台 channel 查询、缺失系统色 fallback；NSH app/system theme 的宿主采集与缓存生命周期不是组件 API | mock 系统色可用/不可用、嵌套宿主、light/dark 切换，确认不重复采集 |
| 4 | `VenirePalettePreset`, `VenireEnergyTokens`；`src/venire_theme.dart`, `src/energy/venire_energy_tokens.dart` | seed palette 和产品命名语义 | `ThemeOptions.seed`, `scheme`, `contrast`; `SchemeVariant` 包含 `tonalSpot`, `neutral`, `vibrant`, `expressive`, `fidelity` | 直接输入 + 薄适配 | 各 preset 的 seed 值、命名、Energy 特殊色与当前默认项 | 用相同 seed 生成预览并对照各 role；核对精确覆写是否覆盖由 seed 生成的 role |
| 5 | `VenireDesignTokens`, `VenireMotionTheme`；`src/theme_pack.dart`, `src/motion/venire_motion_theme.dart` | 主题扩展、字体和动效参数随 theme/tier 更新 | `Typography`, `TypographyToken`, `ThemeProvider.typography`; `M3.typography(token)` | 组合 | Flutter breakpoint 字号、宿主字体透传、Emphasized 角色、motion tier 与 accessibility flag | 建立 phone/tablet/desktop × light/dark 样本；核对 NSH 字号、字重和字体 fallback |
| 6 | `VenireShapes`、`RoundedSuperellipseBorder`；`src/expressive_shapes.dart` | 连续圆角、分段列表形状、表面半径 | `ShapeToken`, `Shapes`, `M3.radius(token, extent)`；组件 Shape API 使用 MaterialShape | **缺口 + 薄适配** | Flutter 明确使用 superellipse 曲线，含 per-corner 连续边界；NSH 已核实角半径 token，不等同 superellipse border | 做轮廓截图/边缘像素对照；协调者决定接受圆角差异还是实现最小 superellipse 绘制适配 |
| 7 | `VenireExpressiveShapes`, `M3EShapeKind`；`src/expressive_shapes.dart` | 35 种 Expressive shape 注册、语义标签、widget-friendly pool、random token | `MaterialShape::ALL`（35 项）、TSX `MaterialShape`、`Shape`；`Shape` 在 shape 改变时弹簧 morph，reduce motion 时停用 | 直接 + 薄适配 | Venire 中英文标签、语义用途、持久化 token、确定性 random 选择及 widget-friendly 筛选 | 对比 35 项名称与几何；持久化 round trip；shape 更新及 reduce-motion 截图 |
| 8 | `VenireSpringCurve`, `VenireMotion`；`src/expressive_motion.dart` | spring simulation、空间/效果动效和时长 | TSX `MotionToken`, `M3.motion(token)`, `M3.layoutSpring(token)`；Rust 为 `MotionToken`, `M3::motion`, `M3::layout_spring`；NSH token 列表含 spatial/effects 六项 | **组合，存在参数差异** | Venire 默认 spatial `k=380,m=1,c≈39` 为临界阻尼且无过冲；NSH `DefaultSpatial` `k=380,m=1,ζ=0.8`，会保留空间弹簧的回弹特性 | 验收前逐 token 比较物理参数、overshoot、停止条件和持续时间；不能只按 token 名配对 |
| 9 | `VenireMotionTier`, `VenireMotionSpec`, `VenireAutoMotion`；`src/venire_motion_tier.dart`, `src/motion/venire_motion_role.dart` | rich/reduced/off、语义 motion role、ticker/动画关闭与交互反馈 | NSH `reduce_motion()` 在 `Shape` 内已被使用；`MotionToken` 和 TSX `M3.layoutSpring` / Rust `M3::layout_spring` 提供固定 preset | **薄适配 / 缺口** | Venire tier 对 shader、弹性按压、列表插入、拖拽等跨组件开关及 reduced duration 的统一语义；不能仅依赖 shape 的 reduce-motion 分支 | 覆盖系统 reduce motion 与三个 Venire tier；验证 off 时无 ticker、拖拽/按压降级一致 |
| 10 | `Glyph`, `AppGlyphs`, `AnimatedGlyphIcon`, `MorphingGlyph`；`lib/icons.dart`, `src/icons/*` | Material 与产品自绘 glyph、语义别名、选中态切换 | `Icon`, `IconProps`, `IconColor`, `MaterialSymbol`, `draw`; TSX exports `nsh-m3/icons/{filled,outlined,rounded,rounded-filled,sharp,sharp-filled}` | 直接（Material）+ 薄适配（产品 glyph） | 产品自绘矢量路径、语义名兼容表、选中/未选中动画、动态 icon 状态 | 对照使用中的 icon 名称和 style；检查缺失 symbol fallback、尺寸和 tint |
| 11 | `M3EButton`, `CalmButton`, `CalmIconButton`；`calm/calm_button.dart` 与 public barrel | filled/tonal/outlined/text、尺寸、disabled/loading/press | `Button`, `IconButton`; `ButtonVariant`, `ButtonSize`, `ButtonShape`, `ButtonEvent` | 直接 + 薄适配 | Calm danger/ghost 语义、忙碌态和可访问性标签；组件事件需要映射为应用回调 | 对 variant、disabled、loading、pressed、focus 做状态矩阵截图和事件测试 |
| 12 | `M3EButtonGroup`, `ConnectedButtonGroup`；`ui/venire_connected_button_group.dart` | 连续分段、多选/单选、分段形变与邻接压缩 | `ButtonGroup`、`ButtonGroupItem`; `ButtonGroupVariant` 的 `connected`/`standard`；TSX 声明注明 connected spring shape morphing | 直接 + 薄适配 | selection model、首/中/末段轮廓、禁用组合、原有回调次序；验证行为等价不由组件名保证 | 单/多选与边界段状态测试；截图核对邻接压缩、focus ring、RTL |
| 13 | `M3EChip`, `CalmFilterChip`, `CalmInputChip`, `VenireSelectablePill`；`calm/calm_chips.dart`, `ui/venire_chips_and_badges.dart` | filter/assist/input、选择和删除、pill tabs | `Chip`, `Tabs`, `Tab`; `ChipVariant` 有 assist/filter/input/suggestion | 组合 | chip 删除动作、筛选选择状态、Venire pill 的特定 selected morph/颜色规则 | 测试 selected/disabled/removable 状态、键盘及屏幕阅读器语义 |
| 14 | `M3ESwitch`, `M3ECheckbox`, `M3ERadio`, `CalmSwitch`, `CalmTriCheckbox`, `CalmRadioTile`；`calm/calm_controls.dart` | 布尔/三态/单选控件和 tile 布局 | `Switch`, `Checkbox`, `RadioGroup`, `RadioButton` | 直接 + 领域适配 | 三态 `none/include/exclude` 无一对一 Checkbox 证据；RadioTile 的整行点击与选项语义 | 检查 on/off/indeterminate/disabled、整行 hit target 和状态回调 |
| 15 | `M3ESlider`, `M3ERangeSlider`, `CalmSlider`, `VenireControlDial`；`calm/calm_controls.dart`, `ui/venire_control_dial.dart` | 数值/范围选择、刻度、领域旋钮 | `Slider`, `SliderProps`, `SliderValue`, `SliderEvent` | 直接（slider）+ 领域适配（dial） | range values、范围约束、标签和 control dial 的手势/角度语义 | 数值边界、RTL、键盘和 pointer/drag 测试；旋钮保留单独模型 |
| 16 | `CalmTextField`, `CalmTextArea`, Calm dropdown；`calm/calm_text_fields.dart`, `calm/calm_controls.dart` | 输入、校验、文本区和选项下拉 | `TextField`, `SearchBar`, `SearchView`, `Select`, `Combobox` | 组合 | 输入控制器/焦点、校验消息、异步选项、过滤与提交语义 | 空/错/忙/有值状态、IME、键盘导航、异步结果竞态测试 |
| 17 | `CalmAppBar`, page chrome；`calm/calm_layout.dart`, `ui/venire_page_chrome.dart` | 标题栏、导航/操作区和页面 chrome | `AppBar`, `Toolbar` | 组合 | responsive title 布局、宿主插槽、桌面窗口控制与页面导航动作 | phone/desktop 截图；动作与无障碍 label 检查 |
| 18 | `M3ECard`, `CalmCard`, `VenireSurfaceCard`, `VenireInteractiveSurface`, `VenireCollapsibleCard`；`calm/calm_surface.dart`, `ui/venire_surface.dart` | card variant、可交互表面、展开内容、section header | `Card`, `Shape`, `List`, `ListItem`, `Divider` | 组合 + 薄适配 | hover/press、展开折叠状态、分段圆角、信息密度、Venire surface tint | 核对 elevation/outline/shape；展开状态、键盘 focus 与窄宽布局 |
| 19 | `M3EList`, `M3EListItem`, `CalmListTile`, settings list；`calm/calm_surface.dart`, `expressive_settings_list.dart` | 列表行、leading/trailing、dense settings 布局 | `List`, `ListItem`, `Divider` | 组合 | secondary text、toggle/action slot、density、分组间距和语义焦点 | 典型单/双行、选中/禁用、触摸目标和长文本布局 |
| 20 | `CalmUnderlineTabs`, `CalmPillTabs`, `VenireSegmentedTabs`；`calm/calm_navigation.dart`, `ui/venire_chips_and_badges.dart` | underline/pill tabs、选中态和分页内容 | `Tabs`, `Tab`, `NavigationBarItem`（依实际语义选择） | 组合 | 当前 tab、页面 keep-alive、导航/过滤语义，避免将任意 segment 当作路由 | tab 选择、内容保活、焦点移动、窄屏滚动测试 |
| 21 | `CalmBottomNavBar`, `VenireFloatingNavigation`；`calm/calm_navigation.dart`, `venire_floating_navigation.dart` | 底部导航与浮动选中胶囊 | `NavigationBar`, `NavigationBarItem` | 组合 + 薄适配 | 选中胶囊空间 morph、badge、路由栈/返回行为；NSH item 本身不能替代应用导航状态机 | 状态切换截图、route restore、badge 与 focus 验证 |
| 22 | `CalmNavRail`, `CalmSidebarItem`, Venire sidebar/dock/workspace switcher；`calm/calm_navigation.dart`, `src/navigation/*` | rail/sidebar、导航层级、workspace 与 dock | `NavigationRail`, `NavigationRailItem`, `Sidebar`, `SidebarGroup`, `SidebarItem`, `Toolbar` | 组合 + 领域适配 | workspace 切换、用户可定制排序、导航层级、窄轨断点、拖拽和侧栏折叠状态 | 桌面/移动断点；键盘焦点顺序；持久化排序与 route 行为 |
| 23 | `CalmDialogSurface`, `VenireDialogShell`, context menu；`calm/calm_dialog.dart`, `ui/venire_dialog.dart`, `context_menu/venire_context_menu.dart` | dialog、popover/menu、确认和上下文操作 | `Dialog`, `BottomSheet`, `SideSheet`, `Menu`, `ContextMenu`, `Submenu`, `Tooltip` | 组合 + 薄适配 | dismiss reason、焦点陷阱、backdrop、锚点定位、危险操作语义和 menu 模型 | 打开/关闭原因、Escape/back、外点击、焦点回收及窄屏 fallback |
| 24 | Calm feedback/toast、`M3ELoadingIndicator`, progress；`calm/calm_feedback.dart`, `calm/calm_feedback_loading.dart` | info/success/warning/danger、toast 队列、loading/progress | `Snackbar`, `SnackbarHost`, `LoadingIndicator`, `ContainedLoadingIndicator`, `LinearProgressIndicator`, `CircularProgressIndicator` | 组合 | toast 排队/替换/超时、业务错误详情、持续进度与取消；status banner 不是 snackbar 的自动等价物 | 队列、超时、无障碍 live region、indeterminate/determinate 状态验证 |
| 25 | `M3EAvatar`, `CalmBadge`, `VenireBadge`；`calm/calm_chips.dart`, `ui/venire_chips_and_badges.dart` | avatar、状态指示、数字徽标和语义 badge | `Avatar`, `Badge`, `AvatarStatus`, `AvatarTone` | 直接 + 薄适配 | 图像 loading/error/placeholder、产品 badge tone、数字截断和无障碍名称 | loading/error/loaded；长数字及色弱/对比度检查 |
| 26 | adaptive layout、carousel、masonry、page transition；`src/ui/venire_adaptive_layout.dart`, `venire_carousel.dart`, `venire_masonry_grid.dart`, `navigation/venire_page_transitions.dart` | 响应式容器、滚动/列流和页面布局 | `Carousel`, `CarouselItem`, `Shape`, `LayoutAnimation` 可作为局部原语 | 组合 / 领域布局保留 | 断点、瀑布流列宽、分页、滚动恢复和页面转场不是 M3 控件 API 的替代职责 | 各断点布局和滚动状态测试；卡片尺寸变化验证 |
| 27 | Energy widgets、shader 与专属交互；`src/energy/widgets/*`, `src/energy/venire_energy_motion.dart` | Energy canvas、voice beacon、thinking morph、glow、专属输入 | `Shape`, `Icon`, `Button`, `ThemeProvider` 作为外层 primitives | 组合 / 领域逻辑保留 | shader、能量状态机、声音/语音反馈、扫描和发光效果 | 分别验证 shader 可用性、reduce-motion、性能与无障碍替代描述 |
| 28 | Ptilo/产品 glyph resolver、navigation entity shapes、context-menu 模型；`src/icons/venire_glyph_resolver.dart`, `src/expressive_shapes.dart`, `context_menu/venire_context_menu_model.dart` | 跨产品语义映射、标签、对象类型与命令模型 | Material Symbol、`MaterialShape`, `ContextMenu`, `MenuItem` | 薄适配 + 领域逻辑保留 | 产品词汇表、对象/操作授权、持久化 key、动态 command 和别名兼容 | resolver 全量名称覆盖；旧 key 解码；命令状态与事件序列验证 |

## 转换顺序

1. 先以 `ThemeProvider`/`M3.theme` 建立双外观 role 映射，列出 Venire seed、系统色输入、精确 overrides、typography、组件默认值。协调者先定 Venire 是否接受 nsh-m3 palette generation 结果，以及系统色采集由宿主哪一层负责。
2. 建立基础 token adapter，映射 color role、typography、shape radius、motion role。保留 Venire 的 seed/preset 名称与 token 语义，adapter 不自行新增通用 M3 控件。
3. 先迁移低状态的原语和壳层（Button/IconButton、Card、Chip、TextField、Switch/Checkbox/Radio、Badge/Avatar、AppBar/Toolbar），随后迁移 ButtonGroup/List/Tabs/NavigationBar/Rail/Sidebar。
4. 接入 Dialog/Sheet/Menu/Toast 时先迁移焦点、关闭原因、定位、队列等状态契约，再做截图对比。
5. 最后处理 35 Shape、复杂 navigation/workspace、Energy、glyph 和各领域布局。逐项做 light/dark、交互状态及 reduced-motion 验证。只完成源码映射不代表视觉验收完成。

## 最小适配层边界与待协调决策

- 可替换现有手搓的通用 M3 基础实现：Button/IconButton、ConnectedButtonGroup 的基础造型与交互、Card、Chip、Switch、二态 Checkbox/Radio、Slider、TextField、Badge、Avatar、基础 List、Tabs、NavigationBar/Rail、Dialog/Sheet、Menu、Tooltip、Snackbar、Loading/Progress、Material Symbols、35-shape `Shape`。接入时按实际 `.d.ts` 签名适配，而不是按 Flutter 同名组件推断属性。
- 适配层仅允许承接语义/token 转换、宿主系统色注入、Venire theme role overrides、旧 icon/token 名兼容、未覆盖状态组合、无障碍语义和必要的绘制差异。普通组件的绘制与状态机应交给 `nsh-m3`。
- 保留领域逻辑：workspace/路由状态、sidebar/dock 自定义与重排、Masonry/Bento 列流、虚拟/高密度 settings list、creator/profile/navigation entities、context command 模型、Energy shader 与状态机、产品 glyph vocabulary、三态选择，以及媒体/页面业务动作。
- **超椭圆差异需协调者决定**：Flutter 的 `RoundedSuperellipseBorder` 与 `nsh-m3` 半径 token/Shape 几何不是已证实的一对一等价。最小路径是先用 Shape token/组件默认形状承载普通表面，在有验收要求的关键轮廓增加单一 superellipse renderer adapter；不要复制一整套基础组件。
- **弹簧差异需协调者决定**：`nsh-m3` 的 `MotionToken` 与 TSX `M3.layoutSpring` / Rust `M3::layout_spring` 已提供 M3E 预设和配置入口；空间 token 默认阻尼比 0.8，与 Venire 临界阻尼 1.0 不等价。最小路径是在映射表中按行为分流，Venire transitions 以受控 NSH spring 配置适配；交由 `nsh-m3` 内部驱动的 morph 是否接受原生参数，需先做体验验收。
- **动态配色与运行时入口需协调者决定**：确认 system palette 从 NSH app theme 继承还是由 Venire host adapter 注入；确认精确颜色 overrides 的管理真源。当前仅确认 0.3.3 提供 `ThemeProvider`、`M3.theme`、light/dark role vars，不据此认定平台取色生命周期已经接通。
- **TSX/Rust 接入边界需协调者决定**：TSX 当前已有 `nsh-m3` package lock、生成 `.d.ts` 及组件类型。Rust 侧 crate 公开 `nsh_m3` 组件和 theme API，但现有 `venire-ptilo-native`/`venire-skwir-native` Cargo manifests 以 `nsh-core`/`nsh-base` 为主，是否由 extension 直接依赖 `nsh-m3` 应按实际 Rust 消费点决定，避免无需要求每个 extension 引入 UI crate。

## 置信度与未做事项

- **高**：版本锁、NSH/`nsh-core`/`nsh-base` 兼容线；0.3.3 的 Rust exports、TSX `.d.ts`、ThemeProvider/M3 API、Shape/MaterialShape、Material Symbols 入口。证据来自本机已下载 0.3.3 crate 源码与本仓 lock/type 文件。
- **中**：28 个节点的职责归类及直接/组合/薄适配判定。基于 Flutter barrel、源码组件和 0.3.3 exports；尚未在 NSH 真实页面逐一接线运行。
- **低 / 未验证**：像素级主题一致、实际交互 parity、superellipse 替代观感、复杂输入与导航边缘状态、Energy shader 迁移可行性。未运行截图、Flutter golden 或 NSH UI 测试。
- 本轮只读分析并新增本 handoff。未改 app source、theme、依赖锁、共享入口、ledger 或 vendor，也未提交。
