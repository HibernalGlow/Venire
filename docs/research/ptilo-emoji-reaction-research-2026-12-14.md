# Ptilo 收藏系统：Emoji Reaction 与无感分类交互调研

日期：2026-12-14
范围：作品（Artwork）与作者（Artist）的私人评价体系
状态：调研 + 方案提案（未实现）

---

## 0. 结论先行

**推荐方案：单层 Reaction + 双作用域 + 保存视图。**

一句话：Emoji 就是标签，只是长得好看、点得快。不要做「Emoji 层 → 语义标签层 → 集合层」三层结构，那是把标签管理器换个皮肤。

四条硬结论：

1. **Emoji 集合必须封闭且可扩展**。GitHub 用固定 8 个值（`+1 -1 laugh confused heart hooray rocket eyes`）撑起了整个 issue 追踪生态，说明封闭集合不是限制，是可用性的来源。Ptilo 用「12 个内置 + 用户自建」，不是全量 Unicode。
2. **作品与作者的 Reaction 必须是两个独立作用域**，物理上分开存储、分开查询、分开展示。任何「作者 Emoji 自动继承到作品」的设计都会在 3000 条收藏后变成噪音。
3. **Reaction 与「保存视图」之间不需要中间层**。筛选条件本身就是可保存对象（GitHub Projects views、Linear Custom Views 都是这个结构），不需要先建「集合」再把东西放进去。
4. **卡片上默认不显示 Reaction 区域**。空状态隐藏，有值才出现，且最多 3 个。这是 Google Photos 与 Linear 的共同做法，也是卡片不拥挤的唯一办法。

---

## 1. 产品案例对比

### 1.1 对比表

| 产品 | 功能 | 交互入口 | 选择器 | 状态展示 | 移动端 | 值得借鉴 | 局限 |
|---|---|---|---|---|---|---|---|
| **GitHub** | Issue / PR / Discussion / 评论的 Reaction | 对象底部固定 Reaction 按钮；hover 出快捷条 | 固定 8 个值，无搜索、无自定义 | 聚合计数 + 自己参与的高亮；`+1 12` 形式 | 长按出快捷条，同桌面 | 封闭枚举 + 聚合计数；Reaction 与 Labels 明确分工（表达 vs 分类） | 值不可扩展；Reaction 无法参与筛选（只能按 `reactions:` 数量排序） |
| **Linear** | Issue / 评论 / 项目更新 / 计划更新的 Reaction | 内容操作区，与评论按钮同级 | 全量 Unicode + 可上传自定义 emoji（JPG/GIF/PNG） | 聚合计数，自己参与的高亮 | 支持，位置一致 | 自定义 emoji 走「设置里上传」而非「每次选择时创建」，不污染高频路径 | Reaction 与 Label 完全脱节，Reaction 不能筛选 |
| **Figma / FigJam** | Stamp（持久标记）与 Emote（临时表达） | 工具栏 Stamp 工具，快捷键 `E` | Stamp wheel：中心是「最近 + 常用」组合，`+` 展开全量 | Stamp 贴在画布对象上，随对象移动；hover 看是谁贴的 | 触屏支持 | **最近+常用合并成一个轮盘中心**，是目前见过最高效的组织方式 | 是画布空间标记，不是列表项属性；不可检索 |
| **Notion** | 页面 / 块 / 文本片段 / 评论的 Reaction | 选中内容 → 菜单里的 🙂；评论右上角 🙂 | 全量 emoji 选择器 | 聚合计数 | 移动端点评论 → 右上角 🙂 | 入口跟随「选中对象」，不预设位置 | 入口分散在多处（页面、块、文本、评论各一套），学习成本高 |
| **Google Photos** | 共享相册中的 like 与评论 | 相册活动视图 | **官方文档只记录了 like 与评论，未见多 emoji Reaction 选择器** | 活动视图里显示谁看过/赞过/评论过 | 支持 | 私人标记与共享互动的边界处理 | 见下方「证据边界」说明 |
| **Hydrus** | 本地文件的 Rating Service | 缩略图角标 + 编辑面板 | 三种服务类型：like/dislike（开关）、numerical（1–20 星）、inc/dec（正整数） | 缩略图上可显示，且可配置「空值也显示」 | 桌面为主 | **多套并行 Rating Service**，每套独立命名、独立形状、独立颜色 | 配置成本高，是「重度用户工具」而非「无感」 |
| **Gmail** | Superstars | 星标列点击 | 可启用多星（多套 star 图标） | 星标列 | 支持 | 单列多态，零新增 UI 面积 | 语义靠用户自己记；无法组合筛选 |

