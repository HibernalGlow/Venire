---
id: 20261228-r49_nsh51-settings-schema-draft
from: group-nsh51-settings-schema
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2026-12-28 02:25
---

# NSH-51（ADR-0029）：通用设置 Schema、搜索索引、`venire_undo` 边界与小组件看板持久化模型草案

> **状态声明**：本文件为 **草案（Draft）**，**未标为 `VERIFIED`**。依赖任务 `NSH-44`（Crux `venire_state_core` 嵌入式同进程运行时接入 NSH）当前仍为 `To Do`；本轮未修改任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`vendor/`、`flutter/`，也未执行 `git commit`。

## 0. 盘点基线与核对事实

| 模块 / 依据 | 仓库真实路径 | 核对结论 |
| :--- | :--- | :--- |
| 任务卡 | `backlog/tasks/nsh-51 - 通用设置-Schema-索引-撤销重做与小组件看板-Rust-化.md` | `status: To Do`、`dependencies: [NSH-44]`、`priority: low` |
| 依赖任务卡 | `backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md` | `status: To Do`，约束同进程 Tokio + Rust Core（无独立 HTTP），视觉瞬态留前端 |
| 架构决策 | `docs/adr/0029-composable-settings-widgets-and-activity.md` | 已采纳（2026-12-11），定义 `VenireSettingEntry`、`VenireSettingAnchor`、三档宽度、`VenireWidgetPlacement.presentation`/`extra`、`ptilo_settings_activity` |
| 既有 Rust 活动统计 | `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/settings_activity.rs` | **已落地**：表 `ptilo_settings_activity (key, editCount, lastEditedAt)`，半衰期 `14d`，过滤 `__*` 与 `token`/`password`/`secret`/`cookie`，提供 `settings.activity.record` / `settings.activity.top`（`recent` / `frequent`），含 3 个单测 |
| 既有 Flutter 设置条目 | `flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` | `VenireSettingEntry` 混合了元数据（`id`/`keys`/`label`/`keywords`）与 UI（`IconData`/`WidgetBuilder`/`Color`/`VenireWidgetScope`） |
| 既有 Flutter 设置搜索 | `flutter/packages/venire_settings_kit/lib/src/venire_settings_search.dart` | `VenireSettingSearchEngine`（纯 Dart 内存多词分词 + 分级打分：精选词条 82–120、二级分组 76–108、一级分类 72–115、字段 48–88，上限 `maxFieldHits = 30`） |
| 既有 Flutter 撤销栈 | `flutter/packages/venire_undo/lib/venire_undo.dart` | `VenireUndo` 接口 + `VenireEditHistory<T>`（内存 `ChangeStack`，默认 `capacity = 50`）+ `VenireDelegatedUndo`（异步持久化回调，防重入 `_running`） |
| 既有 Flutter 小组件契约 | `flutter/packages/venire_widget_board/lib/src/widget_contract.dart` 与 `board_layout.dart` | `WidgetSpan`（1x1/2x1/2x2/4x1/4x2）、`WidgetSizeClass`、`WidgetSurfaceStyle`、`WidgetChromeMode`、`WidgetPresentation`（`widget`/`native`）、`VenireWidgetPlacement`（含 `extra` 无损透传）、`WorkspaceBoardLayout` |
| 既有 Crux 状态核心 | `core/venire_state_core/Cargo.toml` | `edition = "2024"`、`crux_core = "0.20"`、`serde`、`serde_json`、`thiserror`、`tokio`，**零 Flutter/FRB/UniFFI/UI 依赖** |
| 既有 NSH 适配层 | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter.ts` | 已对接 `settings.get` / `settings.set` / `settings.export` / `settings.effective`，支持 `setAndVerify` 回读校验 |
| 既有 NSH 组件草案 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_schema_model.tsx`、`ptilo_composable_setting_widgets.tsx` | 已使用 `nsh-m3`（`Switch`、`Button`、`Divider`），无手搓平行 M3 通用组件 |

