# Design

## Context

评审入口见 [proposal.md](proposal.md)。本设计区分仓库现状、仓外验证与建议目标。下列实现和目录均为规划，未经验证的能力默认保持现状。

### 证据及其适用范围

对照版本为 Longbridge NSH v0.10.1（`b799cb0`）和 skwir-org/skwir v0.10.0（`99c7859`）。依据固定版本的源码和随附文档，不假设其他版本能力相同。下表的 `Lab` 指仓外同级 `Venire-NSH-Lab`，只作既有记录索引，生产构建、评审和测试均不应依赖这个目录。`verified` 只指列明的历史样本，未复跑，不等同于 ADR-0006 的 `VERIFIED`。

| 观察 | 已有证据 | 限制和判定 |
| --- | --- | --- |
| macOS 内嵌 · verified 样本 | `Lab/evidence/flutter-macos.log`、`flutter-hmr.log`。Flutter 工厂承载两个 NSH Rust 根，键盘、滚动、拆装与重挂通过。Dart、TSX 分别保存和同时保存时视图未换代 | 纯 NSH 原生 Demo 另有入口。联动 HMR 只覆盖第三个 TSX 测试栏，业务双根仍是 Rust。组件局部计数可重置 |
| Android · verified 部分样本 | `Lab/evidence/android/flows.log` 记录 ADB 24 步，`pixel-check.log` 的 `18-landscape` 详情期望图 7、匹配图 4，Reader 匹配图 7 | 横屏失败未关闭，先排查采样区域、内容可见性和布局再判定根因。移动双热更新、生产 TSX 与签名包均 unknown |
| UI · verified 最小样本 | `Lab/migration/results/{styles,web}.log` 记录 TS 样式对象打包与 Web 单个文本挂载 | 无整页、原生手势、性能或双主题对齐结论 |
| Breeze · verified 离线样本 | `Lab/migration/results/{quickjs,isolated,breeze-bridge}.log`。直接静态合并入口同址，隔离动态库后真实示例能加载，合成插件跨 20 次 UI VM 重建保留计数 | macOS arm64。没有全量站点、网络、发行包或移动端证据 |
| Skwir · verified 局部样本 | `Lab/migration/results/{skwir-only,skwir}.log`。本地枚举、外部增删改名、失效 ID、散图与 CBZ 小样本页序和像素 | 只支持继续验证。`Lab/.tools/skwir-aarch64-apple-ios.log` 失败于 `trash 5.4.2`，Android 最近日志为 Cargo 参数错误，不能判断代码能否编译 |
| 生产路径 · source-inferred | `flutter/apps/unified` 有 Android、macOS、Web 目录。`venire_runtime/lib/src/module_registry.dart`、`core/venire_state_core`、`core/venire_bubbles_core` 和现有绑定是衔接点 | iOS、Windows、Linux 统一发行入口、性能对照和移除 Flutter 后的独立运行均 unknown |

NSH 依据为其 `website/docs/{embedding,nshm,styling,web,gpui,native-components}.md`、`website/modules/nsh-base.md` 与下列 crate。Skwir 依据为其 `crates/core/{Cargo.toml,src/lib.rs,src/entry.rs,src/location.rs}`、`crates/plugins/comics`、`crates/{platform,ui}/src/chooser.rs`、`crates/ui/src/{lib,shell,finishing}.rs`、ADR-141/144 和根 Cargo 清单。版本变动时先复核依赖图与接口，再复用测试结论。

## Goals / Non-Goals

**目标**

- 第一阶段交付可在 Flutter 现有入口启用的 NSH Reader，以及使用 Skwir 内核和选择交互的文件选择器。将两项拆开验证，再串起真实文件选择、阅读和恢复。一个模块能够经原有独立入口和 Venire 内嵌入口装配。任何一次切换最多有一个导航所有者、一个业务会话、一个持久化写入者。
- 稳定目标为 NSH 的 TSX 界面、共享 Rust 业务核心、按平台选择的原生适配器。桌面可由 GPUI 持有窗口与输入，移动使用各自的原生容器。
- 阅读期间只让必要的对象经过跨语言边界。用同一组来源、手势、显示设置和设备测量质量及延迟，按平台选择呈现器。

**范围外（out of scope）**

本次不创建插件、目录骨架、构建任务、测试包或新应用，不更改子模块、设计、账本或生产数据。目标也不包括重造完整文件管理器、替换所有媒体解码、复刻整个原生系统到 Web、改变旧插件格式、恢复 Go Hub 或将开发 HMR 用于线上更新。

## Decisions

### 1. 按页面迁移，先让服务独立于 UI

对应 `contract.module.isolation`、`feature.module.capability_dispatch`、`contract.backend.ptilo_rust_first`。入口沿用 ADR-0021，绑定遵守 ADR-0018，状态参照 ADR-0028。以下为职责示意，路径在对应阶段按需引入。

```text
过渡    flutter/apps/unified ── Flutter 导航、系统入口、未迁移页面
                  └─ flutter/packages/nsh_flutter_embed ── 原生视图、生命周期、事件
目标    nsh/apps/unified ── 平台窗口与能力装配
调试    Web 预览入口 ── 同一组页面和示例数据
                             ↓
公共    nsh/packages/{contracts,design-system,shell-ui} ── 类型、主题、控件、工作区
装配    nsh/modules/{rossi,ptilo} ── 仅适配各子仓导出的页面与能力
平台    nsh/platform/{android,ios,macos,windows,linux,web} ── 视图、授权、输入
服务    公共契约 → 现有 bridges 或 Rust 服务 → core 与各自 vendor
```

- 混合期由 `VenireModuleRegistry` 决定懒初始化、入口选择和失败隔离。未来 NSH 装配从同一能力描述生成入口表。一次启动只有一个生效注册表。顶层只含 Rossi 与 Ptilo，独立应用继续由各子仓维护。Venire 不复制业务页面。模块仅通过宿主声明的能力和公共类型协作。
- **粒度**。一个迁移页或一组共享焦点、弹层和手势的面板用一个 NSH 根。同屏引擎数随独立内容区增长，不随列表行数、菜单项或气泡数增长。按控件交替嵌入会增加引擎、焦点和合成成本。一次性移除 Flutter 则失去逐页对照与回退能力。
- **业务唯一性**。Flutter 继续经现有生成绑定调用服务，Ptilo 经 `PtiloBackendRouter` 和 FRB，CMP 经 UniFFI。NSH 混合期先委派现有服务，目标通过类型化原生模块调用同一 Rust 入口。旧 Kotlin 兼容前缀未迁完时维持原路由。禁止 Rust 写失败后向其他库重放。一个进程如装载多个原生库，须证明它们引用同一服务实例，不能各自静态链接出第二套数据库或任务队列。只在平台层处理视图句柄，业务不新增手写 FFI。
- **状态归属**。服务保留账号、来源、下载、阅读、气泡和可恢复工作区状态。TSX 持有悬停、过渡、临时草稿等视图状态。应用级服务在首个使用者需要时初始化，最后一个使用者和后台任务释放后才允许关闭。页面卸载只结束自身订阅。

### 2. TSX 与 nshm 的拆分

`nshm` 是 NSH Module，有纯 TSX 包与 Rust 包两类。`NSS` 是之前的误称。`tokens.nss.ts` 能解析源于 TypeScript 文件解析规则。统一采用 `*.tsx`、`styles.ts`、主题令牌和 `style`，需要时用 `class` 的受支持工具类。避免把浏览器 CSS 导入当作原生能力。

