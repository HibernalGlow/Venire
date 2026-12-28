# 【V28-NSH53-SIDEBAR-MODES-R47】NSH-53 横屏常驻详情侧边栏全形态复原交接

- **日期**：2026-12-28
- **关联任务卡**：`NSH-53`（详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回/互动细节闭环）
- **状态**：`PARTIAL`（四形态组件、纯布局契约、单元测试与 `tsc --noEmit` 已通过；待宿主机 `nsh test` 与 4-Panel 截图 `Match(<=12px) >= 95%` 校验）
- **参考源码（只读）**：
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart`
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart`
- **边界声明**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 新增文件与行数（全部 `<= 1000`）

| 文件 | 行数 | 说明 |
| --- | --- | --- |
| `nsh/packages/venire-ui/src/components/detail/detail_sidebar_modes_contract.ts` | 398 | 纯 TS 布局数学、常量、Dart 枚举互转与宽屏常驻/窄屏回退策略 |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` | 696 | 四形态 UI 宿主与子组件（已 `export *` 再导出 contract 全部符号） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx` | 228 | 覆盖模式元数据、阈值回退、调宽方向钳制、悬浮拖拽钳制、边缘吸附、Dart 往返映射、宽屏常驻策略与布局矩形的单元测试 |

## 2. 已实现能力（1:1 对齐 `ptilo_detail_presentation.dart`）

- **四形态完整支持**：
  - `dockedLeft`（左侧常驻停靠 + 右边缘调宽握把）
  - `dockedRight`（右侧常驻停靠 + 左边缘调宽握把）
  - `floatingCenter`（悬浮居中，最大宽 `1040px`，宽屏留白 `14px`，轻点遮罩收起）
  - `fullFloating`（全悬浮，拖拽栏 `PtiloFloatingDragHeader` 移动、视口边界钳制 `margin=12`、边缘吸附阈值 `48px` 自动停靠左右）
- **固定三槽不变量**：`ptilo_sidebar_slot_left` / `ptilo_sidebar_slot_background` / `ptilo_sidebar_slot_right`，切换形态或展开/收起时背景节点绝不重挂载。
- **宽屏常驻与窄屏回退**：`DETAIL_MINIMUM_BACKGROUND_WIDTH = 560`，默认侧栏 `420px` 在可用宽度 `< 980px` 时自动回退为 `floatingCenter`（手机端强制回退）；收起态可选保留 `PtiloSidebarPlaceholder`（1:1 复刻 `PtiloIllustInspectorPlaceholder`）或边缘展开胶囊。
- **动态主题与 M3 组件复用**：全部使用 `useVenireExpressiveTheme()` 与 `nsh-m3`（`Button`、`Card`、`IconButton`），零硬编码 hex、零 `numberOfLines`、零内联 `<svg>`。

## 3. 校验结果

- **TypeScript 校验**：`npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `PtiloDetailSidebarModes|detail_sidebar_modes_contract`）→ **`NO_R47_TSC_ERRORS`**。
- **静态规范检查**：`PtiloDetailSidebarModes.tsx` 零 `numberOfLines`、零 `<svg>`、零硬编码 hex。
- **Zeron CLI 状态**：`Mode: synced`、`Auth: signed in`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`。

## 4. 阻塞与后续步骤

- 沙箱内 `nsh test --offline` 受 `/Users/glow/.nsh/` 权限限制（`os error 17`），本轮未标为 `VERIFIED`。
- 待宿主机带 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test`（含 `PtiloDetailSidebarModes.test.tsx`），并在 `NSH-53` 集成截图阶段使用 `nsh/migration/tools/compare_parity.py` 生成桌面/移动端四联图核验 `MAE` 与 `Match(<=12px) >= 95%`。
