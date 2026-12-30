# V29-R148-HEL-DTL-STABS 只读审计

- **目标文件**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx`（审计范围：L1–300，兼顾同文件 L301+ 配置器闭环）
- **约束遵守**：未改业务源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。

## 1. 硬编码色值与主题 Token 建议

- **结论**：未发现 `#hex`、`rgb()`、`rgba()` 硬编码色值；色值已全部走 `useVenireExpressiveTheme()`（`themeState().colors.*`）与 `nsh-m3` token。
- **已用 Token**：`surfaceContainerLow` / `surfaceContainerHigh` / `surfaceContainerLowest`、`secondaryContainer` / `onSecondaryContainer`、`primary`、`primaryContainer` / `onPrimaryContainer`、`onSurface`、`onSurfaceVariant`。
- **改进建议**：
  - 选中态标签 `borderColor: colors.primary`（1px）对比度偏硬，可评估改为语义化强调 token 或与 `Card` 选中态对齐。
  - 字号（`9.5` / `10` / `11` / `11.5` / `12.5` / `14`）与圆角（`7` / `12`）未走 typography/shape token，后续可收口至 M3E 排版与圆角阶梯。
  - 关闭按钮文本 `"×"` 建议替换为 `VenireGlyph` 以统一图标色与字重继承。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用**：`Badge`、`Button`、`Card`（`filled`/`outlined`、`large`/`extraLarge`）、`Divider`、`IconButton`、`Switch`。
- **缺口与建议**：
  - 单个标签项（`detail-sidebar-tab-${tab.id}`）当前手写 `<View role="button" onPress={...}>` + 手动 `backgroundColor`/`borderWidth`/`borderRadius: 12`/`cursor: "pointer"`，建议评估复用 `nsh-m3` 交互原语以获得统一按压态、状态层与焦点环。
  - 关闭按钮内仍用纯文本 `"×"`，与同文件新建/上移/下移按钮使用 `VenireGlyph` 不一致。
  - 按钮尺寸（关闭 `22`、上/下移 `28`、新建 `30`）在桌面端紧凑可用，若面向触控端建议确认最小命中区策略。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

全部用户可见文案与 `accessibilityLabel` 均为中文硬编码，建议迁入 `nsh-i18n`：

| 位置 | 当前硬编码 | 建议 Key |
| --- | --- | --- |
| 标签切换 a11y | ``切换标签：${tab.title}`` | `detail.sidebarTabs.switchTab` |
| 标签关闭 a11y | ``关闭标签：${tab.title}`` | `detail.sidebarTabs.closeTab` |
| 新建按钮 a11y | `新建标签页` | `detail.sidebarTabs.newTab` |
| 全部关闭 a11y | ``关闭全部 ${props.tabs.length} 个标签`` | `detail.sidebarTabs.closeAllA11y` |
| 全部关闭按钮 | ``全部关闭 (${props.tabs.length})`` | `detail.sidebarTabs.closeAll` |
| 默认模块标签 | `多标签页栏`等 7 项（`DEFAULT_DETAIL_SIDEBAR_MODULES`） | `detail.moduleOrder.modules.<id>` |
| 排序器标题/副标 | `侧边栏模块顺序与显隐` / `调整后自动输出序列化配置...` | `detail.moduleOrder.title` / `subtitle` |
| 恢复默认/a11y | `恢复默认` / `恢复默认侧边栏模块顺序` | `detail.moduleOrder.reset` / `resetA11y` |
| 上移/下移/显隐 a11y | ``上移模块/下移模块/显示或隐藏模块：${entry.label}`` | `detail.moduleOrder.{moveUp,moveDown,toggleVisible}A11y` |

另：无图标无标题时回退字母 `"T"` 可保留中性符号或抽为 `detail.sidebarTabs.defaultInitial`。

## 4. 最小单测缺口

纯函数已解耦，建议优先补齐以下用例（由宿主机 AGY 落盘并执行验证）：

1. `resolveDetailTabWidth`：`maxTabWidth` 上下限钳制（`<48`、`>240`）及 4 种 `tabStyle` 返回值。
2. `openOrActivateDetailTab`：新开追加激活、同 `id` 去重合并、超 `maxTabs` FIFO 淘汰、`maxTabs <= 0` 钳制为 `1`。
3. `closeDetailTab`：未知 `id` 不变、关非激活项保持当前激活、关激活项回退邻项、关空返回 `activeTabId: null`。
4. `reorderDetailTab` / `moveDetailSidebarModule`：越界与同索引无变化返回新数组、正常换位顺序正确。
5. `toggleDetailSidebarModuleVisibility` / `resolveOrderedVisibleModules`：显式覆盖/翻转、仅保留 `visible: true` 且保持顺序。
6. `isDefaultDetailSidebarOrder` / `serializeDetailSidebarOrderConfig` / `deserializeDetailSidebarOrderConfig`：空/坏 JSON 回退默认、重复 `id` 去重、缺失默认项补齐、非法字段类型回退、`version: 1` 往返一致性。
7. 组件冒烟：`showCloseAll` 仅在 `tabs.length > 1` 显示；`coverOnly`/`labelOnly` 显隐分支；排序器首项禁上移、末项禁下移、默认态禁重置。
