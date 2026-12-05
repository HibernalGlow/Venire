# Flutter UI 库复用交接（2026-12-05）

决策见 [ADR-0016](../adr/0016-library-first-flutter-ui.md)。本批改标准控件，不改后端请求、阅读器引擎或迁移账本状态。

| 区域 | 本批替换 | 验证入口 |
| :--- | :--- | :--- |
| Ptilo 工作区 | 推荐/发现工具栏、连接式分段、移动 Dock、桌面侧栏按钮、嵌入面板标签、作品/排行/Pixivision 卡片 | `ptilo_library_controls_test.dart`、`ptilo_ui_parity_test.dart`、`ptilo_embedded_panel_test.dart` |
| Ptilo 设置与「我的」 | 搜索框、分组结果、Bento 可点击卡片（`M3EShapeContainer.cookie7Sided` 徽章）、主题/外观/导航/脉搏中枢/浏览/下载与网络多开关组、计数入口和小组件内选择/开关 | `ptilo_me_and_settings_parity_test.dart`、`ptilo_network_settings_parity_test.dart` |
| 公共设计系统 | 上游组件/形状出口、`VenireSettingsToggleList`（基于 `M3EList.borderRadiusBuilder` 实现相邻行对向圆角联动）、`VenireExpressiveThemeBridge`（对齐 `M3EMotion.aospSpatial` 临界阻尼）；删除拷贝的 `MaterialShapeBorder`、自制按压动画与零调用形状解析器 | `expressive_settings_list_test.dart`、`expressive_theme_bridge_test.dart` |
| Rossi | `CalmSwitch` 改用已依赖的 `material_ui.Switch` | `test/ui/calm_switch_test.dart` |

## 未清完的标准控件

- Ptilo：`ptilo_artist_and_tag_badges.dart` 的可交互标签/身份行、`PtiloGlobalHubOverlay`、`PtiloMeWidgetCardShell` 及回顾展开后的卡片点击面。下一批分别对照 `Chip` / 卡片 / 按钮，不改图像及分组布局。桌面/移动实拍视觉对账尚未做。
- Rossi：`calm_controls.dart` 的三态勾选、单选、选择弹层，`calm_chips.dart` 与 `calm_navigation.dart` 尚有手写控件。先按现有 Calm/Wood 与 M3E 主题兼容性拆分，不能把三态筛选或键盘组行为换掉。
- Ptilo 分组列表：`VenireSettingsToggleList` 已在 `M3EList.borderRadiusBuilder` 上通过 `M3ECardRadiusMotion` 实现按压行与上下相邻行对向圆角（`12dp`）同步弹性形变与松开复位（未另引入 `expressive_ui_kit` 或 `AnimatedContainer`），后续只需关注实拍视觉对比与多选列表场景。

## 本轮续迁：统一动态色与手机悬浮底栏

- Ptilo 手机底栏改用设计系统的 `VenireFloatingNavigation`，删除模块自己的 `AnimatedSize` 行与动画。确认选中项展开文字、旧项收拢、相邻项让位和中途连续点击；不宣称原版弹簧和按压形变等价。
- 发现区标题动作改为 SDK `Card` / `ListTile`。区标题点击仍执行原有导航动作，卡片正文不扩大成标题点击范围。
- 宿主动态明暗色板适配 Ptilo、Rossi 嵌入及桌面窗口；选型见 ADR-0016，取色和回退见 ADR-0008。
- 验证入口：`ptilo_floating_navigation_test.dart`、`ptilo_library_controls_test.dart`、`venire_system_colors_test.dart`、`venire_reader_host_test.dart`。未刷新原版/Flutter 视觉基线，也未升账本状态。