### 1.2 证据边界（必须说清楚的部分）

调研过程中对 **Google Photos 的 Emoji Reaction** 存在证据不足，如实记录：

- Google Photos 官方帮助中心可检索到的相关文档是「Share photos & videos」（`support.google.com/photos/answer/6131416`），其中描述的是共享相册/会话中的 **like、comment、activity view**，即「谁看过、谁赞过、谁评论过」，**没有描述多 emoji Reaction 选择器**。
- 因此本报告**不把 Google Photos 当作「多 Emoji Reaction 入口设计」的正面案例**。它在本次调研中的价值是：**私人标记（face group label，仅自己可见）与共享互动（like/comment）在同一产品里被明确分开**——这一点直接支撑 Ptilo 的「私人评价 ≠ 社交 Reaction」定位。
- 如果后续确认 Google Photos 确实上线了多 emoji Reaction，需要重新核对入口与选择器细节，届时再修订本节。

同理，**Figma Design 文件**（非 FigJam）的 emoji reaction 未取得官方文档证据，本报告只用 FigJam 的 Stamp/Emote 作为案例。

### 1.3 三个关键对照

**GitHub：Reaction 与 Label 是两套东西，且都不够用**

- Reaction = 8 个固定值，表达情绪，聚合计数，**不可筛选**（只能按 reaction 数量排序）。
- Label = 自由命名、可配色、**可筛选**、可组合（`label:bug label:urgent` 是 AND）。
- 结论：GitHub 把「表达」和「分类」彻底分开，代价是两者不互通。Ptilo 不该重复这个割裂——**Emoji 应该同时是表达和分类**，因为私人收藏里没有「多人投票」这个维度，聚合计数毫无意义。

**Linear：自定义 emoji 的正确做法**

- 全量 Unicode 可用 + 自定义 emoji 上传，但上传入口在 `Settings > Features > Emojis`，**不在选择器里**。
- 结论：高频路径（选 emoji）保持纯净，低频路径（造 emoji）挪到设置。Ptilo 照抄这个分层。

**Hydrus：多套并行 Rating 是「重度工具」的答案，不是「无感」的答案**

- Hydrus 允许同时存在 like/dislike、1–20 星、inc/dec 三套服务，每套独立形状与颜色。
- 这是给「已经知道自己要什么」的用户准备的。Ptilo 的目标是「收藏时不需要思考」，所以**只做一套**，但允许这一套内部有多个值。

---

## 2. Ptilo 现状（代码事实）

调研基于 `vendor/ptilo` 实际代码，不是推测：

- **没有任何 Reaction / Rating 系统**。全仓 `flutter/lib` 下 `emoji` 仅出现在统计页的人格化文案（`ptilo_stats_widgets.dart`），与收藏评价无关。
- **已有 Keep（留存）**：`MultiSourceKeepRepository`，以 `(sourceId, nativeId)` 复合主键存储，是布尔状态（留/不留）。
- **已有标签工作区**：`TagWorkspaceModels.kt` 定义了 `TagGroup`（含 `TagGroupCategory`：角色/画风/服装/构图/主题/自定义）、`TagRelation`（同义/父级/关联/废弃）、`TagUsageEntry`（含 `lastUsedAt`、`count`）。**这已经是「语义标签层」的雏形**。
- **已有统一筛选模型**：`PtiloUnifiedFilter`（`ptilo_unified_filter.dart`，519 行），已支持 query / tag / 多条件排序链 / 收藏数区间 / 时间区间 / 画幅 / 清晰度 / 作品类别 / AI / R18 / 隐藏已收藏 / 应用屏蔽，并通过 `summaryChips` 输出「已激活维度」胶囊，由 `PtiloCollectionActiveFilterChips` 渲染。
- **已有保存的采集池**：`LocalCollectionPool`（`poolId` / `seedQuery` / `maxRating` / 状态机），是「按种子标签持续采集」的持久化对象。

