# V28-PREP-SETTINGS-NEON-R1 Handoff（只读深度预审计）

- **任务**: `【V28-PREP-SETTINGS-NEON-R1】`（为额度恢复后切 `Neon` 攻坚设置动态舞台提供精确改造清单）
- **模式**: 只读预审计（**未修改任何业务代码**）
- **专属写域**: 仅新增本 handoff 文件；未修改 `PtiloSettingsPage.tsx`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 1. Flutter 动态舞台真源 vs 当前 `PtiloSettingsPage.tsx`（955 行）

Flutter 原版真源位于 `vendor/ptilo/flutter/lib/features/settings/`，为 20 个分区配备了独立 live stage（如 `ptilo_settings_appearance_live_stage.dart`、`ptilo_settings_cards_live_stage.dart`、`ptilo_settings_theme_live_stage.dart`、`ptilo_settings_ai_translate_live_stage.dart`、`ptilo_settings_download_live_stage.dart`、`ptilo_settings_navigation_live_stage.dart`、`ptilo_settings_reader_live_stage.dart`、`ptilo_settings_quick_review_live_stage.dart`、`ptilo_settings_stack_review_live_stage.dart`、`ptilo_settings_pulse_hub_live_stage.dart`、`ptilo_settings_mute_live_stage.dart`、`ptilo_settings_browse_stage.dart`）。

### 当前 20 个分区实现度盘点

| 分区 ID | Flutter 真源对应 | 当前 NSH 状态 | 缺口 / 静态占位说明 |
|---|---|---|---|
| `appearance` | `ptilo_settings_appearance_live_stage.dart` | **已做双列舞台 + 引线** | 预览卡内「夏夜星轨与海风 / 悬浮居中」为静态文本；未联动真实 `accentColor()` / 主题色 |
| `cards` | `ptilo_settings_cards_live_stage.dart` | **已做双列舞台 + 引线** | 预览卡绑定圆角/边框/信息栏/角标，但背景写死 `#2C3A28`、收藏数写死 `#A7D37C` |
| `network` | `ptilo_network_settings_pane.dart` | **已做双列舞台 + 引线** | `App API` / `OAuth` 分段列表无点击展开/策略切换；底部绿色横幅写死 `#3D561F` |
| `download` | `ptilo_settings_download_live_stage.dart` | **已做双列舞台 + 引线** | `dl-classify-*` 与 `dl-save-*` 已在 R2 接入 store，路径预览随分类联动；缺目录选择器弹窗 |
| `fushiMedia` | `ptilo_fushi_media_player_pane.dart` | **已做调试台 + 视口占位** | 底部 320dp「Fushi 实时画面视口」为纯静态占位卡片，无真实帧/诊断日志绑定 |
| `navigation` | `ptilo_settings_navigation_live_stage.dart` | **已做双列舞台 + 引线** | 预览缩略图硬编码 `#3F5432`；顶栏定制仅透出 `onOpenTopBarCustomizer` 回调 |
| `permissions` | `ptilo_permission_center_pane.dart` | **已做双列舞台 + 列表** | 2 个只读状态徽章 + 5 条 `interactive={false}` 静态说明行 |
| `theme` | `ptilo_settings_theme_live_stage.dart` | **仅基础开关卡** | **无实时预览舞台**、**无预设色板选择器**（缺 `ptiloSage`/`fuyunjian`/`rossiCrimson`/`emeraldMist`/`sakuraClay`/`indigoNight`/`customSeedColor`）、仅 4 个 Pill + 2 个 Switch |
| `reader` | `ptilo_settings_reader_live_stage.dart` | **静态占位 fallback** | 仅渲染通用单开关 `sections.reader.enabled` |
| `quickReview` | `ptilo_settings_quick_review_live_stage.dart` | **静态占位 fallback** | 同上，仅通用单开关 |
| `stackReview` | `ptilo_settings_stack_review_live_stage.dart` | **静态占位 fallback** | 同上，仅通用单开关 |
| `pulseHub` | `ptilo_settings_pulse_hub_live_stage.dart` | **静态占位 fallback** | 同上，仅通用单开关 |
| `gestureCommands` | `ptilo_settings_bento_interaction_tiles.dart` | **静态占位 fallback** | 同上，无轨迹画布 |
| `browse` | `ptilo_settings_browse_stage.dart` | **静态占位 fallback** | 同上 |
| `aiTranslate` | `ptilo_settings_ai_translate_live_stage.dart` | **静态占位 fallback** | 同上，**缺 AI 翻译引擎/双语对照实时预览舞台** |
| `mute` | `ptilo_settings_mute_live_stage.dart` | **静态占位 fallback** | 同上 |
| `booruSources` | `ptilo_site_network_editor.dart` | **静态占位 fallback** | 同上 |
| `diagnostics` | `ptilo_diagnostics_center_pane.dart` | **静态占位 fallback** | 同上，无日志/FPS 监视卡片 |
| `backup` | `ptilo_sync_settings_pane.dart` | **静态占位 fallback** | 同上，无 WebDAV/GitHub 状态 |
| `about` | `ptilo_settings_panes_system_about.dart` | **静态占位 fallback** | 同上，无版本号/GPL-3.0 面板 |

- **三态切换（`callout` / `canvas` / `list`）**: 顶栏 `ButtonGroup` 已绑定 `settings.layoutViewMode`；`list` 态降级为单列，`callout` 与 `canvas` 仅差 `CalloutLeaderLines` 曲线显示与否，缺乏更明显的画布缩放/间距区分。
- **空回调检查**: `PtiloSettingsPage.tsx` 已在 `V28-FIX-SETTINGS-MACOS-R2` 实现 `() => {}` **0 匹配**。