| 层次 | 建议分包与公开内容 | 依赖约束 |
| --- | --- | --- |
| 共享 TSX | contracts 的生成类型，design-system 的主题、语义图标与组件，shell-ui 的导航和容器 | 只通过公开导出依赖。组件预览和业务使用同一实现 |
| 业务 TSX | 子仓按 `features/<领域>/{pages,components,model,styles.ts}` 组织，入口公开页面工厂与能力描述 | 页面组合、状态投影、交互和本地化键放 TSX，底层模型不依赖 NSH。跨模块请求经 contracts |
| Rust nshm | Reader 画布、宿主能力和事件订阅等薄适配 | 业务逻辑留在普通 Rust crate。按目标平台选择原生依赖，宿主一次注册 |
| 平台与重任务 | 原生手势、文件授权、窗口、解码执行器 | 参考 Skwir 的核心、平台、界面和独立任务分离。后台解码与文件核心不依赖 GPUI，按确有需要选择 worker |

用 `nsh.json` 声明依赖，`nsh.lock` 和 Cargo 锁定版本。开发用本地路径，发布用受控版本或固定提交。先在包内以目录组织，只有跨仓消费、原生注册或独立版本需求才拆成 nshm。验证 TSX 独立包、聚合装配与 Web 构建的导出一致性，防止重复装载主题上下文。所有文案延续现有翻译键、复数和方向规则。

### 3. 内嵌协议与双热更新

对应 `feature.navigation.retained_workspace`、`feature.navigation.ptilo_tabs`。切换维度为平台、模块、路由、能力和协议版本。开关默认选原实现。候选在首帧、焦点和服务握手就绪后才接管可见内容。界面与文件、呈现器开关独立，实验一次只改变一个变量。

| 平台 | 内嵌或目标入口 | 首要验收 |
| --- | --- | --- |
| Android | Flutter `PlatformViewLink / AndroidViewSurface` → Kotlin 容器 → `NshView`，TSX 入口走 `nsh.aar`。需要自定义 Rust 组件时单独验证自建运行库 | 真机用 ADB 对照合成模式、输入法、双指、嵌套滚动、返回、旋转、分屏、后台恢复和进程重建。核对横屏真实图片与可见范围 |
| macOS | `AppKitView` → Swift 工厂 → 主线程挂载 Rust 持有的 `AppView`。统一窗口持有事件循环 | 中英文输入法、触控板缩放、拖放、焦点遍历、跨屏倍率、窗口缩放、Flutter 弹层与 NSView 遮挡、销毁重建 |
| iOS | 有 Flutter 宿主时 `UiKitView` → `NshAppView` 和 `NativeShell.xcframework`。需要 Rust 根或扩展时验证 `nsh-platform-ios` | 真机签名、授权、手势返回、安全区、后台恢复、双引擎链接和 GPU 注册 |
| Windows | 独立 NSH Win32 或 GPUI 宿主优先。有既有宿主才验证子 HWND 的父子关系与消息分发 | DPI、窗口层级、焦点、IME、拖放、关闭与无障碍 |
| Linux | 独立 GTK 4 或 GPUI 宿主优先。内嵌需先证明 GTK 主版本和事件循环可共存 | Wayland、X11、缩放、输入、驱动与窗口释放。不能共存时不声明支持进程内嵌入 |
| Web | 同一 TSX 页面经 NSH Web 后端与浏览器适配器运行。保留现有 Flutter Web 可用入口 | 组件画廊、窗口尺寸、导航、键鼠、主题和加载/空/错态。GPU、Breeze、本机授权使用明确标记的替身，无生产写入权 |

Android 和 macOS 使用现有统一壳，其他端优先独立验证。只有共用契约通过两端验收后再固化 `nsh_flutter_embed` 的公共 API。返回一个原生指针无法交代视图层级、主线程和销毁次序，这些由平台适配器负责。

**建议协议**

1. 创建时交换 `protocolVersion / capabilities / workspaceId / viewId / generation`。宿主发布可用尺寸、安全区、倍率、语言、方向、主题修订与焦点。TSX 首帧回执关联实际视图。加载失败、版本不兼容或超时即释放候选并恢复旧页面。
2. 请求带 `requestId`、所属会话、可取消的任务组和期望修订号。读结果须匹配视图代次和数据版本。写命令另带不随重连改变的操作标识。服务记录写入结果，回包丢失先查询，结果未知显示待确认，禁止自动重放。页面收到的数据只含所需字段，图片传资源引用，凭据留在服务内。
3. `visible → hidden → visible` 保留工作区，暂停无用绘制与前台订阅。恢复先核对修订并补齐缺口。`dispose` 先撤销输入、取消视图任务和订阅，等待渲染队列放行，再释放原生资源。重挂递增代次。下载与插件服务不随页面销毁。
4. 返回顺序为当前模态层、活动气泡详情、当前内容栈、宿主。手势开始先确定命中区域和唯一所有者，取消不得弹栈。隐藏面板不收返回。弹层不能跨层正确遮挡时，将整页含弹层交给同一个宿主或回到原页。
5. Debug 同时运行 Flutter reload 与 `nsh dev`，Android 仅在调试连接上使用 `adb reverse` 转发开发端口。Dart 更新宿主，TSX 更新所挂根，顺序可交换。允许组件局部状态重建，可恢复的页码、选中项、草稿、焦点和业务会话由宿主快照保护。原生依赖、协议和 Rust 变更重建。Release 移除开发服务和调试连接。

### 4. VenireDesignSystem 与首期界面

遵循 `contract.design.single_source`、`contract.migration.checklist`、`data.freya.preferences_backend`、ADR-0008/0016。将“Expressive 和 Energy 2 套”按现有两个主题包理解，不新增 Energy2 标识。VenireDesignSystem 决定组件 API、语义、资产和视觉。业务页只使用 Venire 组件，公共层直接组合适用的基础控件。若控件不支持连续形变或所需手势，先在共享层补足，留下差异记录。

**P0 控件复用**。先用 Reader 工具条和选择器文件列表验证下表。表中列出候选控件族，实际导出、启用特性与无法复用的行为逐项登记。

| 宿主与来源 | 直接复用 | 适配边界 |
| --- | --- | --- |
| NSH 共享 TSX · `nsh/base` | Button、Toolbar、Slider、Progress、Tree、ResizablePanel | 用 `styles.ts` 和语义令牌映射两套主题，共享键盘、焦点和辅助功能。移动端沿用原生手势与系统授权 |
| GPUI 桌面 · `gpui-base` | VirtualList、Tree、Slider、Toolbar、Resizable、Input、焦点和无障碍原语 | 优先用于自定义外观与虚拟化。列表项仅绑定可见数据，保留 Skwir 的选择模型 |
| GPUI 桌面 · `gpui-component` | Breadcrumb、List、Table、Menu、Dock、Dialog | 符合交互与双主题时直接组合。无法覆盖样式时退到 Base，在公共层实现差异。Dock 分屏不改变首期 Flutter 工作区归属 |

取 `longbridge/gpui-kit` 1.0.0（`9c586e3a6ee147841a75aed97a33dcc8f47a870f`）为桌面核对基线。关闭 Kit 默认特性，显式选 `gpui-fast`，按需启用 `component`、`assets` 与 `x11`。核对 `gpui-pre` 未被其他依赖重新开启，NSH、面板、画布和 Kit 共享同一套 GPUI Fast 0.1.23 类型和平台运行时。`AppView::register_component` 的挂载只对 GPUI 宿主有效。其他 NSH 后端共享 TSX 和 Rust 契约，各自实现原生视图。

| 层 | 约束 | 验证 |
| --- | --- | --- |
| 主题 | `venire.DESIGN` 的 `themes.expressive`、`themes.energy`、`themes.dark`、`themes.dynamic_color` 与 `tokens.color` | Expressive 沿用 `material_3_expressive`，自定义 seed、预设、系统和回退顺序不变。Energy 沿用 `venire_energy`，常规控件保留中性墨色，限定语义光效，忽略动态色和自定义 seed。切回后恢复之前选色 |
| 形状、字体、密度 | `tokens.radius`、`tokens.typography`、`tokens.spacing`、`tokens.elevation`，绑定所有组件属性 | 校对超椭圆边缘和裁剪、字形基线、文本缩放、RTL、语义图标和填充选中态。字体回退未明确处记录实际差异 |
| 动效 | `tokens.motion.spring`、`tokens.motion.roles`、`tokens.motion.reduced_motion` | 临界阻尼、零过冲。核对中途反选、取消、减少动态效果和关闭动画时的终态与无残留帧 |
| 复合组件 | `components.floating_navigation`、`components.expressive_sheet`、`components.workspace_bubble`、`components.artist_workspace`、`components.media_progress_bar`、`policy.a11y` | 浮动胶囊、抽屉、焦点、读屏、热区、对比度、快捷键与触控分别核对。控件视觉相同仍需实际行为证据 |

