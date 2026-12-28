# V28-NSH53-SIDEBAR-TABS-ORDER-R47 Handoff

- **日期 / 时间**：2026-12-28 18:14
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-NSH53-SIDEBAR-TABS-ORDER-R47`（`NSH-53` 核心专项：侧边栏内置带图多标签页条 + 内部模块顺序自定义面板 + 配套单元测试）
- **写边界合规**：仅新增 `PtiloDetailSidebarTabsAndOrder.tsx`、`PtiloDetailSidebarTabsAndOrder.test.tsx` 与本 handoff；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 新增文件与核心实现

### `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx`（481 行）
- 对照原版只读 Dart 源码：
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_live_detail_tabs.dart`
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart`
- **1) 内置带图多标签页条（`PtiloDetailSidebarTabStrip`）**：
  - 支持 `standard` / `compact` / `coverOnly` / `labelOnly` 4 种样式（`resolveDetailTabWidth` 对齐宽度钳制逻辑）。
  - 缩略图/首字图标预览、标题单行 `textOverflow: "ellipsis"` 截断、单标签关闭按钮、新建标签页按钮、全部关闭按钮（超过 1 个标签时显示）。
  - 超出宽度通过 `Scroll horizontal={true}` 横向滚动。
- **2) 侧边栏内部模块顺序自定义面板（`PtiloDetailModuleOrderCustomizer`）**：
  - 完整对齐 `PTILO_DETAIL_MODULE_IDS`：`tabs`、`identity`、`tags`、`comments`、`artistMore`、`related`、`stats`。
  - 支持上移 / 下移按钮（使用 `VenireGlyph` + `AppGlyphs.arrowUp` / `AppGlyphs.arrowDown`）、显隐开关（`nsh-m3` `Switch`）、恢复默认按钮（已是默认态自动禁用）。
  - 提供纯函数 `moveDetailSidebarModule`、`toggleDetailSidebarModuleVisibility`、`isDefaultDetailSidebarOrder`、`serializeDetailSidebarOrderConfig`、`deserializeDetailSidebarOrderConfig` 供 `~/.freya/` 持久化。
- **UI 与主题合规**：复用 `nsh-m3@0.3.3`（`Badge`、`Button`、`Card`、`Divider`、`IconButton`、`Switch`）与 `useVenireExpressiveTheme()` 动态语义色；零硬编码 hex、零 `numberOfLines`、零内联 `<svg`。

### `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.test.tsx`（77 行）
- 覆盖 `resolveDetailTabWidth` 4 种模式与边界钳制、模块上移/下移与越界保护、显隐切换、`~/.freya/` JSON 序列化/反序列化往返与异常回退默认，以及组件导出契约。

## 2. 校验结果与修正记录

- 首次 `nsh check --offline` 捕获 3 处 `IconButton` `variant="standard"` 类型报错（`nsh-m3@0.3.3` 合法值为 `"text"`），已全部修正。
- **最终静态校验（全部通过）**：
  - `build/nsh/nsh-latest/bin/nsh check --offline`（临时重导出文件已清理 `TMP_CLEANED: OK`）：`GLOBAL_NSH_CHECK_EXIT=0`、`GLOBAL_TS_ERROR_COUNT=0`。
  - `npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `PtiloDetailSidebarTabsAndOrder`）：`TSC_FILTERED_ERRORS: 0`。
- **Zeron / 运行时截图状态**：
  - `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
  - 因 Zeron IPC 未监听，本轮未运行 headless `nsh test`、实机截图与 `compare_parity.py` 四联图，仅标为**静态编译通过（未做运行时截图 VERIFIED）**。
