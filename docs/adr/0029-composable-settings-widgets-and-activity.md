# ADR-0029：可拼装设置条目、真实组件锚点与本机设置活动统计

- **状态**：已采纳（2026-12-11）
- **关联**：[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0016](./0016-library-first-flutter-ui.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0027](./0027-content-first-spatial-widget-spec.md)

## 背景与问题

Venire 已具备两套独立能力：
1. `venire_settings_kit` 的实时预览直接编辑（`VenireSettingsLivePreview`），支持原地气泡、引线标注与窄屏编号；
2. `venire_widget_board` + `venire_widget_grid` 的内容优先空间化小组件看板（ADR-0027），已落地于 Ptilo「我的 / 发现 / 动态 / 数据中心 / 搜索」看板。

随着设置项向「可拼装」演进，暴露出四个结构问题：
1. **描述割裂**：设置页、实时预览、设置搜索与小组件看板各写一套 UI 与存储键映射，无法把某项具体设置直接钉到 Ptilo「我的」看板或子页面顶部；
2. **仿制预览与真实组件脱节**：`VenirePreviewTarget` 强依赖 `venire_settings_kit`，无法直接嵌入真实业务卡片（如 `PtiloOverlayArtworkCard`）或共享阅读器/播放器组件，迫使预览维护一份容易漂移的仿制控件；
3. **引线宽度门槛过高**：`VenireSettingsLivePreview` 两侧引线固定要求 `2 × (230 + 48) + 560 = 1116dp`，在带侧栏的设置详情页里经常直接退化为编号列表；
4. **缺少动态设置小组件底座**：缺少「最近更新」与「最常使用」两类自适应设置小组件的统一统计源，且不能被云同步/备份导入污染。

## 核心决策

### 1. 设置条目单一真源（`VenireSettingEntry`）

在 `venire_settings_kit` 引入 `VenireSettingEntry`，作为单项具体设置（而非整页设置）的统一描述：

- `id`：稳定条目 ID（如 `cards.title`、`cards.surface`）；
- `keys`：该条目控制的后端存储键列表，供定位、「最近更新」与「最常使用」统计聚合；
- `label`、`icon`：条目展示元数据；
- `editorBuilder`：原本的编辑 UI，由设置页、引线卡与小组件「原样」模式共用；
- `widgetBuilder`（可选）：专门定制的小组件化 UI；缺省时由 `VenireSettingWidget` 按控件形态自动降级生成；
- `supportedSpans`：作为小组件时支持的跨度白名单；
- `visible` / `onVisibleChanged`（可选）：绑定实时预览开关与隐藏占位。

业务设置按分区提取为条目构建函数（如 `ptiloCardsSettingEntries(store, controller)`），让设置实时预览、设置搜索与小组件看板读取同一份真源。

### 2. 真实组件零开销锚点（`VenireSettingAnchor`）

在 `venire_design_system` 提供 `VenireSettingAnchor(id, child)` 与 `VenireSettingAnchor.isPreviewing(context)`：

- **非预览态零开销**：当树上方不存在预览作用域时，直接返回 `child`，不包裹额外视觉装饰，保证信息流/阅读器等真实页面与加锚点前像素零差异；
- **预览态自动接管**：在 `VenireSettingsLivePreview` 内，锚点通过轻量作用域钩子自动接入点选、悬停高亮、虚线命中框与引线坐标采集；
- **隐藏项占位**：真实组件仅通过 `VenireSettingAnchor.isPreviewing(context)` 判断是否处于预览态，在预览态下为被关闭的元素渲染虚线占位，防止引线失去锚点；
- **单向依赖**：业务组件与共享包只依赖 `venire_design_system`，无需依赖 `venire_settings_kit`。

### 3. 实时预览三档响应式宽度

`VenireSettingsLivePreview` 新增 `minStageWidth` 参数（由各预览舞台按自身内容指定，卡片预览约 `300dp`），宽度分为三档：

1. **双侧引线**：`availableWidth >= (calloutCardWidth + calloutGap) * 2 + minStageWidth`；
2. **单侧引线（新增）**：`availableWidth >= calloutCardWidth + calloutGap + minStageWidth`，舞台居左、引线卡片统一排在右侧；
3. **窄屏编号列表**：其余宽度退回上下叠放 + 序号徽标。

### 4. 设置钉成小组件与 `VenireWidgetPlacement` 扩展