仓外 `migration/inventory/README.md` 的静态扫描识别 787 个公开符号、337 个 Widget、198 个生产标识符命中、24 个高频 Widget。按语义族逐项映射公开 API、调用方、状态、主题差异、无障碍和测试，保留未判定条目。首批覆盖图标、按钮组、分割线、表单、开关、加载、空错态和卡片，随后导航、弹层、工作区和媒体控件。间接调用与子仓使用须复核。扫描数字不代表实际覆盖率。

**首期以 Reader 和选择器检验共享层**。从 Flutter 启动时的生效偏好生成带修订的主题快照，首帧前就绪。Reader 复用工具条、进度条、页码、底部抽屉和错误重试组件，文件选择器复用地址栏、面包屑、筛选、列表行、缩略图、确认取消和授权提示。优先迁移上述控件，完整组件清单分批补齐。Skwir 原生控件若复用成功，经同一语义映射取色、形状、字体、焦点与动效，保留交互，不加载第二份全局主题。图像画布不受主题着色。运行中切换外观时两页和旧壳同步，不重建目录或解码会话。

**外观设置页在后续迁移**。首期仍用原 Flutter 设置入口，以下作为后续页面的验收条件。

1. 从两工作区原设置入口打开同一实际路由，读取 `flutter/apps/unified/lib/main.dart` 中 `loadSavedPtiloAppearance` 对应的生效值。宿主先发只读主题快照，避免首帧闪回默认色。手机单列可滚动，桌面按可用宽度展示原分组与实时预览，窄泳道按容器宽度降级。
2. 用同一 TSX 组件树显示主题包、明暗、预设、系统动态色、AMOLED、动效等级和刷新样式。完整保留现有入口的其他项及依赖条件。切主题时当前页、弹层、未迁移 Flutter 区域与保活工作区使用同一修订。焦点、草稿与滚动锚点不丢失。
3. 变更经现有 `persistShell*` 服务写回所属偏好域，读取失败可重试，保存失败还原最后确认值、提示并保留重试入口。断开回包时以操作标识对账。退出后重新进入、冷启动和回退 Flutter 时读同一个结果。退役前让共享解析器与原解析器逐样本输出比对，只切换一次写入权。
4. Web 预览的主题选择在示例环境内生效。相同 TSX 在两套主题、深浅模式与不同宽度走相同操作序列。真实数据和原生输入另走真机验证。

### 5. 工作区与 Reader 交接

对应 `feature.navigation.retained_workspace`、`feature.navigation.ptilo_tabs`、`component.ptilo.workspace_bubble`、`interaction.ptilo.bubble_drag`、`behavior.module_integration.creator_media_reader_handoff` 和 ADR-0015。子仓保留业务状态和各自页面规范，宿主仅协调视口、顶部导航、能力路由和输入归属。

- **Rossi** 沿用 `flutter/packages/venire_swimlane` 的几何、驻留、焦点与揭示规则。混合期在 Flutter 持有布局时下发区域计算结果。只有在 NSH 需要独立计算前才将算法按相同输入向量迁到纯 Rust。按容器宽度测试拖动分隔、调序、折叠、独占及恢复。影子计算仅比对结果，单一实现负责输出。
- **Ptilo** 的 13 个 Tab、工作区与气泡分层保留。复用 `venire_bubbles_core`，视图只投影位置、活动项与详情层级。搜索滚动至中段 → 打开画师 → 作品详情 → 单步返回 → 回到原搜索位置。验证轻点与拖动仲裁、吸附、上拖关闭、后台气泡不响应返回，撤销按原工作区归属处理。
- **Reader** 通过 `VenireImageReaderHost` 的等价公共能力内嵌 Rossi。手机在 Ptilo 原位呈现，桌面泳道使用中央阅读区。来源创建会话，提供来源 ID、媒介表、初始页、作用域和委托。Reader 就绪并确认接管后才允许按站点配置触发边看边存。已下载文件优先，失败不入队，同一接管动作的重复确认只生效一次。
- 用会话 ID 定位 `ReaderSessionDelegate` 的等价服务，进度、历史、Keep、收藏和作者操作回到来源，Ptilo 外部作品不写入 Rossi 书架历史。设置首次继承后独立保存。重挂、换呈现器与 HMR 不得重开来源或中断仍被使用的授权。混合视频沿用公共播放器，小说继续按已有阅读能力与偏移协议处理。

### 6. Skwir 文件选择器与文件核心

对应 `data.freya.shared_root`、`data.freya.preferences_backend`、ADR-0019/0023。目标是剥离 Rossi 从 mImageViewer 带入的通用文件管理职责。长期并存两套目录树与命令会使改名、缓存和撤销各有一份状态。选择一个带上游版本的 Skwir 核心，过渡期仅在读侧对照。

| 归属 | 迁入或保留 | 排除与退役 |
| --- | --- | --- |
| Skwir 选择器 | 提取选择请求、过滤、选中、地址栏、列表或网格、按需预览及确认取消。桌面优先复用原组件，触控端适配同一套行为 | 不运行 Skwir 全局应用、独立窗口或门户服务。首期不迁保存为、批量写入和完整文件管理工作区 |
| Skwir 核心子集 | `entry`、`location`、本地 `fs`、按需元数据、监听、调度取消、必要的文件操作与冲突检查 | 排除自有窗口、工作区、终端、Git、打印、地图、语义搜索、全盘索引、远程管理、外部插件与无关 worker |
| Venire 公共服务 | 文件位置与受限句柄契约、授权代理、错误翻译和平台适配。Freya 管项目归属、偏好和下载根 | 不引入第二份路径注册表、偏好库或文件管理器会话。与现有共享撤销只保留一个用户可见历史 |
| Rossi `vendor/rossi/rust/wulfperl` | 书籍识别、`folder_source` 页序规则、CBZ/CBR、解码、调整、页拆分、预取与增强 | 按消费者切走 `file_manager`、`file_tree`、`folder_tree`、`file_ops` 和面板中重复的枚举、执行逻辑。仅在无剩余调用后删除 |
| 外部 Wulfperl 分发仓 | `local-adjust-core`、`unrar-patched`、`rossi-source-extract` 保持各自用途和版本边界 | 不把同名分发仓当成 Rossi 本地漫画核心，不依赖工作站同级路径 |

**依赖裁剪**。Skwir 当前 `skwir-core` 只有 `testing` 特性可选，直接引入 `trash`、`notify`、部分 ICU 与 workspace 有关模块。仅关闭扩展无法达到目标。优先在有版本的上游分支把必要 crate 与桌面适配分开，保留原有测试和来源声明。以小补丁集记录基线、裁剪原因、依赖和上游同步步骤，固定提交供两仓消费。每次升级逐目标检查 `cargo tree`、许可与分发清单、二进制体积、交叉编译和契约回放。核心、选择模型和移动构建均禁止引入 GPUI。仅桌面原生面板可依赖与宿主一致的 GPUI。缺少回收站能力时显式禁用对应动作，禁止静默替换为永久删除。

#### 6.1 直接嵌入的边界与验证顺序

**源码判断（source-inferred）**。GPU 负责加速绘制，能否嵌入取决于视图类型与窗口所有权。固定版本没有可直接放进 Flutter 或普通 NSH 的 Skwir 选择器组件。

