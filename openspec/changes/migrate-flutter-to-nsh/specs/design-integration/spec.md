# Spec Delta

<!-- 范围外（out of scope）包括修改设计令牌、增加第三套主题和用预览替代产品验收。 -->

## MODIFIED Requirements

### Requirement: 视觉契约单一真源与模块覆盖规则
系统 SHALL 以仓库根 `venire.DESIGN` 作为视觉契约的唯一权威来源；业务模块 SHALL NOT 另建平行设计系统；模块如需差异化视觉，SHALL 在与自身代码同一 git 仓库内建立模块级 `.design`，通过 `extends` 继承根契约且只做增量覆盖。

#### Scenario: 实现一个 UI 组件
- **WHEN** 任意模块实现一个 UI 组件
- **THEN** 该组件 SHALL 复用 venire_design_system 等公共包组件，并引用 venire.DESIGN 的 token 点路径，而非在业务侧手搓等价控件或硬编码视觉数值

#### Scenario: 模块需要视觉覆盖
- **WHEN** 一个模块需要不同于根契约的视觉表达
- **THEN** 模块级 `.design` SHALL 与代码同仓、以 `extends` 继承根契约、只覆盖必要的 token/component；SHALL NOT 跨 submodule 边界依赖根文件路径

#### Scenario: 视觉契约变更
- **WHEN** 一次变更被归类为 VISUAL
- **THEN** Agent SHALL 先用 design skill 的 VERIFY 报告差异，仅在用户明确要求时才更新 `.design`，并遵守 locked 路径与 SemVer

#### Scenario: 混合页面切换主题
- **WHEN** 用户在外观设置中切换 Expressive、Energy、明暗模式、动态色或减少动态效果
- **THEN** 系统 SHALL 按 venire.DESIGN 的 `themes.expressive`、`themes.energy`、`themes.dynamic_color`、`themes.dark` 与 `tokens.motion.reduced_motion` 更新宿主、已挂载页面和弹层。Energy 保持中性基底与语义光效，动态色和自定义种子色不改变其常规控件。切回 Expressive 时恢复原选色

#### Scenario: 共享控件在不同宿主呈现
- **WHEN** 同一操作控件在独立版、聚合版与迁移前后的页面上显示、聚焦、按压、选中、禁用或反向切换
- **THEN** 控件 SHALL 保持相同操作、可见焦点、读屏语义和图标含义，并遵循 venire.DESIGN 的 `tokens.radius`、`tokens.motion.spring`、`tokens.motion.roles`、`tokens.typography` 与 `policy.a11y`。导航、抽屉和气泡按 `components.floating_navigation`、`components.expressive_sheet` 与 `components.workspace_bubble` 核对

#### Scenario: 文件面板和阅读器随窗口与主题变化
- **WHEN** 用户在宽窗、窄泳道和手机上浏览、筛选、预览、确认或阅读，并切换主题或改变可用宽度
- **THEN** 应用内面板和阅读工具 SHALL 采用同一生效主题与共享控件语义，保持查询、选中、当前页及缩放位置。宽区允许并排展示位置、列表和预览，窄区折叠侧栏且预览可单步返回。确认、取消、重试和授权入口可通过当前输入方式到达，原图色彩不随控件主题改变

### Requirement: 跨框架迁移完整性检查标准
跨框架迁移 SHALL 以规格与证据为准，不以旧框架组件树为目标；对任一主要页面，规格 SHALL 能独立回答内容、布局、状态、进出条件、操作、结果、动画、形状变化、尺寸适配与验证方式；缺失项 SHALL 显式标为未知，不得默认删除。

#### Scenario: 迁移一个页面
- **WHEN** 另一个 Agent 在没有旧框架源码的情况下迁移一个页面
- **THEN** 该 Agent SHALL 仅凭 OpenSpec Requirement、稳定 ID（openspec/ids.yaml）与 venire.DESIGN 点路径即可重建该页面的行为与视觉；若仍需阅读旧框架源码才能确定关键行为，该页面规格 SHALL 被标记为不完整

#### Scenario: 迁移验收
- **WHEN** 一次迁移完成并申报验收
- **THEN** 系统 SHALL 同时满足行为规格、桥接契约与 UI/比例门禁三层验证（ADR-0006），并具备成对真实截图证据；仅有静态外观 SHALL NOT 通过验收

#### Scenario: 遇到无法确认的行为
- **WHEN** 规格无法确认某关键行为
- **THEN** Agent SHALL 明确报告该未知项并保留原有约束，不得因迁移而静默删除该功能或行为

#### Scenario: 浏览器中预览跨平台页面
- **WHEN** 开发者在 Web 预览页面并切换主题、尺寸或加载、空、错误与就绪状态
- **THEN** 预览 SHALL 复用可移植的页面和共享组件，标明替代数据、原生面板替身和不可用能力，不触发生产文件、账号、插件或下载写入。浏览器结果不得作为原生性能、手势或真实截图验收依据

#### Scenario: 选择替代阅读呈现器
- **WHEN** 一个平台评审是否将新呈现器设为默认
- **THEN** 评审 SHALL 对照同设备、同输入、同画质的发行构建，提供翻页和输入到呈现的分位耗时、清晰度、回读与复制、内存、能耗及长稳记录。缺少有效对照、出现功能损失或未达到事先确认的收益条件时保留原默认

#### Scenario: 迁移证据缺少新宿主覆盖
- **WHEN** 原有工具只核对旧界面，或缺少任一主题下相同场景的真实截图与交互对照
- **THEN** 该页面 SHALL 保持未验证状态，明确列出缺口。不得凭旧界面通过、单个示例可运行或截图相似认定完整迁移