- **小组件 ID 约定**：
  - 单项设置：`setting:<entryId>`（如 `setting:cards.surface`）；
  - 动态活动组件：`settings:recent`（最近更新）、`settings:frequent`（最常使用）；
  - Ptilo「我的」看板既有 9 枚小组件 ID 保持不变，确保迁移账本与旧快照 100% 兼容。
- **持久化契约扩展（修订 ADR-0027）**：
  - `VenireWidgetPlacement` 新增可选字段 `presentation`（`WidgetPresentation.native` | `WidgetPresentation.widget`，默认 `widget`）；
  - `VenireWidgetPlacement.fromJson` / `toJson` 保留未识别的扩展字段（`extra`），确保跨版本无损透传。
- **渲染器（`VenireSettingWidget`）**：
  - 位于 `venire_settings_kit`（单向依赖 `venire_widget_board`、`venire_widget_grid`，零循环依赖）；
  - `presentation == native` 时在标准小组件外壳内直接渲染 `editorBuilder`；
  - `presentation == widget` 时优先渲染 `widgetBuilder`，无定制实现时按开关 / 选项 / 数值形态自动生成紧凑小组件界面。
- **看板载体与添加入口**：
  - 默认聚合落点为 **Ptilo「我的」看板（`me`）**；
  - 支持任意子页面顶部复用 `VenireWidgetBoard`（看板 ID `pageTop.<pageId>`），空看板不占空间；
  - `PtiloSettingsStore` 将写死的 5 个看板字段重构为按 `boardId` 索引的 Map，读写保持未知看板不丢失；
  - 两个入口：设置卡片增加「固定到…」动作；看板编辑态增加「添加小组件」（直接复用现有设置搜索挑选设置项与动态活动组件）。

### 5. Rust 侧本机设置活动统计（`ptilo_settings_activity`）

- **统计口径**：
  - **只算修改次数**：仅当用户在 UI 主动修改设置且值发生变化时计一次；单纯打开页面或检索不计入；
  - **仅本机存储**：不随云同步、设置导出或 ZIP 备份迁移；`settings.import` 与同步回放不触发活动计数，避免恢复备份后冲刷「最近更新」。
- **存储与接口（`vendor/ptilo/rust/crates/ptilo-engine`）**：
  - 新建本机表 `ptilo_settings_activity (settingKey TEXT PRIMARY KEY, editCount INTEGER NOT NULL DEFAULT 0, lastEditedAt INTEGER NOT NULL DEFAULT 0, decayedScore REAL NOT NULL DEFAULT 0.0)`；
  - 在 `settings.set` 实际写入新值时（排除内部 `__*` 键与敏感键）原子累计 `editCount`、更新 `lastEditedAt` 并按时间衰减更新 `decayedScore`；
  - 新增 `settings.activity.record`（供显式写入自定义条目/键变更，支持 `kind: "edit"`）与 `settings.activity.top`（接收 Dart 传入的 `entries: [{ id, keys }]`、`mode: "recent" | "frequent"`、`limit`，在 Rust 侧完成聚合、时间衰减与排序返回）；
  - Flutter 通过 `PtiloCoreClient` 异步调用，Ptilo CMP 可经 UniFFI 复用同一实现。

## 验收与分阶段落地

每阶段均按 [ADR-0006](./0006-parity-and-verification-gates.md) 补齐 Rust、桥接与 UI 测试，新增文案统一走 slang：

1. **阶段 0**：落地 ADR-0029、修订 ADR-0027，核查并独立处理既有的 2 个图标迁移 golden 差异；
2. **阶段 1**：拆分 `venire_settings_live_preview.dart`（保持单文件 `<= 1000` 行），落地 `VenireSettingEntry`、`VenireSettingAnchor` 与三档宽度；
3. **阶段 2**：Ptilo 卡片预览切换至真实 `PtiloOverlayArtworkCard`，加锚点与预览态虚线占位，删除仿制卡并补充信息流像素零差异 golden；
4. **阶段 3**：落地 `presentation` 字段、`VenireSettingWidget`、store 看板 Map 化、子页面顶部看板与双添加入口；
5. **阶段 4**：落地 Rust `ptilo_settings_activity` 表与两个 RPC 接口、桥接与测试，交付 `settings:recent` / `settings:frequent` 两个小组件；
6. **阶段 5**：其余 9 个设置实时预览逐个迁移至真实组件，每项独立提交。