**这意味着**：Ptilo 不需要新建「筛选系统」，只需要给 `PtiloUnifiedFilter` 增加一个 `reactions` 维度，并给 `LocalCollectionPool` 式的持久化加一个「保存当前筛选」的对象。这是本方案成本最低的地方，也是最容易被忽略的地方——**不要另起一套筛选 UI**。

---

## 3. 重点问题分析

### A. Reaction 入口设计

| 方案 | 桌面 | Android 触屏 | 评价 |
|---|---|---|---|
| 卡片底部常驻 3 个 emoji | 占位固定，视觉噪音大 | 占位更贵 | ✗ 违反「不要大面积永久占位」 |
| Hover 出快捷条 | 自然，零成本 | **无 hover 概念，直接失效** | ✗ 不能作为唯一入口 |
| 长按出快捷条 | 可用但慢 | 自然 | ✓ 作为移动端主入口 |
| 独立 emoji 按钮 → 弹选择器 | 多一次点击 | 多一次点击 | ✓ 作为兜底入口 |
| 双击 | 快，但语义不明（双击通常是放大/收藏） | 与双击缩放冲突 | ✗ Ptilo 详情页已有双击手势 |

**结论：入口分三层，按「当前是否已有 Reaction」决定。**

1. **无 Reaction 时**：卡片右下角一个极轻的 `＋` 幽灵按钮（仅 hover / 长按 / 卡片聚焦时显现）。点击 → 快捷条。
2. **有 Reaction 时**：直接显示已选的 emoji 胶囊（最多 3 个），点击任一胶囊 → 该 emoji 取消；胶囊右侧 `＋` → 快捷条。
3. **详情页**：固定位置的一行 Reaction 区（因为详情页有空间，且是「认真评价」的场景）。

移动端与桌面端**共用同一套**：长按 = 打开快捷条，点胶囊 = 取消，点 `＋` = 快捷条。桌面额外支持 hover 显现 `＋`，仅此一个差异。

### B. Emoji Picker 设计

**分层：快捷条（Quick Bar）→ 完整选择器（Full Picker）。**

- **快捷条**：一行 6 个。内容 = 「最近使用的 3 个」+「当前作用域的 3 个默认」。**不是固定 6 个默认值**，而是随使用漂移。这是 FigJam stamp wheel 中心「最近+常用」的列表版。
- **完整选择器**：底部弹层（sheet），三区：
  1. 顶部：搜索框（按 emoji 名称 / 自定义标签搜）
  2. 中部：**Ptilo 内置分组**（不是 Unicode 分组）：`喜爱 / 画风 / 构图 / 色彩 / 情绪 / 用途 / 其他`
  3. 底部：`＋ 新建自定义 emoji`（低频，但要在，否则用户被迫用不合适的 emoji）
- **不做全量 Unicode 列表**。理由：全量列表意味着用户要「找」，而目标是无感。内置 12–18 个覆盖 90% 场景，剩下的用自定义补。
- **自定义 emoji 的创建入口**：完整选择器底部 + 设置页各一个。创建时要求填「名称」（用于搜索与筛选 chip 文案），emoji 本身可选 Unicode 或上传图片。

**内置集合（建议 12 个，作品与作者共用词表但独立赋值）**：