---

## 1. `SettingDefinition`（Rust Schema）与 TSX `<SettingEntry>` UI 映射分离方案

### 1.1 设计原则

- **Rust 持有**（框架无关）：业务配置定义、存储键列表、默认值、值约束、搜索关键词/分类索引、小组件合法跨度白名单、活动统计、看板布局持久化。**严禁**出现任何 TSX、Flutter `Widget`、`IconData`、`Color` 或 `BuildContext` 引用。
- **前端持有**（NSH TSX / Flutter Dart 各自持有）：图标令牌（如 `AppGlyphs` / `SettingsGlyph`）、本地化文案（i18n key 解析）、编辑器组件（复用 `nsh-m3 0.3.3` 与 `nsh-base` 模板）、定制小组件 UI、实时预览锚点高亮与拖拽手势。
- **单向引用**：前端通过稳定字符串 `id`（如 `cards.title`、`cards.surface`）查表绑定到 Rust 的 `SettingDefinition`。

### 1.2 Rust Schema 接口草案（建议归属：`core/venire_state_core` 新子域或同 workspace 独立 crate `venire_settings_core`）

```rust
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

/// 设置值类型与校验约束（纯数据，无 UI 依赖）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SettingValueConstraints {
    Bool,
    Choice {
        options: Vec<ChoiceOptionDef>,
    },
    Number {
        min: f64,
        max: f64,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        step: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        divisions: Option<u32>,
        #[serde(default)]
        unit: String,
    },
    Text {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        max_len: Option<usize>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        pattern: Option<String>,
    },
    JsonObject,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChoiceOptionDef {
    pub value: String,
    /// 可选 i18n key，前端解析为显示文案；缺省回退至 label_fallback。
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_key: Option<String>,
    #[serde(default)]
    pub label_fallback: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_token: Option<String>,
}

/// 网格跨度（对齐 Flutter `WidgetSpan`）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct WidgetSpanDef {
    pub cols: u8,
    pub rows: u8,
}

impl WidgetSpanDef {
    pub const COMPACT_1X1: Self = Self { cols: 1, rows: 1 };
    pub const WIDE_2X1: Self = Self { cols: 2, rows: 1 };
    pub const MEDIUM_2X2: Self = Self { cols: 2, rows: 2 };
    pub const FULL_4X1: Self = Self { cols: 4, rows: 1 };
    pub const EXPANDED_4X2: Self = Self { cols: 4, rows: 2 };
}

/// 单项设置单一真源定义（ADR-0029 + NSH-51）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SettingDefinition {
    /// 稳定条目 ID（如 "cards.title"、"cards.surface"）。
    pub id: String,
    /// 对应的后端存储键列表（供定位、settings.activity.top 聚合）。
    pub keys: Vec<String>,
    /// 默认值（与 constraints 匹配）。
    pub default_value: Value,
    /// 值类型与服务端 clamping/校验约束。
    pub constraints: SettingValueConstraints,

    // --- 分类与搜索元数据（无 UI 组件） ---
    pub category_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub section_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_key: Option<String>,
    #[serde(default)]
    pub label_fallback: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_token: Option<String>,
    #[serde(default)]
    pub keywords: Vec<String>,

    // --- 看板与预览布局元数据 ---
    #[serde(default = "default_supported_spans")]
    pub supported_spans: Vec<WidgetSpanDef>,
    #[serde(default = "default_span")]
    pub default_span: WidgetSpanDef,
    #[serde(default = "default_importance")]
    pub importance: i32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bento_weight: Option<f32>,

    /// 活动统计策略（对齐 ptilo_settings_activity 敏感键过滤）。
    #[serde(default = "default_true")]
    pub track_activity: bool,
    /// 未知扩展字段无损透传。
    #[serde(default, flatten)]
    pub extra: BTreeMap<String, Value>,
}

fn default_supported_spans() -> Vec<WidgetSpanDef> {
    vec![
        WidgetSpanDef::COMPACT_1X1,
        WidgetSpanDef::WIDE_2X1,
        WidgetSpanDef::MEDIUM_2X2,
    ]
}
fn default_span() -> WidgetSpanDef { WidgetSpanDef::WIDE_2X1 }
fn default_importance() -> i32 { 1 }
fn default_true() -> bool { true }

pub const SETTING_WIDGET_ID_PREFIX: &str = "setting:";
pub const RECENT_SETTINGS_WIDGET_ID: &str = "settings:recent";
pub const FREQUENT_SETTINGS_WIDGET_ID: &str = "settings:frequent";
```