- Skwir ADR-141/144 的专用对话框已剔除很多文件管理命令，可直接参考其交互和命令准入规则。Linux 的 `xdg-desktop-portal` 发来 `Asked`，`Choosing` 只答复一次。`Choosing::new` 的注释明确指向测试，`Answer::Chosen` 返回路径。需要解耦门户传输和路径假设，给应用内调用者返回受限引用。
- `ui/src/choose.rs` 是通用命令选项框。文件选择逻辑在私有 `chooser.rs`，`Chooser` 和 `Shell::new` 均为 crate 内接口。`finishing.rs` 创建窗口，`chooser_end` 调用 `window.remove_window()`。直接启动 `skwir_ui::run` 会引入应用生命周期。`skwir-ui` 并无裁剪到选择器的现成 feature，还依赖 `skwir-platform/packs`。
- Skwir 根清单指向带补丁的 `vendor/zed/crates/gpui` 与 `gpui_platform`。NSH 的 `crates/gpui/Cargo.toml` 与锁文件使用 `gpui-fast` 和 `gpui-fast-platform` 0.1.23。即使包别名同为 `gpui`，`Entity`、`Window` 与 `AnyElement` 也不能直接互传。`nsh-platform-gpui` 让 GPUI 宿主挂 NSH 根，`nsh-platform-macos` 的组件契约则要求 `NSView`。

**建议拆分**。在固定来源的 Skwir 裁剪分支抽出不依赖窗口的选择会话与可选的 GPUI 面板。请求含用途（阅读、导入或选目录）、起始位置、可选类型、数量、授权范围与调用方。会话维护列表、筛选、选中、报告错误和一次性结果。宿主拥有打开、关闭、取消和焦点恢复。地址栏与快捷键、右键和命令入口共用允许列表。首期对源文件只读。阅读和整本导入按现有单选，编辑页向指定章节添加图片时按原调用允许多选并保持顺序。禁止通过隐藏命令进入写操作或外部程序。面板的确认与取消只完成本次请求，不能关闭主窗口或退出应用。

| 场景 | 优先尝试 | 失败时的选择 |
| --- | --- | --- |
| 桌面原 UI 复用 | 先将最小地址栏、虚拟列表、选择与确认从 `Shell` 抽出，核对依赖的 Zed 补丁并移植到同一 GPUI Fast。由一个 GPUI 宿主持有事件循环，让面板和 NSH `AppView` 同级，或经该后端的 `AppView::register_component` 注册为原生元素 | 需要引入完整 Shell、两套 GPUI、修改全局循环或无法保持双主题时停止扩大原生移植，保留选择模型，走 TSX 适配 |
| Flutter 过渡期的 macOS | 另行验证 GPUI 画布能否作为子 `NSView` 挂在现有 AppKit 容器，禁止另起 `NSApplication.run`。成功后才在该容器挂面板。仅通过 GPUI 宿主演示无法证明这一步 | 缺少可用的子视图接口或宿主失去焦点管理时，用同一个 Flutter 内嵌 NSH 根绘制 TSX 选择器。桌面换宿主后再评估原生面板 |
| Android、后续 iOS | 提取同一套 Skwir 请求、筛选和选择状态，在 NSH TSX 中适配触控、系统返回、安全区与授予访问的入口。无可用移动提供器时保留原入口 | 不要求移动端运行桌面 GPUI。Web 复用 TSX，使用固定目录与缩略图样本模拟事件，只验 UI |

**何时计作原 UI 已嵌入**。记录上游文件、保留组件、补丁、宿主和实际渲染后端。必须在当前产品同一窗口完成访问、滚动、筛选、键盘选择、确认、取消、缩放、切换主题、释放和重复挂载，菜单与读屏焦点正确，窗口数及监听数回到基线。另开门户对话框只算系统选择。只采用核心和状态、由 TSX 绘制的版本标明“交互移植”，原 UI 复用状态单列。两条路径共用契约测试，每个平台生产只启用一个面板。

#### 6.2 接入现有入口

| 实际入口 | 保留的职责与首期处理 |
| --- | --- |
| Rossi `workspace/widgets/cards/parts/file_manager_card_open_part.dart` | 在现有文件卡片提供面向阅读的选择能力，保留所在页签。区分普通进入、穿透、强制进目录及直接开归档。沿用 `local_file_manager`、`bookNavigationJson`、`entryHint` 语义。选择散图时以所在书和所点页打开，双击只创建一个会话。文件卡片的编辑、命令布局和多标签暂留原实现 |
| `page/bookshelf/method/local_comic_picker.dart`，书架 `folder_shelf_page.dart` 与编辑页 `comic_edit_page.dart` | 替换导入前的归档或文件夹选择界面及读取。筛选沿用 `localComicArchiveExtensions`，按调用方实际能读的格式和目录能力再限制。另接编辑页 `_importImages` 的多图选择，保留原章节、数量和图片格式约束。返回结果交原有导入或编辑流程，取消不写库。浏览、确认选择、提交导入分别计数。保留既有备份及导出入口 |
| Android 统一壳 `RossiFilePickerHost.kt` 与独立版对应通道 | 已授权范围内由应用内面板浏览。新增根或权限失效时仍经系统文件或目录授权。现有 `pickComicArchive / pickComicDirectory` 使用缓存副本并返回 `cleanupRoot`，旧导入消费者仍需路径时维持该兼容行为。清理限本次临时目录且等待最后使用者释放。直接阅读不隐式导入或永久复制，未获持久授权不承诺重启后直读 |

**交互约定**。桌面宽区显示位置、地址与筛选、文件列表或网格、按需预览和底部选择动作。窄区与手机折叠位置栏，预览单独返回。首批目录到达前显示加载，空目录与无匹配区分，授权失效可重新选择。返回先关预览、菜单或编辑，再回上级或取消本次请求。Reader 退出恢复目录、查询、排序、滚动锚点、所选项和键盘焦点。条目被移除时保留可达的最近位置并提示。Reader 重开按显式指定页优先，否则恢复同书进度。滚动期间缩略图按可见范围限流，和当前阅读页竞争时优先保证阅读。

#### 6.3 文件服务最小边界

1. 适配 `LocationProvider → OpenLocation`。宿主创建 `OpenContext`，按位置、提供器、授权范围与会话代次发放不透明句柄。订阅 `ListingEvent`，列表首批增量即展示，`Complete` 后继续监听。仅为可见项请求 `hydrate`。处理新增、更新、不可读、移除、改名、卷离线和错误，取消后不得复活条目。上游事件通道无界，适配层按批合并，积压越限时重取快照且保持选择锚点。
2. `EntryId` 标识某个目录名称，`FileId` 标识文件实体。硬链接可有两个条目。改名按旧 ID 到新条目的映射更新选择。临时挂载的设备号与 inode 不作为跨重启永久主键。历史保留来源、根 ID、逻辑定位、版本及可重解析线索。跨卷移动和同名替换重新核验身份，失效返回可恢复错误。
3. `path_of` 可为空。补充受限的顺序流、随机读取、长度及版本查询和取消契约。桌面使用原生文件句柄，Android SAF / MediaStore 使用授权 URI 和描述符，iOS 授权来源按作用域打开释放。无随机读取时，在授权允许和空间预算内缓存到会话临时文件或明确报告不支持。不得伪造路径、绕过授权或把整本书交给 TSX。这里的移动适配均为待开发能力。
4. 列表按地区排序，书籍沿用 `wulfperl/src/folder_source.rs` 的自然页序。先用当前层散图，无图才递归，保持最大深度 8、上限 20,000 和不跟随符号链接。比较旧页表、原始字节、解码像素、EXIF、缓存和断点。`skwir-plugin-comics` 依赖 `skwir-platform`，其 `DocumentSession` 和 libarchive worker 仅作为后续归档备选，不阻塞目录切换。
5. 写操作按“计划 → 冲突检查 → 权限和身份复核 → 单次提交 → 回读结果”执行。变更前由对应根绑定唯一执行器。取消已提交操作只影响后续步骤，展示已完成和未完成项。移动跨卷先复制校验再删除原项，失败保留原件。不支持状态对账的提供器保持旧写路径。文件操作只向所属工作区返回一份撤销信息。
6. `core/freya_download_core/src/roots.rs` 的 `FsPath / AndroidMediaStore / AndroidSafTree` 继续由 Freya 解析，Skwir 消费授权结果。保留 `DirectVisible` 与 `PrivateWithOneWayPublish` 语义和历史根查找。切换文件后端不迁目录、不双写、不改变可见性策略。权限撤销时停止监听和写入，提示重新授权，重连后重新解析。