| Emoji | 名称 | 语义 |
|---|---|---|
| ❤️ | 喜欢 | 总体偏好，最高频 |
| 🔥 | 强烈 | 强度高于喜欢 |
| 🎨 | 画风 | 风格本身值得记 |
| ✨ | 构图 | 构图/镜头 |
| 🌸 | 色彩 | 配色 |
| 📌 | 重看 | 待回访，有行动含义 |
| 😂 | 好笑 | 情绪 |
| 😢 | 触动 | 情绪 |
| 🖤 | 暗黑 | 题材/氛围 |
| 🧠 | 设定 | 世界观/叙事 |
| 📖 | 剧情 | 叙事质量 |
| ⏳ | 待定 | 「先记下，回头再评」 |

`⏳ 待定` 是关键设计：它让「收藏时不想思考」有一个合法出口，而不是强迫用户跳过。

### C. 已有 Reaction 的展示

- **排列**：按「用户自定义优先级」排序，不是按添加时间。默认优先级 = 内置表顺序。用户可在设置里拖动排序（低频）。
- **不显示数量**。私人收藏里「数量」永远是 1，显示计数是无意义的社交残留。
- **选中状态**：胶囊填充色 = 主题色 tonal container，未选中 = 描边。因为全是「自己选的」，不存在「别人选的」这种状态。
- **空状态隐藏整个区域**，不留占位。
- **超过 3 个折叠**：显示前 3 个 + `+N` 徽标，点击展开。详情页不折叠（空间够）。
- **卡片底部拥挤**：Reaction 胶囊与「作者名 / 收藏数」同一行右对齐，高度 20–22px，不新增行高。

### D. 作品与作者的独立管理

**核心机制：Reaction 是 `(subjectType, subjectId, emojiId)` 三元组。**

```
subjectType: ARTWORK | ARTIST
subjectId:   MediaKey(sourceId, nativeId)  |  artistId
emojiId:     内置 id 或自定义 id
```

- 物理上同一张表，逻辑上两个作用域。查询永远带 `subjectType`。
- **绝不自动继承**。作者有 🎨 不代表其作品有 🎨。这是本方案最重要的一条。
- **但提供「一键应用」**：在作者页可以「把作者的 🎨 应用到其全部作品」——**用户主动触发，且可撤销**。这是「省力」和「自动污染」的分界线：省力要用户点一下，自动则是产品替他决定。
- **交叉查询**：`作者有 🎨 AND 作品有 🔥` 是合法的组合筛选，因为两个作用域在同一个筛选模型里，用 `scope` 区分。

### E. 无感分类与后期整理

**结论：不要三层，要两层半。**

- 第一层：**Reaction**（Emoji，即时，表达 + 分类合一）
- 第二层：**Saved View**（保存的筛选条件，动态集合，不存成员）
- 那「半层」是：**TagGroup**（Ptilo 已有，语义标签，用于「画风/构图」这类需要文字检索的维度）

为什么不需要独立的「Collections」实体：因为「集合」= 保存的筛选条件。一旦集合是静态成员列表，就必须回答「新收藏要不要进这个集合」，而无感分类的答案是「不要问」。动态视图天然解决这个问题。

为什么 TagGroup 保留但不前置：Ptilo 已有 `TagGroup` 且带 `TagGroupCategory`（画风/构图/服装/主题），这是**搜索用的**，不是**收藏时用的**。它应该活在「整理」入口里，不出现在收藏路径上。

**Emoji 与语义标签的关联**：不做自动映射。允许用户给某个自定义 emoji 挂一个「等价标签」（如 🎨 ↔ `style:painterly`），用于搜索时互通。这是可选的、后置的，不是必填。

---

## 4. 交互流程分析

### 流程 1：首次收藏作品

1. 用户在作品卡片/详情页点收藏（现有行为，不变）
2. 收藏成功后，卡片右下角出现极轻的 `＋`（1.5s 后淡出，hover/长按再出现）
3. 用户**可以完全忽略它**，收藏已完成
4. 若用户点 `＋` → 快捷条从卡片下方浮出（6 个 emoji，含最近使用）
5. 点一个 → 胶囊立即出现在卡片上，快捷条关闭
6. **全程无弹窗、无表单、无必填项**

