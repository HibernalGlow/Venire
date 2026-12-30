# V29-R146-HEL-AUD-DETAIL-CUST 只读审计报告

- **目标文件**：`nsh/workbench/DetailCustomizerPreviewShowcase.tsx`（独立验证沙盒）
- **审计范围**：只读 `view_file`（未改业务代码、未碰共享热点、未写 `done_queue.jsonl`）
- **约束核对**：未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`

## 1. 硬编码 hex/RGB 颜色与建议主题 token

- **硬编码 hex / rgb / rgba / hsl**：**0 处**。
- **现有用法**：全部走 `theme().colors.*`（`surface`、`onSurface`、`onSurfaceVariant`）及 `nsh-m3` 语义色名（`outlineVariant`、`onSurfaceVariant`、`error`、`onPrimary`、`onSecondaryContainer`）。
- **备注**：沙盒根部 `VenireExpressiveThemeProvider` 写死 `preset="emeraldMist"` 与默认 `appearance="dark"`，属独立预览入口默认值；若迁移至主应用需由宿主主题上下文注入。

## 2. 硬编码中英文文案与建议 `nsh-i18n` key

| 区域 | 硬编码示例（中文 / 英文） | 建议 key 前缀 |
| --- | --- | --- |
| 模块名 `MODULE_LABELS` | 关联标签页、身份与操作卡、标签分组卡、评论区块、画师更多作品、相关推荐、统计与信息 | `detail.customizer.module.{tabs,identity,tags,comments,artistMore,related,stats}` |
| 工具栏 `TOOLBAR_LABELS` | 置顶、气泡、布局、弹幕、关闭、自定义 | `detail.customizer.toolbar.{pin,bubble,layout,danmaku,close,customize}` |
| 桌面/移动布局名 | 居中/左停靠/右停靠/左浮窗/右浮窗/展开；单列流/紧凑面板/沉浸 | `detail.customizer.layout.{desktop,mobile}.<mode>` |
| 转盘动作 `DIAL_ACTION_SPECS` | 收藏、关注、下载、暂存、稍后看、翻译、阅读、评论、自定义、布局、外链、精选 | `detail.customizer.dial.action.<id>` |
| 转盘位置 `PLACEMENT_OPTIONS` | 自动、左下转盘、右下转盘、居中底栏 | `detail.customizer.dial.placement.<id>` |
| 侧栏检视面板 | 实时自定义、完整评论、侧抽屉形态、桌面检视 (340)、横屏分栏 (320)、点击主区收起侧栏、工具栏显隐、模块排序与显隐、（隐藏）、完整评论侧栏占位及说明 | `detail.customizer.drawer.*` |
| 舞台标题与操作 | 详情页自定义沙盒（Neon 预演）、桌面侧栏、移动转盘、深色/浅色、重置默认、收起侧栏/打开侧栏、桌面/移动布局模式、标签页模式、当前渲染模块顺序、持久化键、VenireControlDial 实时预览、编码 JSON 预览 | `detail.customizer.preview.*` |
| 状态回显 `lastAction` | 就绪：切换参数观察实时预览、桌面布局 → …、移动布局 → …、已恢复默认自定义契约配置、转盘触发动作 → … | `detail.customizer.status.*` |
| 无障碍 `accessibilityLabel` | `上移 …`、`下移 …`、`切换显示 …` | `detail.customizer.a11y.{moveUp,moveDown,toggleVisibility}` |
| 裸露英文/枚举值 | `Inspector {w}px`、`Dial R{r}`、`tabsMode` 原始枚举、`{variant} · {w}px` | 统一映射为 i18n label + 格式化参数 |

## 3. `nsh-m3 0.3.3` 复用与平行手搓风险

- **合规项**：已直接复用 `nsh-m3` 的 `Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`、`Switch` 及 `nsh-m3/icons/rounded`，并复用 `VenireNonModalSideDrawer`、`VenireControlDial`、`VenireControlDialPreview`。**无平行手搓 M3 基础原语风险。**
- **轻微偏差 / 可选优化**：
  1. 顶部 JSDoc 声称消费 `Badge`，实际未 import 也未使用（注释冗余）。
  2. “模块排序与显隐”列表行由裸 `View + Text + 3×IconButton` 拼接，若后续纳入正式设置面板建议评估复用 `nsh-m3` 的 `ListItem` 以统一状态层与行高。
  3. 多个 `.map()` 列表项（`Chip`、模块行）未显式传 `key`，建议确认 NSH reconciler 对动态排序场景的复用稳定性。
  4. `encodedPreview()` 直接用普通 `Text` 输出缩进 JSON，未指定等宽排版。

## 4. 最小单测覆盖建议

1. **配置归一与重置**：切换 `desktopMode` / `mobileMode` / `tabsMode` / `placement` / `sideDrawer.variant`（340/320）与 `dismissOnContentTap` 后，校验 `encodePtiloDetailCustomizerConfig` 输出及 `resetDefaults()` 完整回到 `PTILO_DETAIL_CUSTOMIZER_DEFAULTS`。
2. **排序与显隐边界**：`moveModule` 首项上移、末项下移为 no-op 且按钮 `disabled`；`toggleModuleHidden` 连续隐藏/恢复后 `visibleModules()` 顺序与计数正确；`toggleToolbarAction` 仅翻转目标项。
3. **双端条件渲染**：`desktop` 渲染 `VenireNonModalSideDrawer`（含 `customize`/`comments` 切换与开关侧栏）且不挂载 live `VenireControlDial`；`mobile` 挂载 `VenireControlDial` 且支持展开/收起；`light`/`dark` 切换无异常。
4. **关键标识与无障碍**：校验 `testID`（`detail-customizer-preview-root`、`detail-customizer-side-drawer`、`detail-customizer-dial-preview`、`detail-customizer-dial-live`）及模块行 `IconButton` 的 `accessibilityLabel` 完整。

## 5. 后续交接

- 测试/构建/提交由宿主机 AGY 兜底执行。