## 2. 硬编码绿色精确统计（共 60 处暗/亮绿与深绿表面命中）

`python3` 正则精确统计（`PtiloSettingsPage.tsx`）：

| 色值 | 次数 | 典型位置 |
|---|---|---|
| `#A7D37C` | **31** | `PTILO_SETTINGS_SECTIONS` accent ×9、`buildM3ColorOverrides` L78、`CalloutLeaderLines` L105–112、Bento 微缩图 L172/180/192/203、卡片 accent ×10+ |
| `#B5D58E` | **10** | `BentoCardVisual` 微缩图 L138/146/156/167/181–183/190/193、网络横幅 L545 |
| `#6B8E42` | **1** | L934 `<ThemeProvider seed={scheme().isEnergy ? "#78B9BD" : "#6B8E42"} ...>` |
| `#364A21` | **1** | L79 `primaryContainer` 暗色覆写 |
| `#26391A` | **1** | L33 `cards.cardBg` |
| `#3D561F` | **1** | L544 网络「连接方式」横幅背景 |
| `#283526` | **1** | L341 外观预览卡背景 |
| `#2C3A28` | **1** | L413 卡片预览框背景 |
| `#3F5432` | **1** | L687 导航预览框背景 |
| `#11140E` / `#1E211A` / `#1F231A` / `#282B24` | 各 **1** | L72–75 `paneBg`/`railBg`/`cardBg`/`cardSurfaceRaised` |

## 3. 组件复用映射（直接对接已有能力）

| 现有/目标模块 | 真实路径 | 在 `PtiloSettingsPage.tsx` 的复用方式 |
|---|---|---|
| `VenireExpressiveThemeProvider` + `useVenireExpressiveTheme()` | `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` | 替换 L934 写死 `<ThemeProvider seed="#6B8E42">` 与 L77–89 手工 `buildM3ColorOverrides()` |
| `store.resolveThemeSeedConfig(accentColor())` | `nsh/workbench/src/freyaSharedStore.ts`（`V28-NSH37-STORE-R2` 已就绪） | 直接驱动 `preset` / `customSeedColor` / `amoledBlack` / `isEnergy` 动态切换 |
| `VenireSettingsToggleList` | `nsh/packages/venire-ui/src/components/expressive/VenireSettingsToggleList.tsx` | 统一承载分段开关组（替代分散的手工 `Card` + `Chip` 拼接行） |
| `nsh-m3@0.3.3` | `Button` / `ButtonGroup` / `Card` / `Chip` / `Slider` / `Switch` / `NavigationRail` / `SearchBar` / `List` / `Badge` / `Divider` / `TextField` | 已迁移完成，保留并清除外层手写 `borderColor: withAlpha(tint, ...)` 的硬编码色 |
| 现有生成舞台参考 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_*_live_stage.gen.tsx` | **直接参考/复用布局结构**补齐 `theme`、`aiTranslate`、`reader`、`quickReview`、`diagnostics` |

## 4. 喂给 `Neon` 开工的精确改造清单（按优先级）

1. **主题桥接去硬编码（P0）**：
   - 将 L934 `<ThemeProvider seed={...}>` 替换为 `<VenireExpressiveThemeProvider>`，入参直接绑定 `store.resolveThemeSeedConfig(accentColor())`。
   - 移除 L72–89 的 `#11140E`/`#1E211A`/`#1F231A`/`#282B24`/`#A7D37C`/`#364A21` 写死覆写，改读 `useVenireExpressiveTheme().colors`。
   - 批量将 `#A7D37C`（31）、`#B5D58E`（10）、`#3D561F`/`#283526`/`#2C3A28`/`#3F5432`（4）替换为语义色角色（`primary` / `primaryContainer` / `onPrimaryContainer` / `surfaceContainerHigh`），确保切换到 **EnergyUI（深/浅）、系统动态蓝/红、AMOLED 纯黑** 时整页实时换肤。
2. **补齐高价值动态舞台（P1，建议拆分独立模块保持 `PtiloSettingsPage.tsx <= 1000` 行）**：
   - `theme` 舞台：色板预设网格（6 预设 + `system` + `energy`）+ 自定义种子输入 + `AMOLED 纯黑` + 实时预览卡片。
   - `aiTranslate` 舞台：端侧/云端引擎切换 + 原文/译文双语对照预览卡片。
   - `diagnostics` 舞台：日志级别切换 + 帧率/缓存指标只读卡片。
   - `reader` / `quickReview` / `backup` / `about`：逐步以 `VenireSettingsToggleList` 替换单开关 fallback。
3. **验证门禁（P0）**：
   - 在 `nsh/migration/screenshots/group_page_settings/` 跑通 `nsh check --offline` 与 `nsh build --offline`。
   - 在无 120s 硬超时终端（如 Paseo）重跑 `nsh test --offline --target macos SettingsPage.test.tsx`，补充 `ptiloSage` / `systemBlue` / `energyDark` / `energyLight` / `amoledBlack` 截图与 4-Panel 对比。

## 5. 退出码记录

- 本轮仅做只读源码审计与精确色值统计：
  - `grep` 统计 + `python3` 正则计数 → **`exit_code: 0`**
  - `grep -rn VenireSettingsToggleList nsh/packages/venire-ui/src/` → **`exit_code: 0`**
  - 注：`client:grep_search` 全目录扫 `nsh/` 超时（25s），已改用定向 `grep -rn` 秒级完成。