### 流程 2：给已有作品添加多个 Emoji

1. 卡片上点 `＋`（或详情页 Reaction 区点 `＋`）
2. 快捷条出现，已选中的 emoji 显示为选中态
3. 连续点多个 → 每个立即生效，快捷条**不关闭**（支持连续多选）
4. 点快捷条右侧「更多」→ 完整选择器
5. 在完整选择器里多选 → 关闭时一次性提交
6. 卡片上胶囊按优先级重排

### 流程 3：取消一个 Emoji

1. 点卡片上该 emoji 胶囊 → 立即取消（无确认）
2. 或打开快捷条，点已选中的 emoji → 取消
3. 撤销：底部 Snackbar「已移除 ❤️ · 撤销」，5s 内可撤销

### 流程 4：给作者添加私人评价

1. 进入作者页（`ptilo_artist_workspace`）
2. 头部 profile 区下方有独立的「我的评价」行（与作品 Reaction 视觉同构，但位置独立）
3. 点 `＋` → 同样的快捷条
4. 作者页顶部显示作者 Reaction 胶囊；作品网格里的卡片**不显示**作者的 Reaction
5. 作者页可选操作：「应用到其全部作品」（二次确认，可撤销）

### 流程 5：批量整理已有收藏

1. 进入库页 → 长按卡片进入多选模式（现有行为）
2. 选中 N 个 → 底部操作条出现「评价」按钮
3. 点「评价」→ 快捷条，选中 emoji 后**批量添加**（不覆盖已有）
4. 操作条另有「移除评价」→ 显示当前选中项的所有 emoji 并集，点选移除
5. 全程不进入独立页面

### 流程 6：根据多个 Emoji 筛选作品

1. 库页顶部筛选条（现有 `PtiloCollectionActiveFilterChips` 所在位置）
2. 点「筛选」→ 统一筛选面板（现有 `ptilo_unified_collection_filter_sheet`）新增「评价」分区
3. 分区内：作用域切换（作品 / 作者）+ emoji 多选 + 匹配模式（任一 / 全部 / 排除）
4. 应用后，筛选条出现胶囊 `❤️🔥 作品`，可单独移除
5. 结果即时更新

### 流程 7：保存一个动态集合

1. 筛好条件后，筛选条右侧出现「保存为视图」
2. 命名（默认自动生成，如「❤️ + 🔥 的作品」）
3. 保存后出现在侧栏「我的视图」下
4. 视图是**动态的**：新收藏只要满足条件就自动进入
5. 视图可编辑条件、可重命名、可删除；删除不影响任何 Reaction 数据

---

## 5. 最终交互方案

### 5.1 卡片默认显示什么

- **无 Reaction**：不显示任何 Reaction 元素。右下角 `＋` 仅在 hover / 长按 / 键盘聚焦时出现，静止态不可见。
- **有 Reaction**：最多 3 个 20px 胶囊，右对齐，与元信息同行。超出显示 `+N`。
- 卡片高度**不因 Reaction 变化**（胶囊在既有行内，不新增行）。

### 5.2 Emoji 快捷入口在哪里

| 位置 | 桌面 | 移动 |
|---|---|---|
| 卡片 | hover 显 `＋`；点胶囊取消 | 长按卡片 → 快捷条；点胶囊取消 |
| 详情页 | 固定 Reaction 行，常驻 | 同左 |
| 作者页 | profile 下方独立行 | 同左 |
| 多选模式 | 底部操作条「评价」 | 同左 |

### 5.3 完整 Picker 怎么打开

- 快捷条最右侧 `⋯` → 完整选择器（底部 sheet）
- 或详情页 Reaction 行的「更多」
- 完整选择器 = 搜索 + Ptilo 分组 + 自定义创建

### 5.4 最近使用与常用如何管理