**切换顺序**。只读枚举与监听 → 选择器及本地阅读 → 书架与编辑页的导入选择 → 其余书架和下载文件打开 → 按操作放行写入 → 清点并移除旧逻辑。每一步独立切换。影子读取出现页序差异、错读、漏项或越权即关闭候选。写入状态不明时冻结同一操作并对账，绝不向另一后端重试。独立 Rossi 仍在使用的代码保留到其自身验收完毕。

#### 6.4 Freya 后续独立研究

POC-4 只在隔离图库副本上验证索引与检索。沿用 Freya 的根、授权、资源身份与现有 `rusqlite` 数据层，复用第 6.3 节的枚举和事件。用 `jwalk`、`notify` 与去抖作为扫描和增量对照，按需以 `blake3` 复核内容，以 `little_exif` 等读取元数据。先验证本地文件，远端 Range 读取与 OpenDAL 适配单独评估。选择器打开目录不触发全库扫描。

SQLite 保存资产、路径、标签关系与 Sidecar 修订。将标签到资产的映射投影为可重建的 Roaring 位图，按 Danbooru 查询语义处理交、并、排除及蕴含关系，和同一快照的 SQL 结果逐项比对。对改名、移动、同名替换、Sidecar 双向同步与冲突作回放，遇到未解决的冲突保留双方数据。先验证现有存储与缩略图能力，再按实测缺口评估新索引或缓存库。生产写入和目录迁移均不在该实验内。

### 7. Reader 以呈现成本和体验决定后端

对应 `behavior.module_integration.creator_media_reader_handoff`、`feature.media.reader_session_handoff`、`feature.media.external_reader_resource_lifecycle`。按 ADR-0015，Rossi 负责阅读器引擎，Venire 负责装配和端到端验收。

**首期交付边界**。Rossi 图片与漫画 Reader 的页面、工具、手势与可见画布要在原路由完成接管。浮层改成 TSX 而整页仍在 Flutter 绘制，或只显示一张图片，均不计交付。优先验证 B 在真实 Flutter 内嵌根的可用性，C 单独验证。旧绘制路径只有在同一新页面能接入且通过合成、输入、性能验收时才可做页内回退，否则连页面一并还给旧 Reader。生产默认按来源、模式和平台分别切换，未迁的模式和来源始终从原入口可达。小说与共享视频播放器继续按原能力处理。

#### 7.1 现状与同机对照

**A 的 macOS 基线按实际命中分组**。统一壳 `flutter/apps/unified/macos/Runner/AppDelegate.swift` 注册 GPU 桥。`GpuPresentBridgeMac.swift` 创建 32BGRA、IOSurface 支撑的 CVPixelBuffer，优先通过 `CVMetalTextureCache` 让 `GpuPresentMetal.swift` 的 `MetalZeroCopyResampler` 直写输出，失败可走 wgpu 回读。Flutter 外部纹理是交付方式，不能据此推定每帧都回读或全程无复制。独立版与发行包另核对实际入口。

- Metal 双遍 Lanczos3 可用 R8 灰度源。当前源纹理缓存为三槽、512 MiB 淘汰预算，输出缓存为四帧。首次上传、`waitUntilCompleted()` 等待和分块临时纹理仍有成本。单边超过 16384 时按 4096 上限切块，按滤波与 mip 层留边。多个块的 mip 纹理可同时活到命令完成，峰值须实测。
- 分开记录 `metalFrameCacheHit`、`metalSourceReused`、`metalTiled`、`metalLuma8` 和回退原因。`metalRenderMs` 为 CPU 墙钟区间，GPU 执行和实际显示须另取证。
- `vendor/rossi/rust/gpu_present/src/wgpu_resampler/{render,source}.rs` 已有 `new_with_format`、`render_to_view_with_filter` 和按设备上限分块的路径。当前直接写视图的入口传 `SourceInput::Slice`，会重新上传。先评估让该入口复用 `Page(Arc<PagePixels>)` 的同源识别，并计量分块逐行复制和上传。Rossi、NSH GPU、GPUI Fast 的 wgpu 基线分别为 27、30、31.0.1。共享算法、WGSL 和参数，在各自设备创建资源，不跨版本传递设备、队列或纹理。

| Release 组 | 图形与宿主路径 | 决定是否继续的证据 |
| --- | --- | --- |
| A 现状 | 实际发行版和现有回退，记录真实后端 | 区分文件读取、解码、上传、回读、GPU 提交、系统合成与呈现，不能把其中一段耗时当翻页延迟 |
| B 原生 NSH | TSX 工具栏与浮层，`gpuView` 连接 Rust `nsh_gpu::GpuRenderer`，分别测 Flutter 内嵌及独立 NSH | Apple 确认 IOSurface 路径，Android 看 TextureView 和窗口重建，Windows 看共享纹理与同步，Linux 单列回读成本。逐帧统计回退 |
| C 桌面 GPUI | GPUI Fast 宿主持有窗口、焦点、分屏、快捷键和拖放。两侧 NSH `AppView`，中间由 `AppView::register_component` 注册原生 Reader 或同级 GPUI 元素 | 先用单张 4K 图验证持有纹理、复用、缩放、正确裁剪、TSX 覆层、同步和释放。必须证明已驻留纹理不用逐帧经 CPU 重传 |

**挂载限制**。固定版 `crates/gpui/nsh-platform-gpui/src/mount.rs` 的 `MountItem::GpuView` 是空分支，C 不能直接沿用 B 的控件。该判断仅适用于 GPUI 后端，Android、Win32 等原生后端分别验证。`crates/nsh-engine/src/{gpu,shader_frame}.rs` 的 `MAX_SIDE = 4096` 可能使单个目标降采样。5K/6K 需同时核对目标像素与画面，必要时采用多目标分块或原生画布，单纯把源图切块无法解决输出降采样。

**边界与成本拆分**。先固定本地页源及文件后端比 A 和 B，再固定 B 单独替换文件服务。C 先与相同独立宿主条件下的 B 作参考对照，明确窗口与合成差异。只有在同一生产入口能接管时才与 A 比较决定默认值。记录实际构建的后端和渲染计数，禁用静默降级产生的样本。GPUI 原面板与 GPUI 阅读画布分别判定，任一失败不推翻另一项结果。

#### 7.2 GPUI 桌面画布的验证顺序

**先核对像素格式**。GPUI Fast 0.1.23 的 `gpui-fast-apple/src/metal_renderer.rs` 中 `draw_surfaces` 只接受 `kCVPixelFormatType_420YpCbCr8BiPlanarFullRange`（420f）。Rossi 输出的 32BGRA 不能直接交给该版 `surface(cv_pixel_buffer)`。转为 420f 会丢失透明度并降低色度分辨率，不能用它证明原图无损。升级后重新核对实际渲染分支。

