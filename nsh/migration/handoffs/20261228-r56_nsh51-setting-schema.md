---
id: 20261228-r56_nsh51-setting-schema
from: group-r56-nsh51-setting-schema
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2026-12-28 03:35
---

# V28-R56-NSH51：五大域 `SettingDefinition` JSON Schema（100% `~/.freya/` 兼容）

> **状态声明**：本文件为 **规范草案（Draft）**，**未标为 `VERIFIED`**。依赖任务 `NSH-44`（Crux `venire_state_core` 同进程运行时接入 NSH）在 `backlog/tasks/nsh-51 - 通用设置-Schema-索引-撤销重做与小组件看板-Rust-化.md` 中仍为 `To Do`；本轮未修改任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`vendor/`、`flutter/`，也未执行 `git commit`。

---

## 0. 任务核对与真源依据

| 项目 | 真实路径 / 值 |
| :--- | :--- |
| 任务卡 | `backlog/tasks/nsh-51 - 通用设置-Schema-索引-撤销重做与小组件看板-Rust-化.md`（`status: To Do`、`priority: low`、`dependencies: [NSH-44]`） |
| 前序草案 | `nsh/migration/handoffs/20261228-r49_nsh51-settings-schema-draft.md` |
| `cards` / `appearance` / `cloudSync` 真源 | `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_schema_catalog.dart`（`part_a.dart`、`part_b.dart`、`part_e.dart`） |
| `sync` 真源 | `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs` + `nsh/migration/handoffs/20261228-r51_nsh58-sync-compat.md` |
| `quickReview` 真源 | `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_presentation.dart`、`ptilo_settings_quick_review_live_stage.dart`、`ptilo_settings_stack_review_live_stage.dart` |
| `localRanking` 真源 | `nsh/migration/handoffs/20261228-r51_nsh55-capture-settings.md`（对照 `collection_runs.rs`） |
| NSH 适配层 | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter.ts`、`ptilo_settings_schema_model.tsx` |

### 五大域覆盖统计

| 域（`domain`） | 规范字段数 | 存储落点（`~/.freya/`） | 备注 |
| :--- | ---: | :--- | :--- |
| `cards` | **85** | `ptilo_settings_kv`（`cards.*`） | `part_a` 70 项 + `part_b` 9 项 + `part_e` 6 项 |
| `appearance` | **19** | `ptilo_settings_kv`（`appearance.*`） | 另注：`danmaku.*` 在 Dart 目录中归入 `sectionName: 'appearance'` |
| `sync` | **26**（配置）+ **21**（`cloudSync.*` KV） | `__sync_config__` + `__sync_secrets__` + `cloudSync.*` | `webDavPassword` / `githubToken` 永不落入公开配置与快照 |
| `quickReview` | **9**（核心 KV / 偏好）+ **2**（遗留只读别名） | `quickReview.*`、`stackReview.*`、快速回顾偏好 JSON | 含 `stackReview.*` 阈值钳制参数 |
| `localRanking` | **13** | `rawJson.collectionConfig` | 1:1 对齐 `collection_runs.rs` 默认值、钳制与步长 |

---

## 1. `SettingDefinition` JSON Schema（Draft 2020-12，供 Rust `venire_settings_core` 单一真源使用）

设计目标：
- **零 UI 依赖**：不包含 Flutter `Widget`、`IconData`、`Color` 或 TSX 类型，仅存语义 `iconToken` 与 `labelKey`。
- **100% `~/.freya/` 兼容**：保留全部原始点分键（`keys`）、旧别名（`legacyAliases`）、服务器钳制（`min`/`max`/`step`/`divisions`）、敏感键隔离（`secretPolicy`）与未知字段无损透传（`additionalProperties: true` 映射到 Rust `#[serde(flatten)] pub extra: BTreeMap<String, Value>`）。

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://venire.local/schemas/setting-definition.v1.json",
  "title": "Venire SettingDefinition Catalog (v1)",
  "description": "Framework-agnostic single source of truth for Rust venire_settings_core, 100% compatible with ~/.freya/ KV and JSON documents.",
  "type": "object",
  "required": ["schemaVersion", "domains", "definitions"],
  "additionalProperties": true,
  "properties": {
    "schemaVersion": { "type": "integer", "const": 1 },
    "domains": {
      "type": "array",
      "items": {
        "type": "string",
        "enum": ["cards", "appearance", "sync", "quickReview", "localRanking"]
      }
    },
    "definitions": {
      "type": "array",
      "items": { "$ref": "#/$defs/SettingDefinition" }
    }
  },
  "$defs": {
    "SettingDefinition": {
      "type": "object",
      "required": ["id", "domain", "keys", "defaultValue", "constraints"],
      "additionalProperties": true,
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[a-zA-Z0-9_]+(\\.[a-zA-Z0-9_]+)+$"
        },
        "domain": {
          "type": "string",
          "enum": ["cards", "appearance", "sync", "quickReview", "localRanking"]
        },
        "sectionId": { "type": "string" },
        "storageTarget": {
          "type": "string",
          "enum": ["ptilo_settings_kv", "__sync_config__", "__sync_secrets__", "rawJson.collectionConfig", "quickReview.preferences"],
          "default": "ptilo_settings_kv"
        },
        "keys": {
          "type": "array",
          "minItems": 1,
          "items": { "type": "string" }
        },
        "legacyAliases": {
          "type": "array",
          "items": { "type": "string" },
          "default": []
        },
        "mirrorKvKey": { "type": "string" },
        "ktType": { "type": "string" },
        "defaultValue": {},
        "constraints": { "$ref": "#/$defs/SettingValueConstraints" },
        "labelKey": { "type": "string" },
        "labelFallback": { "type": "string" },
        "subtitleKey": { "type": "string" },
        "descriptionKey": { "type": "string" },
        "iconToken": { "type": "string" },
        "keywords": {
          "type": "array",
          "items": { "type": "string" },
          "default": []
        },
        "supportedSpans": {
          "type": "array",
          "items": { "$ref": "#/$defs/WidgetSpanDef" },
          "default": [
            { "cols": 1, "rows": 1 },
            { "cols": 2, "rows": 1 },
            { "cols": 2, "rows": 2 }
          ]
        },
        "defaultSpan": {
          "$ref": "#/$defs/WidgetSpanDef",
          "default": { "cols": 2, "rows": 1 }
        },
        "importance": { "type": "integer", "default": 1 },
        "bentoWeight": { "type": "number" },
        "trackActivity": { "type": "boolean", "default": true },
        "readOnly": { "type": "boolean", "default": false },
        "secretPolicy": {
          "type": "string",
          "enum": ["none", "vault_only_redact_flag", "internal_skip_sync"],
          "default": "none"
        }
      }
    },
    "SettingValueConstraints": {
      "oneOf": [
        {
          "type": "object",
          "required": ["kind"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "bool" }
          }
        },
        {
          "type": "object",
          "required": ["kind", "options"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "choice" },
            "enumType": { "type": "string" },
            "options": {
              "type": "array",
              "items": { "$ref": "#/$defs/ChoiceOptionDef" }
            }
          }
        },
        {
          "type": "object",
          "required": ["kind"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "number" },
            "numericType": { "type": "string", "enum": ["int", "long", "float", "double"] },
            "min": { "type": "number" },
            "max": { "type": "number" },
            "step": { "type": "number" },
            "divisions": { "type": "integer", "minimum": 1 },
            "unit": { "type": "string", "default": "" },
            "clampOnWrite": { "type": "boolean", "default": true }
          }
        },
        {
          "type": "object",
          "required": ["kind"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "text" },
            "maxLen": { "type": "integer", "minimum": 0 },
            "pattern": { "type": "string" }
          }
        },
        {
          "type": "object",
          "required": ["kind"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "collection" },
            "itemType": { "type": "string" }
          }
        },
        {
          "type": "object",
          "required": ["kind"],
          "additionalProperties": false,
          "properties": {
            "kind": { "const": "json_object" },
            "valueType": { "type": "string" }
          }
        }
      ]
    },
    "ChoiceOptionDef": {
      "type": "object",
      "required": ["value"],
      "additionalProperties": false,
      "properties": {
        "value": { "type": "string" },
        "labelKey": { "type": "string" },
        "labelFallback": { "type": "string", "default": "" },
        "iconToken": { "type": "string" }
      }
    },
    "WidgetSpanDef": {
      "type": "object",
      "required": ["cols", "rows"],
      "additionalProperties": false,
      "properties": {
        "cols": { "type": "integer", "minimum": 1, "maximum": 4 },
        "rows": { "type": "integer", "minimum": 1, "maximum": 6 }
      }
    }
  }
}
```

---

## 2. 五大域完整字段定义表（100% `~/.freya/` 兼容）

### 2.1 `appearance` 域（19 项，存储于 `ptilo_settings_kv`）

| `id` / KV `key` | `constraints.kind` | `ktType` | `defaultValue` | 备注 |
| :--- | :--- | :--- | :--- | :--- |
| `appearance.legacyShaftAppLanguage` | `text` | `String` | `""` | 旧 Shaft 语言回退键 |
| `appearance.appTheme` | `text` | `String` | `"auto"` | |
| `appearance.seedColorArgb` | `number` (`long`) | `Long` | `0` | |
| `appearance.blackTheme` | `bool` | `Boolean` | `false` | |
| `appearance.themePaletteStyle` | `choice` | `ThemePaletteStyle` | `"TONAL_SPOT"` | |
| `appearance.themeContrastLevel` | `number` (`float`) | `Float` | `0.0` | |
| `appearance.activeThemePresetId` | `text` | `String` | `"preset_lavender"` | |
| `appearance.themePresets` | `collection` | `List<ThemePreset>` | `[]` | JSON 序列化存储 |
| `appearance.appLanguage` | `text` | `String` | `"zh"` | 与 `nsh-i18n` 对齐 |
| `appearance.shapeRandomTrigger` | `choice` | `ShapeRandomTrigger` | `"ON_LAUNCH"` | |
| `appearance.shapeRandomIntervalSeconds` | `number` (`int`) | `Int` | `30` | |
| `appearance.shapeMorphEnabled` | `bool` | `Boolean` | `true` | |
| `appearance.shapeFixedHeroPreset` | `text` | `String` | `"COOKIE_12_SIDED"` | |
| `appearance.shapeApplyAvatars` | `bool` | `Boolean` | `true` | |
| `appearance.shapeApplyHero` | `bool` | `Boolean` | `true` | |
| `appearance.shapeApplyEmptyStates` | `bool` | `Boolean` | `true` | |
| `appearance.shapeApplyBadges` | `bool` | `Boolean` | `true` | |
| `appearance.shapeApplyMediaAccents` | `bool` | `Boolean` | `true` | |
| `appearance.reducedMotion` | `bool` | `Boolean` | `false` | |

> 补充说明：Dart 目录 `ptilo_settings_schema_part_b.dart` / `part_c.dart` 中另有 `danmaku.*` 键的 `sectionName` 标为 `"appearance"`，但 `groupKey` 为 `"danmaku"`，建议在 Rust Schema 中保持 `domain: "danmaku"`、`sectionId: "appearance"`，不混淆顶层域边界。

### 2.2 `cards` 域（85 项，存储于 `ptilo_settings_kv`）

#### (a) 详情、Spotlight 与侧栏（`part_a.dart` 前 35 项）

| `id` / KV `key` | `constraints.kind` | `ktType` | `defaultValue` |
| :--- | :--- | :--- | :--- |
| `cards.displayName` | `text` | `String` | `""` |
| `cards.defaultSpotlight` | `bool` | `Boolean` | `false` |
| `cards.defaultExpanded` | `bool` | `Boolean` | `false` |
| `cards.defaultByContext` | `collection` | `Map<String, Boolean>` | `{}` |
| `cards.overflowSidebar` | `bool` | `Boolean` | `false` |
| `cards.showToolbar` | `bool` | `Boolean` | `true` |
| `cards.toolbarDock` | `choice` | `DetailSpotlightToolbarDock` | `"ABOVE_RESTORE"` |
| `cards.hoverToRestore` | `bool` | `Boolean` | `false` |
| `cards.hoverRestoreDelayMs` | `number` (`int`) | `Int` | `450` |
| `cards.seamlessExit` | `bool` | `Boolean` | `true` |
| `cards.hasP0` | `bool` | `Boolean` | `false` |
| `cards.useArtworkV3` | `bool` | `Boolean` | `false` |
| `cards.detailPanelCollapsedByDefault` | `bool` | `Boolean` | `false` |
| `cards.reverseDialogNeverShowAgain` | `bool` | `Boolean` | `false` |
| `cards.detailPresentationStyle` | `choice` | `DetailPresentationStyle` | `"SIDE_PANEL"` |
| `cards.detailSidebarSide` | `choice` | `DetailSidebarSide` | `"RIGHT"` |
| `cards.detailSidebarPinned` | `bool` | `Boolean` | `true` |
| `cards.detailSidebarWidthDp` | `number` (`int`) | `Int` | `360` |
| `cards.detailSidebarPlaceholderEnabled` | `bool` | `Boolean` | `true` |
| `cards.hideSingleArtworkTab` | `bool` | `Boolean` | `true` |
| `cards.detailHideTopCloseButton` | `bool` | `Boolean` | `true` |
| `cards.detailMediaSpotlightDefault` | `bool` | `Boolean` | `false` |
| `cards.detailMediaSpotlightByContext` | `collection` | `Map<String, Boolean>` | `{}` |
| `cards.detailMediaSpotlightOverflowSidebar` | `bool` | `Boolean` | `false` |
| `cards.detailMediaSpotlightShowToolbar` | `bool` | `Boolean` | `true` |
| `cards.detailMediaSpotlightToolbarDock` | `choice` | `DetailSpotlightToolbarDock` | `"ABOVE_RESTORE"` |
| `cards.detailMediaSpotlightHoverToRestore` | `bool` | `Boolean` | `false` |
| `cards.detailMediaSpotlightHoverRestoreDelayMs` | `number` (`int`) | `Int` | `450` |
| `cards.detailMediaSpotlightSeamlessExit` | `bool` | `Boolean` | `true` |
| `cards.mobileSpotlightProfile` | `json_object` | `DetailSpotlightProfile` | `null` |
| `cards.desktopSpotlightProfile` | `json_object` | `DetailSpotlightProfile` | `null` |
| `cards.danmaku` | `json_object` | `DanmakuSettings` | `null` |
| `cards.thumbnailBar` | `json_object` | `DetailThumbnailBarSettings` | `null` |
| `cards.previewTileSizeMode` | `choice` | `DetailPreviewTileSizeMode` | `"AUTO"` |
| `cards.previewTileSizeDp` | `number` (`int`) | `Int` | `96` |

#### (b) 卡片外观、信息流布局与多图（`part_a.dart` 后 35 项）

| `id` / KV `key` | `constraints.kind` | `ktType` | `defaultValue` |
| :--- | :--- | :--- | :--- |
| `cards.cardAspectMode` | `choice` | `CardAspectMode` | `"MASONRY"` |
| `cards.cardInfoStyle` | `choice` | `CardInfoStyle` | `"BELOW"` |
| `cards.cardMinWidthDp` | `number` (`int`) | `Int` | `210` |
| `cards.cardCornerRadiusDp` | `number` (`int`) | `Int` | `18` |
| `cards.cardGridSpacingDp` | `number` (`int`) | `Int` | `12` |
| `cards.cardBorderWidthDp` | `number` (`int`) | `Int` | `0` |
| `cards.cardElevationDp` | `number` (`int`) | `Int` | `1` |
| `cards.cardOverlayOpacity` | `number` (`float`) | `Float` | `0.62` |
| `cards.cardTitleMaxLines` | `number` (`int`) | `Int` | `1` |
| `cards.cardShowTitle` | `bool` | `Boolean` | `true` |
| `cards.cardShowAuthor` | `bool` | `Boolean` | `true` |
| `cards.cardShowAuthorAvatar` | `bool` | `Boolean` | `true` |
| `cards.cardShowBookmarks` | `bool` | `Boolean` | `true` |
| `cards.cardShowBadges` | `bool` | `Boolean` | `true` |
| `cards.cardShowQuickDownload` | `bool` | `Boolean` | `false` |
| `cards.cardShowTags` | `bool` | `Boolean` | `false` |
| `cards.socialCardInformation` | `json_object` | `CardInformationPreferences` | `null` |
| `cards.discoverFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.followingFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.searchFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.rankingFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.recommendationsFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.libraryFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.watchLaterFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.historyFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.recommendationHistoryFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.r18FeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.artistFeedLayout` | `choice` | `FeedLayoutMode` | `"MASONRY"` |
| `cards.multiImageLayoutMode` | `choice` | `MultiImageLayoutMode` | `"GRID"` |
| `cards.masonryMultiImageCarousel` | `bool` | `Boolean` | `true` |
| `cards.masonrySwipeStepScroll` | `bool` | `Boolean` | `false` |
| `cards.socialSwipeStepScroll` | `bool` | `Boolean` | `false` |
| `cards.feedSwipeStepThresholdDp` | `number` (`int`) | `Int` | `72` |
| `cards.socialPostColumnMode` | `choice` | `SocialPostColumnMode` | `"SINGLE"` |
| `cards.mergeSingleImagePosts` | `bool` | `Boolean` | `false` |

#### (c) 缩略图条与角标扩展（`part_b.dart` 9 项 + `part_e.dart` 6 项）

| `id` / KV `key` | `constraints.kind` | `ktType` | `defaultValue` |
| :--- | :--- | :--- | :--- |
| `cards.socialFeedMinWidthDp` | `number` (`int`) | `Int` | `460` |
| `cards.socialMultiColumnThresholdDp` | `number` (`int`) | `Int` | `600` |
| `cards.indicatorPosition` | `choice` | `ThumbnailPageIndicatorPosition` | `"RIGHT"` |
| `cards.containerStyle` | `choice` | `ThumbnailStripContainerStyle` | `"CAPSULE"` |
| `cards.itemShape` | `choice` | `ThumbnailItemShape` | `"EXPRESSIVE_MORPH"` |
| `cards.thumbnailSizeDp` | `number` (`int`) | `Int` | `40` |
| `cards.maxVisibleThumbnails` | `number` (`int`) | `Int` | `0` |
| `cards.showPageIndicator` | `bool` | `Boolean` | `true` |
| `cards.enableSpringMorph` | `bool` | `Boolean` | `true` |
| `cards.cardMaxVisibleTags` | `number` (`int`) | `Int` | `3` |
| `cards.cardCompactBookmarkCount` | `bool` | `Boolean` | `false` |
| `cards.cardShowRankBadge` | `bool` | `Boolean` | `true` |
| `cards.cardShowPageBadge` | `bool` | `Boolean` | `true` |
| `cards.cardShowAiBadge` | `bool` | `Boolean` | `true` |
| `cards.cardShowR18Badge` | `bool` | `Boolean` | `true` |

### 2.3 `sync` 域（26 项规范配置 + `cloudSync.*` KV 镜像）

来源：`vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs` 与 `ptilo_settings_schema_part_b.dart`。

| `id`（`__sync_config__` 键） | `mirrorKvKey` | `constraints` | `defaultValue` | `secretPolicy` / 校验 |
| :--- | :--- | :--- | :--- | :--- |
| `sync.provider` | `cloudSync.syncProvider` | `choice` (`NONE`/`WEBDAV`/`GITHUB`) | `"NONE"` | |
| `sync.webDavUrl` | `cloudSync.syncWebDavUrl` | `text` | `""` | 变更时若已有密码且未重填则报错 |
| `sync.webDavRemotePath` | `cloudSync.syncWebDavRemotePath` | `text` | `"/Ptilo/ptilo-sync.json"` | |
| `sync.webDavUsername` | — | `text` | `""` | 变更时若已有密码且未重填则报错 |
| `sync.hasWebDavPassword` | — | `bool` | `false` | `readOnly: true`, `vault_only_redact_flag` |
| `sync.githubRepo` | `cloudSync.syncGithubRepo` | `text` | `""` | |
| `sync.githubBranch` | `cloudSync.syncGithubBranch` | `text` | `"main"` | |
| `sync.githubFilePath` | `cloudSync.syncGithubFilePath` | `text` | `"ptilo-sync.json"` | |
| `sync.hasGithubToken` | — | `bool` | `false` | `readOnly: true`, `vault_only_redact_flag` |
| `sync.conflictPolicy` | `cloudSync.syncConflictPolicy` | `choice` (`MERGE_THREE_WAY`/`PREFER_LOCAL`/`PREFER_REMOTE`) | `"MERGE_THREE_WAY"` | |
| `sync.autoEnabled` | `cloudSync.syncAutoEnabled` | `bool` | `false` | |
| `sync.intervalMinutes` | `cloudSync.syncIntervalMinutes` | `number` (`int`, `min: 15`, `max: 360`) | `60` | `clampOnWrite: true` |
| `sync.includeDownloadsInZip` | `cloudSync.syncIncludeDownloadsInZip` | `bool` | `false` | |
| `sync.includeAccount` | `cloudSync.syncIncludeAccount` | `bool` | `false` | |
| `sync.includeWidgetLayouts` | `cloudSync.syncIncludeWidgetLayouts` | `bool` | `true` | |
| `sync.syncIncludeSettings` | `cloudSync.syncIncludeSettings` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeSearchPresets` | `cloudSync.syncIncludeSearchPresets` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeHistory` | `cloudSync.syncIncludeHistory` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeWatchLater` | `cloudSync.syncIncludeWatchLater` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeMutes` | `cloudSync.syncIncludeMutes` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeCollections` | `cloudSync.syncIncludeCollections` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.syncIncludeTagDictionary` | `cloudSync.syncIncludeTagDictionary` | `bool` | `true` | `save()` 自动镜像 KV（`part_b.dart` 未列出，已补齐） |
| `sync.syncIncludeEmojiReactions` | `cloudSync.syncIncludeEmojiReactions` | `bool` | `true` | `save()` 自动镜像 KV |
| `sync.lastTimestamp` | `cloudSync.syncLastTimestamp` | `number` (`long`) | `0` | 状态元数据 |
| `sync.lastSummary` | `cloudSync.syncLastSummary` | `text` | `""` | 状态元数据 |
| `sync.widgetBoardCount` | — | `number` (`int`) | `0` | `readOnly: true`，动态计算 |

**凭据隔离项（仅存 `__sync_secrets__`，绝不进 `settings.export` 或同步快照）**：
- `webDavPassword`（`trackActivity: false`, `secretPolicy: "vault_only_redact_flag"`）
- `githubToken`（`trackActivity: false`, `secretPolicy: "vault_only_redact_flag"`）

### 2.4 `quickReview` 域（含 `stackReview.*` 阈值与遗留别名）

| `id` / `key` | `storageTarget` | `constraints` | `defaultValue` | `legacyAliases` / 说明 |
| :--- | :--- | :--- | :--- | :--- |
| `quickReview.presentation` | `ptilo_settings_kv` | `choice` (`masonry`/`grid`/`social`/`stack`) | `"masonry"` | 只读回退：`quickReview.layout`、`ptiloExtensions.quickReviewUseStackMode`（旧 `grid` 语义回落 `masonry`） |
| `quickReview.autoEnterReview` | `ptilo_settings_kv` | `bool` | `true` | |
| `quickReview.completeBatchAdvances` | `ptilo_settings_kv` | `bool` | `true` | 对齐 Dart 常量 `ptiloCompleteBatchAdvancesKey`（具体键名入 crate 前再单点核对） |
| `stackReview.switchThresholdFraction` | `ptilo_settings_kv` | `number` (`double`, `min: 0.10`, `max: 0.45`, `divisions: 7`) | `0.22` | `clampOnWrite: true` |
| `stackReview.expandThresholdFraction` | `ptilo_settings_kv` | `number` (`double`, `min: 0.25`, `max: 0.60`, `divisions: 7`) | `0.38` | `clampOnWrite: true` |
| `quickReview.preferences.source` | `quickReview.preferences` | `choice` (`following`/`bookmarks`/`history`/`both`) | `"following"` | `QuickReviewSource` |
| `quickReview.preferences.media` | `quickReview.preferences` | `choice` (`illustrations`/`novels`/`both`) | `"illustrations"` | `QuickReviewMedia` |
| `quickReview.preferences.filterRead` | `quickReview.preferences` | `bool` | `true` | |
| `quickReview.preferences.openDetailOnImageTap` | `quickReview.preferences` | `bool` | `true` | |

### 2.5 `localRanking` 域（13 项，存储于 `rawJson.collectionConfig`）

来源：`nsh/migration/handoffs/20261228-r51_nsh55-capture-settings.md`（对照 `collection_runs.rs`）。

| `id` / `collectionConfig` 键 | `constraints` | `defaultValue` | `step` |
| :--- | :--- | :--- | ---: |
| `localRanking.automatic` | `bool` | `false` | — |
| `localRanking.onOpen` | `bool` | `false` | — |
| `localRanking.onStartup` | `bool` | `true` | — |
| `localRanking.onNetworkRestored` | `bool` | `true` | — |
| `localRanking.captureSnapshots` | `bool` | `true` | — |
| `localRanking.unrestrictedTimeRange` | `bool` | `false` | — |
| `localRanking.incrementalMinutes` | `number` (`int`, `min: 15`, `max: 10080`) | `360` | `30` |
| `localRanking.refreshMinutes` | `number` (`int`, `min: 15`, `max: 43200`) | `1440` | `120` |
| `localRanking.maxPages` | `number` (`int`, `min: 1`, `max: 200`) | `40` | `5` |
| `localRanking.maxDetailsPerRun` | `number` (`int`, `min: 1`, `max: 220`) | `220` | `20` |
| `localRanking.newestMinutes` | `number` (`int`, `min: 1`, `max: 43200`) | `360` | `60` |
| `localRanking.recentMinutes` | `number` (`int`, `min: 1`, `max: 43200`) | `2880` | `120` |
| `localRanking.olderMinutes` | `number` (`int`, `min: 1`, `max: 43200`) | `43200` | `720` |

> **严格校验规则**：`normalizeLocalRankingConfig` 剥离未知键、拒绝非布尔 / `NaN` / `Infinity`、截断整数并严格按区间钳制。

---

## 3. `~/.freya/` 100% 兼容与前向安全规则

1. **单一数据目录**：统一锚定 `~/.freya/`（禁止新增平行 `~/.venire-nsh` / `~/.nsh-data`）。
2. **未知字段无损透传**：`SettingDefinition`、`WidgetPlacement` 及同步快照顶层/嵌套未知键均通过 `extra: BTreeMap<String, Value>` 原样往返；唯独 `localRanking.collectionConfig` 保持白名单严格剥离未知键（对齐 Rust `bogus` 断言）。
3. **敏感键过滤**：`__*`、`token`、`password`、`secret`、`cookie`、`authorization` 以及 `trackActivity: false` 键不进入 `ptilo_settings_activity` 统计、不进 `settings.export` / 云同步快照。
4. **遗留别名只读不回写**：`quickReview.layout`、`ptiloExtensions.quickReviewUseStackMode`、`navigation.dockStyle` 等仅作迁移期回退读取，新写入一律使用规范键。
5. **Rust / Flutter / NSH 职责边界**：
   - Rust `venire_settings_core`：持有 `SettingDefinition` JSON Schema、默认值、钳制、搜索索引与校验；
   - NSH TSX（`nsh/packages/venire-ui/src/components/settings/`）：复用 `nsh-m3 0.3.3` + `nsh-base` 模板与 `nsh-i18n`，通过 `id` 绑定；
   - Flutter `venire_settings_kit`：保留既有 `const VenireSettingEntry(...)` 构造函数，后续按需增加 `fromDefinition(...)` 工厂。

---

## 4. 实测、阻塞项与后续步骤

- **已读真源核对**：完整读取 `AGENTS.md`、`.agents/skills/flutter-to-nsh-migration/SKILL.md`、`backlog/tasks/nsh-51*.md`、`ptilo_settings_schema_catalog.dart`（`part_a`/`b`/`c`/`d`/`e`）、`sync_config.rs`、`ptilo_quick_review_presentation.dart`、`ptilo_settings_quick_review_live_stage.dart`、`ptilo_settings_stack_review_live_stage.dart`、`20261228-r49_nsh51-settings-schema-draft.md`、`20261228-r51_nsh58-sync-compat.md`、`20261228-r51_nsh55-capture-settings.md`。
- **只读边界遵守**：未修改 `vendor/`、`flutter/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。
- **环境阻塞说明（缺运行证据，不得标为 `VERIFIED`）**：
  - 本轮沙盒执行 `/Users/glow/.local/zeron-cli/zeron status` 返回 `Operation not permitted` / 超时（exit code `126` 或 `REMOTE_TOOL_TIMEOUT`），未能在沙盒内启动 Zeron 引擎跑 `cargo test` 或 `nsh check`。
  - `ptiloCompleteBatchAdvancesKey` 的底层字符串字面量待具备完整读取权限时在 `ptilo_quick_review_control_dial.dart` 二次核实。
  - **4-Panel Parity / Motion Filmstrip**：`N/A`（纯 JSON Schema 规范与交接文档任务，无 UI 像素改动）。

## 需要对方处理的事项

- [ ] 待 `NSH-44` 完成后，将第 1 节 JSON Schema 固化为 `core/venire_settings_core/schemas/setting-definition.v1.json`，并补充 serde 往返 + 钳制 + 敏感键脱敏单测。
- [ ] 二次核对 `ptiloCompleteBatchAdvancesKey` 与各 `choice` 枚举（`CardAspectMode`、`FeedLayoutMode`、`ThemePaletteStyle` 等）的完整成员列表，补入 `options` 数组。
- [ ] 在 `sync` RPC 接线时，同步修正 `ptilo_sync_settings_pane.tsx` 中的占位路径 `/venire/ptilo-sync` → `/Ptilo/ptilo-sync.json`。
