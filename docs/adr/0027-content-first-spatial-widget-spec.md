# ADR-0027：Venire 内容优先空间化小组件规范（Content-first Spatial Widget Specification）

- **状态**：已采纳（2026-12-09）
- **关联**：[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0008](./0008-pluggable-design-system-themes.md)、[ADR-0016](./0016-library-first-flutter-ui.md)

## 背景与问题

在 `ADR-0007` 统一小组件网格底座之后，实际落地到 Ptilo（发现 / 搜索 / 我的）与 Rossi 工作台时暴露出一个根本结构矛盾：**「内容展示」与「编辑管理」耦合在同一个卡片容器里**。

1. 为表明组件身份，顶部强制渲染 32dp 图标 + 标题 + 副标题 + 角标 + 右侧操作钮，在 `132–148dp` 单元格高度下吃掉近 40% 的有效内容区；
2. 拖拽排序强绑定在标题栏（`wrapHeader`），导致无法去掉标题栏；
3. 每个小组件被迫包裹在统一圆角矩形卡片与描边中，难以表达 Android Material 3 Expressive 异形小组件（四叶草、饼干、太阳、拱门等）、无边框 Ambient 信息块或共享底面模块。

## 核心决策：三层解耦模型

> **核心原则：组件标题是元数据（Metadata），不是强制展示的视觉内容。**

将 Venire 小组件系统严格拆分为三个正交层次，在 Flutter、Web、Compose Multiplatform 间共享同一份契约与 JSON 协议：

### Layer 1 · Content Surface（内容展示层 — 默认态）

- **去强制顶栏（`WidgetChromeMode`）**：
  - `ambient`：完全无标题栏，内容贴边展示，靠排版、留白、色彩与图形建立层级（参考 Pixel At a Glance、Watch Complications、Nothing OS）；
  - `minimal`：仅保留单行轻量眉标或悬浮角标；
  - `header`：传统完整顶栏（兼容存量卡片，逐步向 `ambient` / `minimal` 迁移）。
- **开放容器外观（`WidgetSurfaceStyle`）**：
  - `card`：默认圆角超椭圆实体底面；
  - `tinted`：柔和色调底面，无硬描边；
  - `borderless`：无边框、无独立背景，直接融入画布与周围空间分组；
  - `transparent`：完全透明底面，仅呈现内容与微交互；
  - `expressiveShape`：非矩形 MD3E 异形容器（绑定 `M3EShapeKind`，如 `clover4Leaf`、`cookie7Sided`、`cookie9Sided`、`sunny`、`flower`、`arch`、`softBurst`）。
- **共享底面（Shared Surface / `groupId`）**：
  - 相邻且拥有相同 `groupId` 的小组件可共享一块连续底面容器，内部通过留白与细分割线划分语义区域（例如 `下载队列 + 数据统计 + 关注画师` 组成统一工作台状态区），避免「卡片套卡片」的视觉割裂。

### Layer 2 · Interaction Overlay（编辑交互叠加层 — 编辑/选中态）

- **零重排叠加**：进入编辑态时，绝对禁止通过插入标题栏或边距把 Layer 1 内容挤扁或触发布局重排；所有编辑元素通过 `Stack` 叠加在内容之上。
- **整卡拖拽解耦**：无标题栏（`ambient`）或异形（`expressiveShape`）小组件在编辑态下，由 Overlay 承接整块区域的拖拽句柄（无需依赖标题栏）。
- **浮动元数据与手柄**：
  - 顶部悬浮半透明元数据胶囊（显示 `title` 身份名 + 跨度切换 / 前后移 / 隐藏按钮）；
  - 选中边框与吸附线 / 落点幽灵槽位预览；
  - 右下角缩放手柄与实时 `cols × rows` 吸附角标。

### Layer 3 · Contextual Inspector（上下文配置层 — 渐进展开）

- 合理默认即开箱可用，不强制首次配置；
- 点击悬浮编辑条中的配置入口或右键菜单时，侧边/浮层弹出 Inspector，集中承载：
  1. 组件身份元数据（名称、来源模块、类型）；
  2. 内容与数据源过滤参数；
  3. 尺寸跨度（`WidgetSpan`）与密度预设；
  4. 容器外观（`WidgetSurfaceStyle`）、MD3E 异形选择（`shapeToken`）、顶栏模式（`WidgetChromeMode`）与共享底面分组（`groupId`）。

## 尺寸模型与语义形变（Morphing Layout）

桌面端小组件页（发现 / 搜索 / 我的）默认采用**有最大宽度上限的非对称 4 列 Bento 拼合**（而非全宽拉伸），移动端折叠为 **2 列**。尺寸变化必须驱动**信息组织重组**，而非等比缩放字号：

