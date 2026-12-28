# [V28-BIG-NSH13-14-GLYPH-BRIDGE-R38] 9 个高语义敏感图标 → `VenireGlyph` / `AppGlyphs` 零破坏桥接方案

- **状态**: `VERIFIED_STATIC`（已核实 `VenireGlyph.tsx` 实现、`app_glyphs.ts` 全部 **11/11** 目标键、`GlyphShowcase.test.tsx` 292 项契约与全部使用点；本轮仅产出审计与零破坏桥接方案，未修改业务源码或热点文件，未执行 `git commit`）
- **核心结论**: `VenireGlyph` 原生支持 `name: VenireGlyphName | Glyph`、`color: () => string`、`size?: number`、`fill/filled`，且 `app_glyphs.ts` 已完整移植 Flutter `AppGlyphs` 292 项静态矢量（与 3 个动态构造器）。**无需改动 `VenireGlyph.tsx`、`app_glyphs_part*.ts` 或 `GlyphShowcase.test.tsx`**，即可在各调用点做零破坏 1:1 桥接。

## 1. `VenireGlyph` 现状与单测核对

- **实现**: `nsh/packages/venire-ui/src/components/icons/VenireGlyph.tsx`（49 行，`Canvas` 矢量渲染 `24×24` 网格，支持 `stroke` / `fill=1` 与 cutout）
- **导出池**: `app_glyphs.ts`（`app_glyphs_part1..6.ts` 自动从 Dart 1:1 生成，共 **291** 条 `_g_*` 定义 / **292** 静态键 + `sidebar`/`playPause`/`backFor` 动态构造器）
- **既有单测**: `nsh/workbench/GlyphShowcase.test.tsx`（20 行）强断言静态键数量 `=== 292`；因此本桥接方案**不增删 `AppGlyphs` 键**，完全保持 292 契约绿灯。

## 2. 9 大高语义敏感图标 1:1 映射与精确使用点

| R37 临时图标名 | 精确使用点（文件:行） | `AppGlyphs` 精确键（已核验） | 零破坏桥接写法 |
| --- | --- | --- | --- |
| `ADD` | `workbench/pages/PtiloLibraryPage.tsx:36, 1374` | `AppGlyphs.add` | `<VenireGlyph name={AppGlyphs.add} size={16} color={() => theme().colors.onPrimary} />` |
| `ADD_CIRCLE` | `components/expressive/VenireControlDial.tsx:15` | `AppGlyphs.addCircle` | `<VenireGlyph name={AppGlyphs.addCircle} size={S} color={() => C} />` |
| `ADD_TO_PHOTOS` | `components/widget_board/VenireWidgetInspector.tsx:24, 504` | `AppGlyphs.gridPlus` | `<VenireGlyph name={AppGlyphs.gridPlus} size={S} color={() => C} />` |
| `REMOVE` | `components/expressive/VenireTriCheckbox.tsx:19` | `AppGlyphs.remove` | `<VenireGlyph name={AppGlyphs.remove} size={S} color={() => C} />` |
| `ARROW_UPWARD` | `components/detail/PtiloDetailInspectorPanel.tsx:25, 249, 303`; `components/widget_board/VenireWidgetBoard.tsx:14, 133` | `AppGlyphs.arrowUp` | `<VenireGlyph name={AppGlyphs.arrowUp} size={14} color={() => C} />` |
| `ARROW_DOWNWARD` | `components/detail/PtiloDetailInspectorPanel.tsx:24, 258, 312`; `components/widget_board/VenireWidgetBoard.tsx:13, 143` | `AppGlyphs.arrowDown` | `<VenireGlyph name={AppGlyphs.arrowDown} size={14} color={() => C} />` |
| `UNDO` | `components/widget_board/VenireWidgetBoard.tsx:21, 553` | `AppGlyphs.undo` | `<VenireGlyph name={AppGlyphs.undo} size={14} color={() => C} />` |
| `WARNING` | `workbench/pages/PtiloRecommendPage.tsx:35` | `AppGlyphs.warning` | `<VenireGlyph name={AppGlyphs.warning} size={18} color={() => palette().error} />`（注意 `PtiloRecommendPage` 的 `error-banner` 内引用 `M3_ICONS.warning`） |
| `BOX` / `BOX_FILLED` | `workbench/pages/PtiloLibraryPage.tsx:50, 224, 489, 1446` | `AppGlyphs.box` | `<VenireGlyph name={AppGlyphs.box} size={S} color={() => theme().colors.primary} filled={true} />`（`SECTION_META` 可增设可选 `glyph?: Glyph` 字段保持向后兼容） |
| `DELETE` | `components/widget_board/VenireWidgetInspector.tsx:28, 536` | `AppGlyphs.delete` | `<VenireGlyph name={AppGlyphs.delete} size={16} color={() => c().error} />` |
| `VISIBILITY_OFF` | `components/detail/PtiloDetailInspectorPanel.tsx:27, 267, 321`; `components/widget_board/VenireWidgetInspector.tsx:38, 299` | `AppGlyphs.eyeOff` | `<VenireGlyph name={AppGlyphs.eyeOff} size={14} color={() => C} />` |

## 3. 零破坏实施步骤（供下一轮执行）

1. 按组件优先级分两批落地：
   - **Batch A（语义易混淆最高）**：`PtiloDetailInspectorPanel.tsx`（`arrowUp`/`arrowDown`/`eyeOff`）、`VenireWidgetBoard.tsx`（`arrowUp`/`arrowDown`/`undo`）、`VenireTriCheckbox.tsx`（`remove`）、`PtiloRecommendPage.tsx`（`warning`）。
   - **Batch B（操作与容器语义）**：`PtiloLibraryPage.tsx`（`add`/`box`）、`VenireWidgetInspector.tsx`（`gridPlus`/`delete`/`eyeOff`）、`VenireControlDial.tsx`（`addCircle`）。
2. 每替换一处，同步移除对应 `nsh-m3/icons/rounded` 临时别名，并重跑 `nsh check --offline` 保持退出码 `0`。
3. 如后续希望 `VenireGlyph` 的 `SharedGlyphName` 字符串名也支持这些键，可在 `drawVenireGlyph.ts` 新增可选映射，不影响现有 292 项 `AppGlyphs` 单测。

## 4. 验证结果与退出码

- `VenireGlyph.tsx`、`drawVenireGlyph.ts`、`app_glyphs.ts` 11 个键存在性校验与全仓使用点扫描：`exit_code=0`（`ALL_11_KEYS_VERIFIED: OK`）
- 本轮未修改业务文件，`nsh check --offline` 状态沿用 R37：`GLOBAL_NSH_CHECK_EXIT=0`（`ICON_EXPORT_ERROR_COUNT=0`）。