| 平台 | 首选验证路径 | 需要区分的成本与回退 |
| --- | --- | --- |
| macOS | 先研究 `gpui-fast/src/fast/composition.rs` 中 `enable_window_composition`、`create_native_surface` 和 `create_external_gpu_surface`。用带图层的 NSView 合成，尝试保留现有 IOSurface 的 BGRA、透明度和色彩空间 | 对照直接呈现与 GPU blit，核对生产者完成、合成器释放和缓冲复用时机。只在证实输出无 CPU 回读与复制时报告该段零拷贝 |
| Linux | 先核对 `gpui-fast-wgpu/src/fast/{wgpu_context,dynamic_textures}.rs`。若能共用同版本设备与队列，用 `WgpuDynamicTexture::render` 写入 GPUI 持有的 TextureView，再 `paint` | 核对格式、尺寸、队列顺序和设备丢失后的重建。另测 RawWindowHandle 合成，区分 Wayland 和 X11 |
| Windows | 独立验证 IDCompositionVisual 的合成、缩放、设备匹配和同步 | 与 Linux 分别保留视口尺寸的 BGRA 回读交给 `RenderImage` 作对照，记录行对齐、通道顺序、等待和字节量 |

平台图层合成、写入框架持有的目标、导入外部纹理是不同能力。视口回读单列为回退，禁止在 paint 中同步解码或上传整幅原图。若只能逐帧重传原图，停止 C 的画布候选，窗口管理仍可独立评估。

**输入与遮挡**。GPUI 宿主用 `NativeComponent` 暴露画布，`takes_pointer()` 与上层 TSX 的命中区域共同决定事件归属。使用 `with_composition_surface` 时同时覆盖 prepaint 和 paint。逐项检查浮层按钮、空白穿透、拖出边界、滚轮、键盘焦点、分屏裁剪和重挂。原生组件圆角裁剪与模糊效果不能预设可用，先以不依赖背景模糊的主题底色验收。失败时回到同级画布或已验收的整页路径。

#### 7.3 一份阅读会话，多种呈现器

- 复用 `PageSource` 的页表与单次关闭语义、`ImageSurface` 的回退边界及现有操作绑定。来源包括 Skwir 授权文件、旧归档、下载和 Breeze。页标识、内容版本、会话和视图代次绑定异步结果。每次尺寸变化使不合适的旧帧失效。
- 当前可见页优先，按滚动方向和预算预取相邻页，超长图按可见区域分块。原图与增强版本分键缓存，显存按设备计量。压力下先回收预取，等待 GPU 完成后再复用缓冲，隐藏或静止时停止帧请求。
- 缩放、平移、双页布局、翻页动画与手势命中在本地处理。高频路径不穿越 Dart、TSX、插件或 JSON。TSX 只收页码、进度、错误和工具状态。原图、OCR、翻译、超分、局部调整及单本偏好均保留。
- GPU 丢失、黑帧或首帧超时后限制为一次重建尝试，失败沿用同一会话切到已验收路径。恢复同页、方向、缩放中心和调整参数。退役前必须有不依赖 Flutter 的可靠呈现回退。

**先复用 Rossi 的解码与预取**。以 `vendor/rossi/rust/wulfperl` 为准。已有 `image`、`zune-jpeg`、WebP、`fast_image_resize`、`zip`、`flate2` 和固定来源的 UnRAR。AVIF 先测 dav1d，JXL 先测 `jxl` + Rayon，再以可选 `jxl-oxide` 对照。`src/jxl_progressive.rs` 的部分裸码流渐进刷新不能推广到全部容器、ICC、动画和透明图。用 `page_pixels_native` 保留 Luma8，校对灰度、透明与 ICC 结果后再决定是否补充 moxcms 或其他解码路径。远程 CBZ 和 CB7 有明确需求后分别评估 `rc-zip` 和 `sevenz-rust2`，不改变现有归档默认值。

`page_load_scheduler.rs` 已采用 mImageViewer 的总计 6 个许可、预留 2 个高优先许可的策略，`prefetch_policy.rs` 在编译期复用其纯策略。替换通用文件管理逻辑时保留这两处阅读职责。新策略接到同一调度器，不引入 mImageViewer 应用、Windows 图形栈或另一套工作队列。

#### 7.4 P0 · Lumia 的抽取边界

以 `iFence/Lumia` 的 `7940a9199f089d522705ccced58f6dd1048dabf7`（`lumia-core` 0.2.5，MIT）为对照。先用固定输入导出预期结果，再在 Rossi 侧尝试抽取框架无关的 Rust 函数，保留原版权、许可、提交、文件路径和修改记录。下表的 `core` 指 `crates/lumia-core/src/image`，`app` 指 `crates/lumia-app/src`。每项记录直接抽取、只取策略或放弃的原因。

| 源码 | 候选逻辑 | 接入与否决条件 |
| --- | --- | --- |
| `core/large.rs`、`app/large_image_render.rs` | `LargeImagePolicy`、`TileLevel`、`TileCoordinate`、`ImagePixelRect`、`LargeImageViewGeometry::calculate` 与 `level_for_scale`。计算图像矩形、可见块交集、层级、采样留边和裁剪 | 先对照纯几何与非整数缩放下的共边取整，再补旋转、双页与条漫。只传尺寸、变换和坐标，不带入 GPUI 类型 |
| `core/large/worker.rs` | `PixelBudget` 与 RAII `PixelPermit`，在分配像素前取得字节许可，在所有退出路径释放 | 与现有任务许可共同限流，按实际行跨度与像素格式计费。超出单项预算时拆分或退回预览，退出、失败和取消不得泄漏许可 |
| `app/large_image.rs`、`app/preview_cache.rs` | 对照 `LargeImageSession<T>` 的代次、可见优先、顺序预取、去重、取消和预览保留 | 将差异补入 Wulfperl。新窗口仍需的请求可继续，过期任务不得覆盖新页。旧预览仅可覆盖同一有效内容，禁止复制整套会话 |
| `app/tile_cache.rs` | 按字节淘汰并返回退役对象，由呈现器安排回收 | 该快照生产绘制调用 `peek()`，刷新访问时间的 `get()` 只在测试编译。要用真实绘制轨迹验证热点保留，不能推定已实现按访问更新的 LRU |

不整体迁入 `core/large/tiles.rs` 的全图 BGRA 栅格落盘、mmap 与缩小层步进采样。Lumia 的 8192 纹理边长、24 MiB 解码阈值、512 像素块、16 MiB 在途及 64 MiB 块缓存仅作对照参数。按设备上限、实际内存和滤波半径重测。单像素 gutter 不能直接用于双遍 Lanczos3，须按采样层和滤波范围计算重叠，只绘制块的有效区。

**奇数尺寸反例**。1025 × 769 在 Lumia 的下一层为 513 × 385，Rossi 右移取整为 512 × 384。以原图半开区间映射到实际 mip 尺寸，邻块共用边界，单独核对末行、末列、角点和不同缩放下的接缝。与同滤镜整图输出对照，出现漏像素、重复覆盖、透明边或闪缝就保留原实现。

#### 7.5 P0 · 缓存、请求合并与释放

按来源与授权域、资源身份、内容版本及解码变体合并在途请求。变体包含页、原图或增强、目标尺寸或块坐标与层级、色彩和调整参数。同键并发只解码一次，取消单个消费者不取消其他订阅。不同变体仅在可安全派生时共享上游像素。会话、视图代次和请求版本控制交付，不能只靠路径或页码命中。同名替换必须失效。

| 归属 | 复用与扩展 | 释放与验证 |
| --- | --- | --- |
| 编码缩略图 | 沿用 Wulfperl `catalog.rs` 的 SQLite 缩略图表与 WebP。资源服务提供带版本的引用 | 只保存编码结果，版本变化时拒绝旧值。先评估已有表，不平行增加磁盘库 |
| CPU 阅读像素 | Wulfperl 负责页序、解码与调度。对照 `gpu_present/src/mac_presenter/cache.rs` 现有 `Arc<PagePixels>`、原图与增强双轨、index/epoch、在途集合和默认 1 GiB LRU | 扩展同一入口，按分配字节计量已缓存和仍在途的缓冲。可见页优先，先放弃预取。区分淘汰与最后引用释放，避免叠加第二个 broker 或 LRU |
| GPUI 展示 | 图标、小图与缩略图优先复用 `ImageCache`。`img.rs` 中只有 `ImageSource::Resource` 经过该缓存，`Render`、`Custom` 和 `Image` 分别核对实际路径 | `RetainAllImageCache` 无字节上限，仅用于数量有界的小资源。滚动列表按需扩展 trait，加入字节预算、内容失效与 `cx.drop_image` 清理。已解码的阅读帧由呈现器持有，避免二次解码 |
| GPU 呈现 | 按设备、内容版本、变体和输出尺寸复用源纹理、块及目标池。源纹理与视口输出分别计量 | 回收先退役，待 GPU 和合成器释放后再复用。设备重建使旧句柄失效。逐帧记录命中、上传、回读、占用和退役数量 |