### 1.3 TSX `<SettingEntry>` UI 映射草案（归属：`nsh/packages/venire-ui/src/components/settings/`）

- 严格复用 **`nsh-m3 0.3.3`**（`Switch`、`Button`、`ButtonGroup`、`Card`、`Chip`、`Divider` 等）与 `nsh-base` 模板，**不手搓平行通用 M3 组件**。
- 仅负责视图绑定与交互派发，通过 `id` 与 Rust `SettingDefinition` 对齐：

```tsx
import type { JSX } from "nsh";

export interface SettingEntryProps {
  /** 对应 Rust SettingDefinition.id，例如 "cards.surface" */
  readonly id: string;
  /** 可选自定义编辑 UI；缺省按 Rust constraints 自动映射 nsh-m3 控件 */
  readonly editor?: (ctx: SettingRenderContext) => JSX.Element;
  /** 可选定制小组件 UI；缺省按 presentation="widget" 自动降级 */
  readonly widget?: (ctx: SettingWidgetRenderContext) => JSX.Element;
  /** 实时预览锚点 ID（默认等于 id，兼容旧短锚点名如 "title"） */
  readonly anchorId?: string;
}

export interface SettingRenderContext {
  readonly definition: SettingDefinitionDto; // 来自 Rust 投影
  readonly value: unknown;
  readonly onChange: (nextValue: unknown) => void;
  readonly onOpenInSettings?: () => void;
}
```

### 1.4 旧版 Flutter `VenireSettingEntry` 100% 兼容映射表

| 旧 Dart `VenireSettingEntry` 字段 | 新归属 | 兼容映射规则 |
| :--- | :--- | :--- |
| `id` | Rust `SettingDefinition.id` | 原样 1:1 映射，小组件 ID 仍为 `setting:<id>` |
| `keys` | Rust `SettingDefinition.keys` | 原样 1:1 映射，直接喂给 `ptilo_settings_activity` |
| `label` / `subtitle` / `description` / `sectionLabel` | Rust `*_key` + `label_fallback` / 前端 i18n | 旧版 Dart 可继续直接传字符串；新注册表优先解析 `label_key` |
| `keywords` | Rust `SettingDefinition.keywords` | 原样 1:1 映射至 Rust 搜索索引 |
| `icon` (`IconData`) | 前端 `icon_token` 映射表 | Rust 存语义字符串（如 `"cards.title"` / `"tune"`），Flutter 映射 `AppGlyphs`/`IconData`，NSH 映射 `SettingsGlyph` |
| `supportedSpans` / `defaultSpan` | Rust `supported_spans` / `default_span` | 与 `WidgetSpan`（1x1/2x1/2x2/4x1/4x2）完全一致 |
| `importance` / `bentoWeight` | Rust `importance` / `bento_weight` | 数值语义一致 |
| `choiceSpec` / `sliderSpec` | Rust `SettingValueConstraints::{Choice, Number}` | Dart `VenireSettingEntry` 保留便捷构造，底层可由 Schema 派生 `VenireSettingChoiceSpec`/`VenireSettingSliderSpec` |
| `visible` / `onVisibleChanged` | 前端绑定层（读/写布尔 key） | 不进 Rust Schema 结构体，由 `SettingRenderContext` 注入 |
| `editorBuilder` / `widgetBuilder` | 前端 `<SettingEntry editor widget>` / Dart `VenireSettingEntry` | 保持纯 UI 回调，零跨 FFI |
| `previewPlacement` / `previewInteraction` / `onCycle` / `accentColor` / `onOpenInSettings` | 前端 UI 映射表 | 保持在 Dart/TSX 侧 |

