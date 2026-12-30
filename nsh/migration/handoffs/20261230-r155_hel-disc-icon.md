# V29-R155-HEL-DISC-ICON — ShaftDiscoverIcon 只读审计

- **审计目标**：`nsh/packages/venire-ui/src/components/discover/ShaftDiscoverIcon.tsx`（全文件 242 行，只读）
- **基线约束**：未修改源码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`
- **结论概览**：纯受控 `<Canvas>` 图标适配器，无硬编码色值与文案；主要缺口为 `switch` 无穷举/兜底校验、3 组图标共用绘制路径、未接入 `nsh-m3` 统一图标层及最小单测覆盖。

## 1. 硬编码色值与主题 token 建议

- **硬编码色值**：**0 处**。`ctx.strokeStyle` 与 `ctx.fillStyle` 均取自 `props.color()` 动态闭包，符合动态主题要求。
- **几何常量**：基准网格 `24`、`lineWidth = 2 * u`、`lineCap = "round"`、`lineJoin = "round"` 为标准图标栅格参数，无需下沉 `theme.json`。
- **Token 建议**：保持 `color: () => string` 受控接口；调用侧应统一传入 `nsh-m3` 语义 token（如渠道/指标态用 `onSurface` / `onSurfaceVariant` / `primary`，错误/离线 `cloud_off_rounded` 用 `error` 或 `onSurfaceVariant`），避免外层裸传十六进制色值。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用度**：**0%**。仅 `import { Canvas } from "nsh"` 与类型 `ShaftDiscoverIconName`（对齐 `search_workspace/SearchPillIcon.tsx` 约定），无手搓 M3 交互控件/容器。
- **风险与观察**：
  - **路径合并**：19 个 `ShaftDiscoverIconName` 枚举合并为 16 个绘图分支，其中 3 组视觉完全一致：
    1. `auto_graph_rounded` / `trending_up_rounded`
    2. `collections_bookmark_rounded` / `auto_stories_outlined` / `menu_book_rounded`
    3. `wallpaper_rounded` / `photo_library_outlined`
  - **缺少兜底**：`switch (props.name)` 无 `default:` 分支或 `never` 穷举断言，后续扩展枚举易出现静默空画布。
- **演进建议**：中期评估 `nsh-m3 0.3.3` 图标/符号能力覆盖率；若继续保留 Canvas 适配器，建议补编译期 `never` 校验并按需拆分语义易混的 3 组路径。

## 3. 硬编码文案与 `nsh-i18n` key

- **硬编码文案**：**0 处**。组件仅渲染 `<Canvas>` 图形，不含文本节点、`title` 或 `accessibilityLabel`。
- **i18n 建议**：本组件**无需新增 `nsh-i18n` key**。若调用侧将图标作为无文字按钮或空/错态主视觉单独呈现，无障碍标签应由调用方通过既有 `nsh-i18n` key 提供。

## 4. 最小单测缺口

建议由宿主机 AGY 兜底补充轻量单元测试（mock Canvas 2D context）：

1. **枚举全覆盖**：遍历全部 19 个 `ShaftDiscoverIconName`，断言均触发有效绘制指令（`fill`/`stroke`/`fillRect`/`strokeRect`），无静默空画布。
2. **动态色值透传**：断言 `props.color()` 返回值变化后，重绘时 `ctx.strokeStyle` 与 `ctx.fillStyle` 同步更新。
3. **尺寸缩放与边界**：验证非正方形尺寸按 `Math.min(size.width, size.height) / 24` 计算比例，且 `size = 0` 不抛异常。
4. **穷举/兜底守护**：新增或未知 `name` 时具备编译期报错（`never` 检查）或显式兜底行为测试。
5. **合并路径基线（可选）**：确认上述 3 组共享路径图标是否符合设计基线预期。

## 5. 宿主机兜底交接

- 本轮严格只读审计，仅新增本交接文件，无代码变更。
- 后续构建、单测及 `git` 提交请由宿主机 AGY 统一执行。