- 每个作用域（作品/作者）**独立**记录最近使用（因为给作品打 🎨 和给作者打 🎨 是不同习惯）
- 快捷条 = 最近 3 个 + 该作用域默认 3 个
- 最近使用按「最后使用时间」排序，去重，容量 12
- 用户可在设置里固定某 6 个（覆盖动态），默认不固定

### 5.5 作品页与作者页分别怎么设计

- **作品详情页**：Reaction 行在标题下方、标签上方。一行，可换行，不折叠。
- **作者页**：Reaction 行在 profile 卡片内、bio 下方。视觉上明确属于「这个作者」，与作品网格物理分离。
- **作者页的作品网格**：卡片只显示**作品自己的** Reaction，绝不显示作者的。

### 5.6 桌面端与移动端适配

| 维度 | 桌面 | 移动 |
|---|---|---|
| 打开快捷条 | hover `＋` / 点击 | 长按 / 点击 `＋` |
| 快捷条形态 | 卡片下方 popover | 底部 sheet（更易触达） |
| 取消 | 点胶囊 | 点胶囊 |
| 多选 | 支持 | 支持 |
| 完整选择器 | popover（宽 320） | 底部 sheet（全宽） |

### 5.7 批量整理与动态集合

- 批量：多选 → 操作条 → 评价（添加/移除），不覆盖已有
- 动态集合：保存筛选条件，不存成员；侧栏「我的视图」

---

## 6. 方案比较

### 方案 A：单层 Reaction + 双作用域 + 保存视图（推荐）

- 操作步骤：收藏 1 步（可 0 步）；加 emoji 2 步；筛选 2 步
- 视觉占用：卡片 0 行新增（有值时 20px 胶囊在既有行）
- 学习成本：低（emoji 是通用语言）
- 高频效率：高（快捷条 2 次点击）
- 维护成本：低（一张表 + 一个筛选维度）
- 端一致性：高（同一套交互，仅呈现形态不同）

### 方案 B：Reaction + 独立 Collections 实体（静态集合）

- 操作步骤：收藏 1 步；但「放进集合」是额外 1–2 步
- 视觉占用：中（需要集合管理界面）
- 学习成本：中（要理解「集合」与「标签」的区别）
- 高频效率：低（每次收藏都要决定放哪）
- 维护成本：高（要处理「新收藏是否进集合」）
- 端一致性：中

**否决理由**：直接违反「不要在每次收藏时弹出分类窗口」「不要强制用户预先创建文件夹」。静态集合必然要求「归属决策」，而无感分类的核心是取消这个决策。

### 方案 C：纯 Tag（无 Emoji，全用文字标签）

- 操作步骤：收藏 1 步；加标签 3 步（打开输入、打字、确认）
- 视觉占用：低
- 学习成本：中（要维护词表一致性）
- 高频效率：低（打字 vs 点击）
- 维护成本：中（同义词、拼写变体）
- 端一致性：高

**否决理由**：打字成本高，且 Ptilo 已有 `TagGroup` 承担语义检索职责。Emoji 的价值恰恰是「不用打字」。

### 方案 D：Hydrus 式多套 Rating Service

- 操作步骤：需先配置服务
- 学习成本：高
- 高频效率：中
- 维护成本：高

**否决理由**：面向重度用户，违反「不要增加过多设置和心智负担」。

### 推荐：方案 A

理由：它是唯一同时满足「收藏零决策」「高频两次点击」「卡片不增行」「作品/作者隔离」「可组合筛选」的方案，且**复用 Ptilo 已有的 `PtiloUnifiedFilter` 与 `PtiloCollectionActiveFilterChips`**，实现成本最低。

---

## 7. 数据模型（实现参考）

```kotlin
enum class ReactionSubject { ARTWORK, ARTIST }

@Serializable
data class ReactionEmoji(
    val id: String,            // 内置 id 或 "custom:<uuid>"
    val glyph: String,         // Unicode emoji 或图片引用
    val label: String,         // 用于筛选 chip 与搜索
    val group: EmojiGroup,     // FAVORITE / STYLE / COMPOSITION / COLOR / MOOD / USE / OTHER
    val builtin: Boolean,
    val sortOrder: Int,
    val equivalentTag: String? = null,  // 可选：与 TagGroup 互通
)

@Serializable
data class Reaction(
    val subject: ReactionSubject,
    val subjectKey: String,    // artwork: "sourceId:nativeId" / artist: artistId
    val emojiId: String,
    val createdAt: Long,
)
```