**渐进迁移路径（兼容老版 Flutter）**：在 `venire_settings_kit` 新增工厂 `VenireSettingEntry.fromDefinition(SettingDefinitionDto def, { required editorBuilder, widgetBuilder, onChanged, ... })`，既有 `const VenireSettingEntry(...)` 构造函数完全保留、零破坏性改动。

---

## 2. 设置搜索索引与活动统计（统一收敛至 Rust）

### 2.1 搜索索引契约（对齐 `VenireSettingSearchEngine` 打分语义）

将 `flutter/packages/venire_settings_kit/lib/src/venire_settings_search.dart` 的纯计算部分下沉至 Rust，供桌面、移动、CLI 与添加小组件弹窗共享同一套结果排序：

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SettingSearchHitKind {
    CuratedEntry, // score: 120(exact) / 110(prefix) / 100(contains) / 82(token)
    Section,      // score: 108(exact) / 92(contains) / 76(token)
    Category,     // score: 115(exact) / 96(contains) / 72(token)
    Field,        // score: 88(exact) / 64(contains) / 48(token), capped by max_field_hits (default 30)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SettingSearchRequest {
    pub query: String,
    #[serde(default = "default_max_field_hits")]
    pub max_field_hits: usize,
    #[serde(default)]
    pub locale: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SettingSearchHitDto {
    pub kind: SettingSearchHitKind,
    pub category_id: String,
    pub section_id: Option<String>,
    pub entry_id: Option<String>,
    pub title: String,
    pub description: String,
    pub matched_keyword: Option<String>,
    pub icon_token: Option<String>,
    pub score: i32,
}
```

- **分词与去重规则**（与现有 Dart 实现一致）：`trim().to_lowercase().split_whitespace()`，全部 token 必须命中 haystack；二级分组按 `(category_id, section_id)` 去重，字段按 `(category_id, entry_id)` 去重。
- **性能与 CLI 复用**：Rust 侧内存倒排/预归一化 haystack，支持 CLI（如 `venire settings search <query>`）与 NSH/Flutter 添加小组件弹窗直接调用同一函数，无需在前端复制词条列表。

### 2.2 设置活动统计（复用既有 `ptilo_settings_activity`）

不另建新表，直接复用 `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/settings_activity.rs`：

- 仅本机 SQLite 存储，不参与云同步或 `settings.import`；
- 仅在 `settings.set` 值真实变化时原子累计，忽略 `__*` 与 `token`/`password`/`secret`/`cookie`（以及 `SettingDefinition.track_activity == false` 的条目）；
- `settings.activity.top` 接收 `{ mode: "recent" | "frequent", limit, entries: [{ id, keys }] }`，未来由 Rust `SettingRegistry` 直接提供 `entries` 列表，前端仅需传 `mode` 与 `limit`。

---

## 3. `venire_undo` 边界评估与下沉方案

| 场景 | 当前实现 | 是否下沉 Rust | 原因与收益 |
| :--- | :--- | :--- | :--- |
| **瞬态 UI 编辑**（未提交输入框草稿、临时拖拽预览、面板缩放中间态） | 前端 `VenireEditHistory<T>` / 输入框原生 Undo | **否（留前端）** | 高频、纯视图瞬态，跨 FFI 会引入无意义序列化抖动（遵循 `NSH-44` 约束） |
| **可持久化单次设置修改 / 批量设置回滚** | 无统一历史 | **是（下沉 Rust）** | 可与 `settings.set` 事务原子联动、按 `entry_id`/`keys` 合并防抖，桌面/移动/CLI 行为一致 |
| **跨模块持久化动作**（Quick Review 审阅撤回、收藏/Keep/Mute 切换、看板小组件增删移动） | `VenireDelegatedUndo`（owner 自行管理） | **是（下沉 Rust 命令历史 / 事件补偿）** | 避免前端镜像持久化栈；失败回滚与跨页面 Undo/Redo 统一由 Rust `UndoStack` 持有 |

**推荐边界**：保留 Flutter `VenireUndo` / `VenireDelegatedUndo` 接口作为薄壳，Rust 侧提供轻量 `UndoHistoryState`（按 `workspace_id` 隔离，默认 `capacity = 50`）：

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoEntryDto {
    pub id: u64,
    pub workspace_id: String,
    pub label_key: String,
    pub timestamp_ms: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoCapabilityView {
    pub workspace_id: String,
    pub can_undo: bool,
    pub can_redo: bool,
    pub undo_top: Option<UndoEntryDto>,
    pub redo_top: Option<UndoEntryDto>,
}
```

- **原则**：Rust 只存**逆操作元数据 / 前后值快照**（不存 UI Widget 引用），前端仅订阅 `UndoCapabilityView` 决定 Undo/Redo 按钮可用态；实际执行由 Rust 发出对应的业务 `Event`（如 `settings.set` 或 `LibraryGuard` 补偿），不会反向污染 `ptilo_settings_activity`（或显式标记 `kind: "undo"`）。

---

## 4. 小组件看板持久化模型草案（兼容 ADR-0027 / ADR-0029）

### 4.1 分层职责

- **Rust 管理**：多看板 Map（`boards: BTreeMap<String, WidgetBoardState>`，如 `me`、`discover`、`feed`、`stats`、`search`、`pageTop.<pageId>`）、合法跨度校验、增删移动排序、`placement` 序列化与未知 `extra` 字段无损透传。
- **前端负责**：视觉渲染（`WidgetSurfaceStyle`、`WidgetChromeMode`、`shapeToken`）、拖拽手势动画、编辑态 `ExcludeSemantics/ExcludeFocus/IgnorePointer` 隔离、移动端/桌面端列数响应（2 列 / 4 列）。

### 4.2 Rust 持久化数据结构草案（100% 兼容现有 JSON）

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WidgetSurfaceStyle {
    #[default]
    Card,
    Tinted,
    Borderless,
    Transparent,
    ExpressiveShape,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WidgetChromeMode {
    Ambient,
    Minimal,
    #[default]
    Header,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WidgetPresentation {
    #[default]
    Widget,
    Native,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetPlacement {
    pub id: String, // 兼容既有 9 枚 ID + "setting:<entryId>" + "settings:recent" + "settings:frequent"
    pub cols: u8,   // clamp(1, 4)
    pub rows: u8,   // clamp(1, 6)
    #[serde(default = "default_true")]
    pub visible: bool,
    #[serde(default)]
    pub surface_style: WidgetSurfaceStyle,
    #[serde(default)]
    pub chrome_mode: WidgetChromeMode,
    #[serde(default)]
    pub presentation: WidgetPresentation,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shape_token: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub custom_height_dp: Option<f32>, // clamp(96.0, 720.0)
    /// 未知扩展字段无损往返透传（对齐 Dart VenireWidgetPlacement.extra）。
    #[serde(default, flatten)]
    pub extra: BTreeMap<String, Value>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct WidgetBoardsDocument {
    /// 看板 ID -> 有序放置列表；保留未知 boardId 不丢失。
    #[serde(default)]
    pub boards: BTreeMap<String, Vec<WidgetPlacement>>,
    /// 面板/卡片增量覆盖记账（兼容 board_layout.dart 的 WorkspaceBoardLayout）。
    #[serde(default, flatten)]
    pub extra: BTreeMap<String, Value>,
}
```

### 4.3 与既有 JSON 兼容保证

- 键名采用 `camelCase`（`surfaceStyle`、`chromeMode`、`presentation`、`shapeToken`、`groupId`、`customHeightDp`），与 `widget_contract.dart` 的 `toJson`/`fromJson` 完全一致。
- `presentation` 默认为 `widget`，读取缺失字段时自动回退为 `widget`，确保旧快照零迁移即可读取。
- `Ptilo`「我的」看板既有 9 枚小组件 ID 保持不变；未知 `boardId` 与未知字段均经 `extra` 无损往返。

---

## 5. 跨模块任务调度与内容身份边界（任务卡 NSH-51 补充项）

- **内容身份**：建议后续独立小卡定义统一 `ContentRef { provider: String, kind: String, external_id: String, canonical_url: Option<String> }`，与设置 Schema 解耦，避免污染 `SettingDefinition`。
- **任务调度**：长时后台任务（下载队列、导入导出、索引重建）的注册/取消/恢复沿用 `NSH-44` 的 `DownloadQueueState` / Rust Tokio 任务表，前端仅订阅轻量状态投影。

---

## 6. 分阶段落地建议（供 coordinator 排期）

1. **阶段 A（依赖 `NSH-44` 接入后）**：在 `core/` 新增零 UI 依赖的 `venire_settings_core` crate（或先在 `venire_state_core` 内新增轻量模块），落地 `SettingDefinition`、`SettingSearchEngine`、`WidgetPlacement`/`WidgetBoardsDocument` 与 serde 往返测试（覆盖 `extra` 透传、默认值兼容与 `clamping`）。
2. **阶段 B（NSH TSX 薄映射）**：在 `nsh/packages/venire-ui/src/components/settings/` 沉淀 `<SettingEntry>`（复用 `nsh-m3 0.3.3` 与 `nsh-base`），对接 `PtiloSettingsStoreAdapter` 与 `settings.activity.top`。
3. **阶段 C（Flutter 兼容桥接）**：在 `venire_settings_kit` 添加 `VenireSettingEntry.fromDefinition(...)` 工厂，保留既有构造函数与全部 golden。
4. **阶段 D（`venire_undo` 试点）**：先对 `settings` 批次修改与 `widget_board` 增删移试点 Rust `UndoHistoryState`，确认无活动统计污染与失败回滚可靠后再扩展至其他模块。

---

## 7. 实测与验证记录（本轮）

- **环境检查命令**：`/Users/glow/.local/zeron-cli/zeron status`
  - **退出码**：`0`
  - **关键输出**：`Mode: local only`、`Auth: signed out (optional in local-only mode)`、`Engine: not running`、`IPC: not listening on 127.0.0.1:27654`
  - **警告**：`rpc: cannot read the IPC token path=/Users/glow/.zeron/ipc-token error=Operation not permitted (os error 1)`（CLI 进程当前受 macOS 权限限制未能读取 ipc-token；未翻阅或输出任何私密数据）。
- **视觉截图 / 四联图（`compare_parity.py`）**：`N/A`（本任务 `NSH-51` 为 Rust Schema 与架构分离草案，未改动 UI 像素代码，无新增渲染产物）。
- **MAE / Match(<=12)**：`N/A`（草案阶段，缺可比对的新 UI 实测证据，**严禁标为 `VERIFIED`**）。
- **边界遵守确认**：
  - 未修改 `vendor/`、`flutter/`
  - 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`
  - 未执行 `git commit`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待 `NSH-44` 完成后，由 `coordinator` 决定 `SettingDefinition` 放入 `core/venire_state_core` 新子域还是独立 `core/venire_settings_core` crate。
- [ ] 待确认后，再分配后续实现卡（Rust 原型单测 + TSX `<SettingEntry>` + Flutter `VenireSettingEntry.fromDefinition` 兼容工厂）。