#### 7.6 P1 与 P2 对照范围

下表仅列研究入口。对照结果用于构造测试和解释差异，不据此增加生产依赖。

| 优先级与快照 | 核对内容 | 使用边界 |
| --- | --- | --- |
| P1 · `z16166/SimpleImageViewer@99090bec` | 大图与 Tiles 的逐帧调度、预览过渡、过期请求和重试 | GPL-3.0，仅做行为对照 |
| P1 · `dllu/sriv@d10a394` | `renderer.rs`、`image_io/tiling.rs` 中的纹理驻留、上传和分块 | 所查发布源码包未见许可文件，许可待核实，仅作设计参考 |
| P1 · `andrizan/comicRD@1af2b22` | ComicRD 的 `comicrd_core/src/reader.rs`，历史、进度、书签、收藏与桥接 | 对照 Rust Reader 的职责划分，来源仍持有历史与进度 |
| P1 · `ggand0/viewskater@6ab9bf7` | `SlidingWindowCache`、`DecodeLruCache`、每帧上传限额和 `SliderLoader` 节流 | 用快翻、反向与拖动页码轨迹对照已有调度，按字节和命中率调参 |
| P2 · `rippa-the-hutt/mcomix-rs@236eccc` | `rust/src/layout.rs`、`lastread.rs` | 只参考布局、页序和续读业务 |
| P2 · `Jianqoq/tileink@93529ce` | Tileink 的后续变化 | 观察，暂不引入 |
| P2 · `tpt-solutions/tpt-w-view@2d863c2` | 清单所指 tpt-view 的 `core/src/tiling.rs` | 只看分块内核，不引入应用层 |

#### 7.7 同机评测与切换门槛

**建议的评测约定，待评审，尚无三组数据**

相同设备、倍率、刷新率、亮度和功耗模式下固定输入轨迹、页表、解码设置与网络回放。冷热分开，轮换顺序。每场景每组至少 5 轮、每轮交互至少 60 秒，首开至少 30 个独立样本，长稳另测 30 分钟。比较散图、CBZ/CBR、JXL/AVIF、透明图、超长条漫、六种阅读模式、快速翻页、平移缩放、窗口变化和增强开关。先判定页序、色彩、清晰度、边缘、文字、进度与手势一致。

- Rust 分段时间戳和系统帧追踪关联同一帧。记录首个可读帧与全清晰帧、翻页和输入到实际显示的 P50/P95/P99、超帧率、回读与复制字节、CPU/GPU 内存峰值、单位时间能耗和温升。无法获得真实显示时间时标记为代理指标，该项保持 unknown。
- 建议快路径稳态全帧 GPU 到 CPU 回读为零，热态连续交互至少 99% 的帧在刷新周期内交付，输入到显示 P99 在两个刷新周期内。以翻页 P95 或单位时间能耗改善至少 15% 且其他关键指标无超过 5% 的可重复退化为切换候选条件。先报告波动与样本数，评审确定阈值后固定再测。
- 任何功能退化、画质损失、崩溃或泄漏阻止切换。无可重复收益则保持 A 并继续定位瓶颈。B、C 同等时按实际输入、裁剪与生命周期稳定性选择维护成本较低的一条。不把单平台结论外推。

### 8. Breeze 保持原运行时与插件协议

对应 `contract.plugin_host.legacy_coexistence`、`feature.module.capability_dispatch` 和 ADR-0031/0032。Breeze 继续使用 Rossi 的 rquickjs，`nshm` 负责应用组件和原生能力装配，二者分别管理版本、加载、权限与卸载。

1. **复用现有入口**。站点、首页、搜索、详情、章节和图片优先经 `VenireBreezePluginBridge` 与 `RossiBreezePluginBridge`。保留 `breeze.`、`venire-breeze://pic`、`VenireQjsPluginHostRegistry`、`RossiQjsPluginHost`、FRB 与 windcore。调用仅公开按业务授权的操作，不向页面提供任意脚本执行入口。
2. **持有期**。先把安装、初始化、网络上下文、更新检查和回调从启动页面移到现有应用服务。再由类型化 NSH 适配器连接同一服务。按运行时、来源、账号与任务组隔离。UI 热更新、换页和重挂都不卸载插件。退出账号、卸载、更新或显式取消按作用域终止任务，清除相关回调和资源，其他窗口的下载可继续。
3. **兼容矩阵**。保留 `.js / .cjs / .br`、CommonJS、`getInfo`、常驻加载、字节码命中、版本或内容不符时回源、更新失败回退、`callJson`、`extern`、`cancelTaskGroup` 与 `dropRuntime`。图像仍走 CBOR v1 和媒体缓存，插件字节码不得跨 VM 复用。旧 `dart.*`、`flutter.*` 名字、参数和错误模型保持，逐个将实现换成 Rust 服务或系统 UI 代理，含语言、版本、通知、OpenCC、配置与图像处理。
4. **隔离**。NSH 的 `quickjs-jit 0.15.1` 与 Rossi 的 `rquickjs 0.12.0`、Breeze `rquickjs-sys 0.12.2` fork 存在链接冲突风险。已有静态合并反例。首选隔离动态库、限制可见符号，平台受限时评估带前缀的私有符号构建。逐目标检查符号表、实际入口、加载顺序及真包双向调用。两个 Context 无法解决链接问题。只传有版本的数据、任务和会话引用，禁止传 VM 指针。动态库不提供进程级故障隔离。
5. **权限**。沿用站点网络策略、账号凭据与存储分区，`injectFilesystem: false`。插件不得自动获得 Skwir 根授权，Web 预览不加载真实凭据。旧 Breeze 数据按 ADR-0019 只读兼容，不自动合并分叉库。保留 Ptilo Rust 外站职责，统一原生插件体系不接管旧脚本。若发行构建无法隔离双运行时，该平台不加载冲突组合，保留原 Flutter 发行路径。

## Risks / Trade-offs

| 风险 | 缓解与停止条件 |
| --- | --- |
| 原生覆盖层挡住弹窗、焦点或返回由两边消费 | 将整页与所属弹层合并到同一根。未通过命中、无障碍和焦点测试时关闭该页开关 |
| 两套前端导致内存上升、重连重复提交 | 逐页记录驻留内存、存活引擎和订阅数。销毁后未回落或出现重复副作用时停止扩面，保留原入口 |
| Skwir 带入桌面依赖、缺少授权或误认历史文件 | 移动按最小依赖图单独编译。身份不明阻止写入，保留原位置和恢复路径 |
| GPU 优化牺牲画质或增加复制 | 先过同页画质与手势验收，再比较 A/B/C。未达标保留各平台已通过的路径 |
| 旧迁移工具只识别 Dart 映射 | 先设计对等的 TSX 符号、绑定命中和截图检查，负样本必须失败。获批扩展既有门禁前保持原状态，不为新 UI 建平行账本 |
| 主规格与在途变更修改同一需求 | 同步前按下表逐项重读最新全文并合并场景。若无共同结论则暂停同步，不能靠覆盖文件解决冲突 |

### 与并行提案的关系