| 跨度 | 语义角色 | 推荐信息组织 | 推荐外观 |
| :--- | :--- | :--- | :--- |
| `1×1` | `compact` | 单一关键数值 / 图标徽章 / 一键触发 | `expressiveShape` / `tinted` / `ambient` |
| `2×1` | `wide` | 关键数值 + 状态条 / 紧凑胶囊切换 | `tinted` / `borderless` / `card` |
| `1×2` | `tall` | 纵向标签口袋 / 紧凑列表 | `tinted` / `borderless` |
| `2×2` | `medium` | 核心内容预览 / 2×2 标签矩阵 / 迷你图表 | `card` / `tinted` |
| `3×2` | `wideHero` | 多列视觉画廊 / 趋势网格 | `card` / `borderless` |
| `4×1` / `4×2` | `expanded` | 横向画廊或完整信息面板（仅在确需宽幅展示时使用） | `card` / `borderless` |

## 跨框架持久化契约（`VenireWidgetPlacement` v2）

完全向后兼容现有 `sync.widget_boards.import/export`（Rust 后端与 Kotlin/Dart 两侧旧快照缺省自动回落默认值）：

```json
{
  "id": "me_statistics",
  "cols": 1,
  "rows": 1,
  "visible": true,
  "surfaceStyle": "expressiveShape",
  "chromeMode": "ambient",
  "shapeToken": "clover4Leaf",
  "groupId": null,
  "presentation": "widget"
}
```

- `surfaceStyle`: `"card" | "tinted" | "borderless" | "transparent" | "expressiveShape"`（默认 `"card"`）
- `chromeMode`: `"ambient" | "minimal" | "header"`（默认 `"header"`）
- `shapeToken`: 可选 MD3E 形状标识（如 `"clover4Leaf"`、`"cookie7Sided"`、`"sunny"`、`"arch"`）
- `groupId`: 可选共享底面分组 ID（相同 `groupId` 的相邻槽位由渲染层合并底面）
- `presentation`: 可选展示形态（`"widget"` 小组件化定制/自适应界面 | `"native"` 原样设置编辑界面，默认 `"widget"`，详见 [ADR-0029](./0029-composable-settings-widgets-and-activity.md)）
- 未知扩展字段：`VenireWidgetPlacement.fromJson` / `toJson` 与 Rust `sanitize_widget_boards_value` 均须无损保留未建模字段，保障跨版本兼容。

## Material 3 Expressive 双轨形态准则（Google 官方指南对齐）

遵循 Google 官方 Widget Style 与 M3 Expressive 设计语言，按信息复杂度分双轨落地，打破“全员大标题栏 + 统一矩形框”的单调感：

1. **轨道 A · 简单 / 速览组件（Simple / Glanceable）**：
   - 直接采用 **富有表现力的整体异形容器**（`expressiveShape`：`cookie9Sided`、`clover4Leaf`、`sunny`、`flower`、`arch`、`circle`）配合 `ambient` 无标题栏模式；
   - 使用 **100% 饱满实色强调容器**（`primaryContainer` / `secondaryContainer` / `tertiaryContainer`，禁止高透明发灰底色）；
   - 内部采用 **顶部高对比圆形徽章 + 极端超大字号（34–44pt `w900`，紧字距 `-1.4`）+ 极简微标** 的强焦点构图（如 Ptilo `数据中心`、`已关注画师`）。
2. **轨道 B · 复杂 / 多内容组件（Complex / Multi-Content）**：
   - 不强套大标题栏和厚重边框，优先使用 **无边框画布（`borderless`）** 或 **满饱和度柔和色调岛（`tinted` + 背景角异形水印元素）** 突出层级；
   - 眉标采用 **M3E 微型异形图标徽章 + 粗体标题 + 胶囊角标**，信息与交互控件直接融合在同一平面（如 `下载队列` 左侧超大百分比 + 粗进度条、`发现` 无边框热门标签与画廊、`动态` 无边框推荐画师）。

## 分阶段落地路径

1. **Phase 1（底座契约与外壳解耦 — 已完成）**：在 `venire_widget_board` 落地 `WidgetSurfaceStyle` / `WidgetChromeMode` / `shapeToken` / `groupId` 契约；在 `venire_widget_grid` 的 `VenireWidgetCardShell` 实现 Layer 1（无边框 / 透明 / 满饱和色调岛 / 异形裁剪 / 去标题栏）与 Layer 2（零重排浮动编辑叠加层 + 整卡拖拽）。
2. **Phase 2（样板组件 M3E 双轨化 — 已完成）**：Ptilo `我的`（数据统计、关注画师整体异形 + 超大字号；下载队列色调岛 + 超大百分比；收藏/卡片无边框）、`发现`（热门标签 Ambient 无边框、最热/特辑无边框、本月/最新色调岛）、`搜索`（色调/透明/无边框混排）、`动态`（推荐画师无边框 + 独立外观持久化）全面落地。
3. **Phase 3（Layer 3 Contextual Inspector — 已完成；Shared Surface — 待演进）**：在 `VenireWidgetBoard`、`PtiloSearchSuperBoard` 与 `PtiloRecommendedArtistsWidget` 接入浮层属性检查器（常态右键直达、编辑态点击本体直达、编辑态「🎨 外观」胶囊按钮直达）；后续按需演进 `groupId` 共享底面合并渲染。
