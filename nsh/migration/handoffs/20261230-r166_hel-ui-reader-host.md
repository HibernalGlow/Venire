# V29-R166-HEL-UI-READER-HOST 回执

- **目标文件**：`nsh/workbench/src/PtiloReaderHost.tsx`
- **日期**：2026-12-29（Local）/ `20261230-r166_hel-ui-reader-host.md`
- **状态**：已完成源码修改，待宿主机 AGY 兜底编译、类型检查、测试与提交。

## 主要改动

1. **动态明暗语义色**
   - 接入 `useVenireExpressiveTheme()` 与 `detailHexAlpha()`（与 `PtiloReaderDetailAdapter.tsx` 同源已核实导入）。
   - 为 `ReaderOverlay` 主容器及视口容器补齐 `c().surface` / `c().surfaceContainerLowest` 背景色。
   - 为加载态、空态、错误态覆盖层统一使用 `surface` / `surfaceContainerHigh` / `outlineVariant` / `error` / `onSurface` / `onSurfaceVariant` 动态语义色，零硬编码黑/白/hex。

2. **无障碍属性补齐**
   - `ptilo-rossi-reader` 容器补齐 `accessibilityLabel` 与 `accessibilityState={{ expanded: detail().open }}`。
   - 阅读视口容器补齐 `accessibilityLabel`。
   - 状态覆盖层（空态/错误态/加载态）补齐 `accessibilityLabel` 与 `accessibilityState={{ busy: ... }}`。
   - `重试` / `返回` / `取消` 按钮补齐 `accessibilityLabel` 与 `accessibilityState={{ disabled: false }}`。

3. **错误与空态中文恢复提示**
   - 新增 `hasReadableContent(launch)` 校验：区分 `ptilo` 无页面与 `local` 文件路径为空，渲染友好中文空态卡片与“返回”按钮。
   - 移除进度初始化失败时的静默 `props.onClose()`，改为展示具体错误原因的中文恢复卡片，提供“重试”（基于 `requestId` 防竞态）与“返回”按钮。
   - 进度恢复期间展示主题一致的加载提示与“取消”按钮，避免空白闪烁。

## 契约与约束核查

- `PtiloReaderHostProps` 与 `export function PtiloReaderHost` 签名完全未变。
- 所有新增导入（`Text`、`Button`、`detailHexAlpha`、`useVenireExpressiveTheme`）均已从同级依赖 `PtiloReaderDetailAdapter.tsx` 核实。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- 未执行编译、测试或 Git 提交（按铁律仅使用文件读写工具）。

## 建议宿主机验证

- `nsh` 类型检查与 `PtiloReaderHost` 相关单测/构建验证。
- 暗/亮模式切换下空态、加载态、错误态与正常阅读态视觉核对。