筛选维度扩展（`PtiloUnifiedFilter` 新增字段）：

```dart
final Set<String> reactionEmojiIds;      // 选中的 emoji
final ReactionSubject? reactionScope;    // null = 不筛
final ReactionMatchMode reactionMatch;   // any | all | exclude
```

保存视图（对齐 `LocalCollectionPool` 的持久化风格）：

```kotlin
@Serializable
data class SavedReactionView(
    val viewId: String,
    val name: String,
    val filterJson: String,   // 序列化的 PtiloUnifiedFilter
    val createdAt: Long,
    val updatedAt: Long,
)
```

---

## 8. 落地顺序建议

1. **P0**：`Reaction` 表 + `ReactionEmoji` 内置 12 个 + 作品/作者双作用域读写
2. **P0**：卡片胶囊展示（最多 3 + `+N`）+ 快捷条（最近 3 + 默认 3）
3. **P1**：详情页 Reaction 行 + 作者页独立行
4. **P1**：`PtiloUnifiedFilter` 增加 reaction 维度 + 筛选面板分区
5. **P2**：保存视图 + 侧栏入口
6. **P2**：自定义 emoji 创建 + 批量操作条
7. **P3**：emoji ↔ TagGroup 等价映射 + 「应用到全部作品」

---

## 9. 来源

- GitHub REST API — Reactions（8 个固定 content 值、可作用于 comment/issue/PR/discussion）
  https://docs.github.com/en/rest/reactions/reactions
- GitHub Docs — Managing labels
  https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels
- GitHub Docs — Managing your views（保存视图、筛选、分组）
  https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/managing-your-views
- Linear Docs — Comments and reactions（全量 Unicode + 自定义 emoji 上传入口在 Settings > Features > Emojis）
  https://linear.app/docs/comment-on-issues
- Linear Docs — Filters
  https://linear.app/docs/filters
- Linear Docs — Custom Views
  https://linear.app/docs/custom-views
- Figma Learn — Stamps, emotes, and high-fives（Stamp 持久 vs Emote 临时；stamp wheel 中心为最近+常用）
  https://help.figma.com/hc/en-us/articles/1500004290981-Stamps-emotes-and-high-fives
- Notion Help — Comments, mentions & reactions（页面/块/文本/评论各自入口；移动端点评论右上角 🙂）
  https://www.notion.com/help/comments-mentions-and-reminders
- Google Photos Help — Share photos & videos（共享相册的 like / comment / activity view）
  https://support.google.com/photos/answer/6131416
- Google Photos Help — Set up & manage your face groups（私人 face label 仅自己可见）
  https://support.google.com/photos/answer/6128838
- Hydrus Developer API — Services Object（rating service 类型 6/7/22；like-dislike、numerical、inc/dec；star_shape；show_in_thumbnail）
  https://raw.githubusercontent.com/hydrusnetwork/hydrus/master/docs/developer_api.md
- Ptilo 源码：`core/domain/src/commonMain/kotlin/org/ptilo/core/domain/source/MultiSourceKeepRepository.kt`
- Ptilo 源码：`core/domain/src/commonMain/kotlin/org/ptilo/core/domain/source/TagWorkspaceModels.kt`
- Ptilo 源码：`core/domain/src/commonMain/kotlin/org/ptilo/core/domain/source/LocalCollectionPoolModels.kt`
- Ptilo 源码：`flutter/lib/workspace/ptilo_unified_filter.dart`
- Ptilo 源码：`flutter/lib/features/search/ptilo_collection_filter_bar.dart`
- Venire 视觉契约：`venire.DESIGN`（radius / motion / seed）
