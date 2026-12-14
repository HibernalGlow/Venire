# Venire UI Library (`venire_design_system`)

Venire 跨模块统一 Flutter UI 组件库，供 Ptilo、Rossi、Fushi 及后续模块共享使用。

## 架构设计

组件库由三层正交能力整合而成：

1. **视觉与形状层 — Material 3 Expressive (`M3E*`)**
   - 直接透出 `M3EButton`、`M3EButtonGroup`、`M3ECard`、`M3ESlider`、`M3ESwitch`、`M3ERadio`、`M3EProgressIndicator` 等核心控件；
   - 统一 `VenireShapes`、`VenireMotion` 与 `VenirePalettePreset` 动态主题系统。
2. **动效与弹层物理层 — `prism_ui`（独立仓库 git 依赖）**
   - 通过 git 依赖直连 `https://github.com/chen08209/prism_ui.git` 并固定 commit `cae9a43`，零文件复制，跟随独立仓库更新；
   - `VenirePrismThemeBridge` 自动将当前 M3E `ColorScheme` 映射为 `prism_ui` 主题，并强制关闭 `LiquidGlassScope(enabled: false)`，在保持纯正 M3E 材质的同时复用 100% 弹簧物理与手势。
3. **跨端人机工学与业务原语层 — 参考 Rossi `CalmUI`**
   - 桌面/平板与移动端一致的高密度布局、显式语义反馈与统一弹层习惯。

## 快速引入

```dart
import 'package:venire_design_system/ui.dart';
// 或
import 'package:venire_design_system/venire_design_system.dart';
```

## 组件总览

| 分类 | 核心组件 | 说明 |
| --- | --- | --- |
| **主题与桥接** | `VenireExpressiveThemeBridge`, `VenirePrismThemeBridge`, `VenirePrismUiLocalizationsDelegate` | 同步 M3E 与 FlClash `prism_ui` 主题（禁用 Liquid Glass） |
| **动效与切换** | `VenireRetainedTabSwitcher`, `FadeBox`, `FadeThroughBox`, `FadeScaleEnterBox`, `PageTransitionSwitcher`, `AnimatedVisibility`, `AnimatedEntries`, `SliverCollapsibleSection`, `PressRegion`, `OpenContainer` | 保活多标签切换 + FlClash 零拷贝动效原语 |
| **菜单与弹层** | `VenireMoreMenuButton`, `showVenireAnchoredMenu`, `VenireAdaptiveSheet.show`, `showVenireDialog`, `VenireDialogShell` | 锚点弹簧更多菜单、手机弹性底栏/桌面侧滑抽屉、28dp M3E 弹窗 |
| **导航套件** | `VenireSidebar`, `VenireActionGroup`, `VenireNavigationCustomizationDialog`, `VenireNavigationEntrySpec`, `VenireAdaptiveSidebar`, `VenireFloatingNavigation` | Rossi + FlClash 融合三态侧栏、竖/横动作槽、双分段导航定制弹窗、悬浮药丸底栏 |
| **表面与结构** | `VenireSurfaceCard`, `VenireSectionHeader`, `VenireCollapsibleCard`, `VenireBadge`, `VenireSettingsSection` | 高密度 M3E 卡片、分组头、折叠卡与设置列表 |
| **状态与反馈** | `VenireToast`, `VenireStatusBanner`, `VenireEmptyState`, `VenireErrorState`, `VenireSkeletonBox` | 轻提示、语义横幅、空态、错误重试态与脉冲骨架屏 |