| 既有变更 | 继承或隔离方式 |
| --- | --- |
| `consolidate-prisma-into-ptilo-rust` | 主规格仍提 Prisma 注册，ADR-0032 已将外站执行归入 Ptilo Rust。模块分发增量沿用该变更的账号、同步和注册场景，避免恢复旧注册器 |
| `add-ptilo-telegram-client`、`align-ptilo-android-build` | 继承已划定前缀的异步路由、版本和依赖约束。合并时避免同标题互相覆盖 |
| `freya-visible-downloads-and-media-visibility`、`customize-rossi-file-manager-command-surface` | 只适配既有根、交付模式与动作模型，不接管路径迁移、媒体策略或重排用户命令 |
| `add-workspace-undo`、`enable-progressive-jxl-reading`、`add-reader-auto-save` | 继续原撤销域、页身份与缓存、按来源保存。读取者更换不产生额外业务事件 |
| `unified-plugin-host` | 只引用共存契约，保留旧插件加载器和暂停中的 Go 构建状态，不重复定义同名需求 |

## Migration Plan

以下为评审建议。阶段内按平台独立判定，默认关闭新路径。先验证高风险技术，再决定生产迁移投入。代码、子仓与默认值变更均留待实施。

**四项 POC 的依赖与判定**。编号表示研究顺序。桌面验证可提前，首期产品验收仍先 Android 真机 Flutter 内嵌，再 macOS 同窗。POC-1、POC-2 只决定对应桌面候选是否继续，POC-3 可用现有呈现器独立进行。POC-4 归入后续研究。各项均为 Unknown/Needs Verification，实验通过仍须满足第 7.7 节和实际入口的验收条件。

| 实验 | 输入与通过条件 | 未达标时 |
| --- | --- | --- |
| POC-1 呈现 | 先以 4K 核对格式与复用，再用 10000 × 8000 和 4000 × 20000 两张 80 MP 图覆盖 Metal 整图与分块。补测单边 16384 / 16385 和奇数尺寸。120 Hz 设备连续缩放、平移，目标为源已驻留、输出未命中时，从提交重采样命令到 GPU 完成的 P95 < 3 ms。无源驻留的分块路径单列上传与重采样耗时。另记实际显示、复制字节、内存峰值、透明与色彩、设备恢复 | 输出缓存命中另列，CPU 墙钟不能代替 GPU 完成时间。没有 120 Hz 或时间戳证据时对应目标保持未知。回读路径单列，不计入无回读快路径 |
| POC-2 混合输入 | 在 POC-1 可用画布上挂 NSH 工具条和侧栏，逐次核对按钮、滚轮、拖拽、遮挡、焦点、裁剪和重挂。每个手势仅由预期区域消费一次 | 按钮事件误穿透到画布、重复处理、焦点丢失或重挂泄漏时停用该组合 |
| POC-3 阅读调度 | 16 GB 设备以至少 100 页的 CBZ、AVIF、JXL 样本连续运行 30 分钟。快翻、反向、跳页、缩放和隐藏恢复后，同键无重复并发解码，无旧帧覆盖。比较预热后相同循环的 RSS、GPU 驻留及在途字节，须符合预设预算且无持续增长 | 与原策略回放同一轨迹，逐项撤回造成错误或预算超限的策略 |
| POC-4 Freya 索引 | 10 万项隔离图库，按同一复杂查询集对照位图与 SQL。热态查询从解析到结果 ID 集生成的 P95 目标 < 10 ms，另报冷启动、索引成本、改名与 Sidecar 一致性 | 错配、漏更新、冲突丢失或收益不足时保留现有实现，不影响首期 |

| 阶段 | 交付顺序和依赖 | 放行条件与退回点 |
| --- | --- | --- |
| 首期准备 | 固定旧版行为、输入、主题、设备、性能阈值和依赖。先 Android 真机，再 macOS。各自先验证 Flutter 内嵌根、双 VM、焦点、双热更新和销毁重建 | 旧版样本可回放，横屏问题已定位且相关流程通过。双 VM 隔离失败禁止同包启用，保留旧发行路径 |
| 1A 文件选择器 | 在原入口接入裁剪后的 Skwir 核心和选择 UI，旧 Reader 先消费结果。桌面先验证原面板，移动落 TSX 触控层。先用授权目录，再测无路径来源 | 枚举、筛选、定位、监听、导入、撤权与取消通过。逐端报告原组件复用或交互移植。新面板失败可退回原选择入口 |
| 1B NSH Reader | 与 1A 可并行。先让现有来源打开 NSH 阅读页，验证 B 和桌面 C，复用 Wulfperl、Breeze 与来源委托。共享控件随业务页迁入 | 原入口功能、画质和手势逐项对照，性能按第 7 节判定。页面或画布独立回退，不丢阅读状态 |
| 1C 联合交付 | 1A、1B 通过后串联实际入口。在本地、下载、Breeze 以及 Ptilo 原位路径验收，Flutter 继续托管泳道和气泡 | 两套主题都完成选中散图指定页、目录和归档 → 翻页缩放 → 返回选择器 → 重开续读。冷启动、后台恢复、导入取消、旧版回退与来源分账通过，才逐平台放行 |
| 2 扩展页面与文件操作 | 依次迁移外观设置、标签、插件管理、站点与详情。书架与下载消费者接入同一读取服务，文件写入按操作单独评审 | 每项核对真实写回、授权、冲突、撤销和后台任务。回退不重放已提交的写入 |
| 3 工作区 | 保留首期已验收的业务页面，依次替换泳道、气泡和顶层工作区。桌面评估统一 GPUI 宿主 | 逐项验证视口、保活、切换、输入、拖放和返回栈。未通过时仍由旧壳编排 |
| 4 宿主替换 | 按平台切换应用入口、导航、启动、深链、通知、权限、文件关联、窗口、输入、无障碍和后台任务 | 以独立候选包演练升级与退回，原包仍可读取同一偏好、队列和断点。无 Flutter 回退能力未齐全时保留旧包 |
| 5 退役 | 每个平台单独核查全部路由、原生库、共享播放器与小说能力、旧回调、绑定和发行证据 | 验收后再移除该平台 Flutter 依赖。以最近可读同一数据的已签名包回退。其他平台和子仓独立版不跟随删除 |

**首期回退演练**。在同一书目用旧选择器与旧 Reader 取基线，再分别测试新选择器与旧 Reader、旧选择器与新 Reader、两者都新。已支持的文件引用须能回传，若旧组件只接收路径则使用已授权的受限适配或明确提示重选。切换从下一次请求生效，进行中的导入沿用原执行者。跨模式无法恢复时保留旧默认，禁止无提示跳页、无授权复制或重复导入。

**证据规则**。每次切换关联稳定 ID、平台、版本、实际后端、同脚本对照、异常恢复和退回结果。沿用 `docs/parity/reports/` 与 `docs/parity/screenshots/`。Ptilo 保留 CMP 与 Flutter 原有证据，另加对应 NSH 真实截图。执行 ADR-0006 的后端、桥接和 UI 三层及账本四项硬检查。按实测 `VERIFIED / TOTAL` 汇报，未覆盖项保持 Unknown/Needs Verification。真实视觉核对需记录每组 added、removed、modified 与 regression，不能用 Web 预览或通过编译替代。主规格、注册表、设计、账本和归档均另行处理。

## Open Questions

- 哪些设备和刷新率能提供真实呈现时间与能耗计数器？在基线阶段列出代理指标和不可测项，缺失项不能用于宣称收益。
- Android 横屏匹配错误来自布局、可见区域、图像版本还是采样方法？以同一作品的界面树、实际边界和设备截图定位。
- 哪些平台可直接采用受控动态库，哪些需要私有符号构建？在各自签名包中复查，不能沿用 macOS 实验结论。
- Skwir 地址栏与列表依赖哪些特有 GPUI 补丁？在 macOS 是否有不接管应用循环的子视图路径？以原生组件移植、真实 Flutter 同窗挂载两次独立验收作答。
- Skwir 的哪些最小改动可由上游承接？保留可回放补丁，按每次依赖升级的实际差异决定同步方法。
