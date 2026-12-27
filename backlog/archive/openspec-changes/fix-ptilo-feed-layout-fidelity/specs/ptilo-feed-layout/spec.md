## ADDED Requirements

### Requirement: 作品卡片高度按真实画幅决定

作品瀑布流中的卡片高度 SHALL 由作品真实画幅决定，优先级为元数据宽高、图片 intrinsic size、来源可用比例线索。系统 SHALL NOT 在缺失宽高时用单一固定比例替代全部作品；未知尺寸 SHALL 保持未知并在图片解码后按 intrinsic size 重排，且按作品身份缓存结果。

#### Scenario: 元数据包含宽高
- **WHEN** 作品元数据提供大于 0 的宽高且用户选择瀑布流
- **THEN** 卡片高度 SHALL 按该宽高比计算，不同画幅的卡片 SHALL 呈现不同高度

#### Scenario: 元数据缺少宽高
- **WHEN** 来源没有提供宽高且用户选择瀑布流
- **THEN** 系统 SHALL NOT 把所有卡片写成同一个 `900×1200` 或 `1000×1000` 比例；图片解码后 SHALL 用 intrinsic size 更新卡片高度

#### Scenario: 显式画框模式
- **WHEN** 用户明确选择 `1:1`、`3:4` 或 `4:3` 卡片模板
- **THEN** 卡片 SHALL 使用该固定比例，且界面 SHALL 以“等高画框”而非“原比例瀑布流”表达当前模式

### Requirement: 布局模式与容器实现一致

作品流 SHALL 保证布局模式名与容器实现一致：瀑布流使用变高瀑布流容器，等高网格使用等高网格容器，信息流使用单列或社交信息流容器。系统 SHALL NOT 在瀑布流容器中强制所有卡片使用同一比例，也 SHALL NOT 在等高网格中让卡片按原画幅溢出格子。

#### Scenario: 瀑布流模式
- **WHEN** 布局模式为 `masonry`
- **THEN** 容器 SHALL 为瀑布流容器，卡片 SHALL 保留各自高度，不允许统一成等高格子

#### Scenario: 等高网格模式
- **WHEN** 布局模式为 `grid`
- **THEN** 容器 SHALL 为等高网格容器，卡片内容比例 SHALL 与格子比例一致，界面 SHALL 明确标注“等高网格”

#### Scenario: 旧持久化网格值
- **WHEN** 除本地热度榜预设列表外的页面读取到旧持久化 `grid`
- **THEN** 系统 SHALL 回落为瀑布流，而不是把瀑布流渲染成等高网格

#### Scenario: 排名与推荐批次
- **WHEN** 榜单或推荐批次页面处于瀑布流布局
- **THEN** 系统 SHALL 使用变高瀑布流容器，SHALL NOT 继续使用固定 `0.78` 或 `0.8` 的等高格子

### Requirement: 快速回顾布局不静默退化

快速回顾 SHALL 区分瀑布流、信息流、卡片栈与显式等高网格。布局按钮单击 SHALL 只在瀑布流与信息流之间切换；等高网格 SHALL 仅通过布局选项显式选择。瀑布流分支 SHALL NOT 因卡片比例模式为 `masonry` 而强制所有卡片为 `1:1`。

#### Scenario: 单击布局按钮
- **WHEN** 用户在快速回顾顶栏单击布局按钮
- **THEN** 视图 SHALL 在瀑布流与信息流之间切换，SHALL NOT 进入等高网格

#### Scenario: 选择瀑布流
- **WHEN** 用户显式选择瀑布流且批次作品画幅不同
- **THEN** 卡片 SHALL 呈现不同高度，SHALL NOT 全部变成相同的 `1:1` 方块

#### Scenario: 旧网格状态
- **WHEN** 快速回顾读取到旧持久化 `grid` 状态
- **THEN** 系统 SHALL 回落为瀑布流，同时保留用户通过布局选项重新选择等高网格的能力

#### Scenario: 历史来源批次
- **WHEN** 快速回顾以浏览历史作为来源且作品缺少宽高
- **THEN** 系统 SHALL 补齐或回填真实宽高，SHALL NOT 让整批卡片同高

### Requirement: 历史与外部来源保留画幅元数据

浏览历史、外站作品与桥接摘要 SHALL 保留真实宽高；缺失时 SHALL 使用“未知”语义，不得在数据层写成固定默认尺寸。历史记录 SHALL 在可获取宽高的写入路径持久化该信息，供快速回顾与其他历史列表复用。

#### Scenario: 写入浏览历史
- **WHEN** 详情或阅读路径拿到作品宽高并写入浏览历史
- **THEN** 历史记录 SHALL 持久化宽高，后续历史列表可直接读取

#### Scenario: 读取历史批次
- **WHEN** 快速回顾从历史表构建批次
- **THEN** 返回的作品项 SHALL 携带已持久化的宽高；缺失项 SHALL 标记未知并按需回填

#### Scenario: 外站映射缺少宽高
- **WHEN** 外站作品映射没有宽高
- **THEN** 系统 SHALL 保留未知状态，SHALL NOT 统一写成 `1000×1000`

### Requirement: 作品流布局变更具备比例与截图证据

任何作品流布局修复 SHALL 同时提供比例行为测试与视觉证据。比例测试 SHALL 用至少三种不同画幅断言卡片高度不同；视觉证据 SHALL 在真实页面采集原版与 Venire 成对截图，遵守 ADR-0006 三层门禁。

#### Scenario: 比例行为测试
- **WHEN** 为瀑布流实现或修复提交测试
- **THEN** 测试 SHALL 输入至少三种不同宽高比并断言渲染高度不同，且不得出现统一默认比例

#### Scenario: 视觉验收
- **WHEN** 将作品流布局条目标记为 `VERIFIED`
- **THEN** SHALL 提供非空的 `screenshot_evidence.baseline` 与 `screenshot_evidence.venire` 成对截图，并复跑对应 widget/golden 测试

#### Scenario: 未验证状态
- **WHEN** 尚未采集真实截图或未复跑测试
- **THEN** 状态 SHALL 保持 `source-inferred` 或 `unknown`，SHALL NOT 声称已完成 1:1 还原
