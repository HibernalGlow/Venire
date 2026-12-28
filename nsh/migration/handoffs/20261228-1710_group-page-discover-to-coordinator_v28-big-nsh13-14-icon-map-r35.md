# [V28-BIG-NSH13-14-ICON-MAP-R35] 全仓 `nsh-m3/icons/rounded` 导入校验与语义映射建议表

- **状态**: `VERIFIED_STATIC`（已完成 `nsh/workbench/pages/` 5 文件 + `nsh/packages/venire-ui/src/components/` 16 文件全量扫描与 `nsh check --offline` 实测校验；仅新增 R35 handoff，未改业务源码或热点文件，未执行 `git commit`）
- **校验方式**: 在 `nsh/migration/screenshots/group_page_discover/` 生成临时 `_r35_check_tmp.tsx` 重导出上述全部 21 个模块，运行 `nsh check --offline`（执行后已删除 `TMP_CLEANED: OK`）。
  - *注*: 受当前沙盒目录边界限制，`/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 不可直接读取，故以 `nsh check --offline` TypeScript 编译器针对真实 `.d.ts` 的 `TS2305` 输出作为唯一权威校验源。

## 1. 全量扫描汇总

- `nsh/workbench/pages/`（5 文件）：**0 处 `TS2305`**（R34 修复后全部清零）
  - `PtiloDiscoverPage.tsx`（18 导入）：0 error
  - `PtiloFollowingPage.tsx`（使用 `VenireGlyph`）：0 error
  - `PtiloLibraryPage.tsx`（26 导入/别名）：0 error
  - `PtiloMePage.tsx`（12 导入/别名）：0 error
  - `PtiloRecommendPage.tsx`（11 导入/别名）：0 error
- `nsh/packages/venire-ui/src/components/`（16 文件）：
  - **4 文件 0 error**: `VenireSidebarWorkspaceHeader.tsx` (`STAR`)、`PtiloSearchTypeSwitcher.tsx` (`CHECK`)、`VenireExpressiveAvatar.tsx` (`CHECK`)、`VenireNonModalSideDrawer.tsx` (`CLOSE`)
  - **12 文件共 44 处 `TS2305`**（去重后 **26 个**缺失导出名）

## 2. 已验证可用的 `nsh-m3@0.3.3` `rounded` 导出池（20 个）

`APPS`, `ARROW_BACK`, `AUTO_AWESOME`, `BOOKMARK`, `CHECK`, `CHEVRON_RIGHT`, `CLOSE`, `EXPLORE`, `FAVORITE`, `LAYERS`, `LEADERBOARD`, `MORE_VERT`, `PERSON`, `PLAY_ARROW`, `REFRESH`, `SCHEDULE`, `SEARCH`, `SETTINGS`, `STAR`, `TUNE`

## 3. 12 个待修复组件文件清单（44 处 `TS2305`）

| 组件文件 | 缺失导出数 | 缺失导出名 |
| --- | ---: | --- |
| `chrome/ConnectedButtonGroup.tsx` | 5 | `CROP_SQUARE`, `DASHBOARD`, `HOME`, `MORE_HORIZ`, `VIEW_AGENDA` |
| `chrome/ConnectedSettingsToolbar.tsx` | 2 | `CROP_SQUARE`, `VIEW_AGENDA` |
| `chrome/PtiloTopBar.tsx` | 2 | `EDIT`, `LIST` |
| `detail/PtiloDetailInspectorPanel.tsx` | 4 | `ARROW_DOWNWARD`, `ARROW_UPWARD`, `RESTART_ALT`, `VISIBILITY_OFF` |
| `detail/PtiloImageDetailPage.tsx` | 6 | `CHEVRON_LEFT`, `DASHBOARD`, `FOLDER`, `LIST`, `TAG`, `VIEW_AGENDA` |
| `detail/VenireDetailIdentityActionCard.tsx` | 1 | `TAG` |
| `expressive/VenireControlDial.tsx` | 1 | `ADD_CIRCLE` |
| `expressive/VenireTriCheckbox.tsx` | 1 | `REMOVE` |
| `widget_board/VenireWidgetBoard.tsx` | 7 | `ARROW_DOWNWARD`, `ARROW_UPWARD`, `EDIT`, `PALETTE`, `RESTART_ALT`, `SHUFFLE`, `UNDO` |
| `widget_board/VenireWidgetCardShell.tsx` | 1 | `DRAG_HANDLE` |
| `widget_board/VenireWidgetInspector.tsx` | 13 | `ADD_TO_PHOTOS`, `BORDER_CLEAR`, `CROP_SQUARE`, `DASHBOARD`, `DELETE`, `INTERESTS`, `LAYERS_CLEAR`, `LIST`, `OPACITY`, `PALETTE`, `SHUFFLE`, `VIEW_AGENDA`, `VISIBILITY_OFF` |
| `widget_board/VenireWidgetStack.tsx` | 1 | `CHEVRON_LEFT` |

## 4. 近似图标语义映射建议表（R34 + 全仓 26 项）

| 原图标名 | 出现范围 | 当前/建议 `rounded` 兜底 | 长期建议（`VenireGlyph` / 上游 `nsh-m3`） |
| --- | --- | --- | --- |
| `WARNING` | R34 `PtiloRecommendPage` | `AUTO_AWESOME`（临时） | 接入 `VenireGlyph` 警告三角或待 `nsh-m3` 补齐 `WARNING` / `ERROR` |
| `ADD` / `ADD_CIRCLE` / `ADD_TO_PHOTOS` | R34 `PtiloLibraryPage` / `ControlDial` / `WidgetInspector` | `AUTO_AWESOME`（临时） | 优先补齐自定义 `+` SVG 至 `VenireGlyph`（语义差异大） |
| `BOX` | R34 `PtiloLibraryPage` | `BOOKMARK`（临时） | 接入 `VenireGlyph` Keep 归档盒图标 |
| `REMOVE` | `VenireTriCheckbox` | `CLOSE`（临时） | 接入 `VenireGlyph` 减号/横杠（三态复选框半选态） |
| `DELETE` | `VenireWidgetInspector` | `CLOSE` | 长期补齐垃圾桶图标 |
| `CHEVRON_LEFT` | `detail` / `widget_board` | `ARROW_BACK` | 语义一致，可长期保留 |
| `MORE_HORIZ` | `ConnectedButtonGroup` | `MORE_VERT` | 语义高度一致 |
| `EDIT` | `PtiloTopBar` / `WidgetBoard` | `TUNE` | 长期补齐铅笔图标 |
| `LIST` / `VIEW_AGENDA` / `DASHBOARD` | `chrome` / `detail` / `widget_board` | `LAYERS` / `APPS` | 列表用 `LAYERS` 或 `VenireGlyph`，看板用 `APPS` |
| `FOLDER` / `TAG` | `PtiloImageDetailPage` / `IdentityCard` | `LAYERS` / `BOOKMARK` | 语义近似，可过渡 |
| `RESTART_ALT` / `SHUFFLE` / `UNDO` | `detail` / `widget_board` | `REFRESH` | `UNDO` 建议补齐回退箭头 |
| `ARROW_UPWARD` / `ARROW_DOWNWARD` | `detail` / `widget_board` | `CHEVRON_RIGHT` / `ARROW_BACK`（临时） | **高优先级**：排序方向易混淆，建议改用 `VenireGlyph` 上下箭头 |
| `VISIBILITY_OFF` / `OPACITY` / `PALETTE` | `detail` / `widget_board` | `TUNE` / `EXPLORE` | 建议集中映射到 `VenireGlyph` 既有矢量 |
| `HOME` / `CROP_SQUARE` / `BORDER_CLEAR` / `LAYERS_CLEAR` / `DRAG_HANDLE` / `INTERESTS` | `chrome` / `widget_board` | `EXPLORE` / `APPS` / `LAYERS` / `MORE_VERT` | 待总控统一收口 `VenireGlyph` 桥接层 |

## 5. 验证结果与退出码

- Python 扫描与 `nsh check --offline`（临时 `_r35_check_tmp.tsx` 已删除 `TMP_CLEANED: OK`）：
  - 脚本退出码：`0`
  - 全局 `nsh check --offline` 退出码：`1`（精确统计出 `ICON_EXPORT_ERROR_COUNT=44`，其中 `nsh/workbench/pages/` 为 **0**）

## 6. 下一步建议

1. 优先将 **高语义敏感图标**（`WARNING`、`ADD`/`ADD_CIRCLE`、`REMOVE`、`ARROW_UPWARD`/`ARROW_DOWNWARD`、`UNDO`、`BOX`）统一桥接至 `VenireGlyph`（沿用 `PtiloFollowingPage.tsx` 既有零报错方案）。
2. 低敏感/等价图标（`CHEVRON_LEFT`→`ARROW_BACK`、`MORE_HORIZ`→`MORE_VERT`、`SHUFFLE`/`RESTART_ALT`→`REFRESH`）可在下一轮按组件目录分批替换清零 44 处 `TS2305`。
