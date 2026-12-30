# V29-R174-HEL-EXP-UTIL-REM 汇总回执

- **批次**: `V29-R174-HEL-EXP-UTIL-REM`（Expressive 形状与动效收尾包·5文件）
- **目录**: `nsh/packages/venire-ui/src/components/expressive/`
- **状态**: 已完成源码读取与第二轮深度闭环打磨（零编译，构建/测试/提交交由宿主机 AGY 兜底）

## 逐文件审计与改动

1. **`VenireSuperellipse.tsx`**
   - 色值：无硬编码 Hex/固定黑白/橄榄绿/青色，`fillColor`/`borderColor` 均由外部传入。
   - 无障碍：`VenireSuperellipseSurfaceProps` 新增可选 `accessibilityLabel?: string`，容器 `<View>` 直传字符串（未使用箭头函数或禁用属性 `accessibilityRole`/`numberOfLines`）。
   - 窄宽防裁切：容器 `<View>` 默认补充 `minWidth: 0`（置于 `...(props.style ?? {})` 之前，保留调用方覆盖能力）。
   - 英文枚举/状态文案：纯几何容器，无渲染文案与空态/加载/错误分支。

2. **`VenireSurfaceTint.tsx`**
   - 色值：新增 `ContrastInkOptions` 与 `resolveThemeInkPair(scheme)`，将 `DEFAULT_DARK_INK` / `DEFAULT_LIGHT_INK`（`#121417`/`#F6F8FA`）收束为无主题传入时的纯数学回退端点。
   - 动态语义色：`deriveCoverTintedSurface` 基于 `baseScheme.onSurface` 与 `baseScheme.surfaceContainerLowest` 的相对亮度动态计算墨色对，并传入 4 处 `ensureMinContrast(...)` 调用，消除派生色调对比度矫正对固定黑白常量的依赖。
   - 向后兼容：保留 `ensureMinContrast(fg, bg, minContrast)` 三参签名不变，避免破坏既有调用或单测。

3. **`VenireTriCheckbox.tsx`**
   - 色值：全程复用 `theme().colors.*`（`primary`/`error`/`onSurfaceVariant`/`surfaceContainerLowest`），无硬编码色值。
   - 无障碍：外层 `<View>` 补齐直传 `accessibilityLabel` 与 `accessibilityState={{ checked: props.state === "include", disabled: Boolean(props.disabled) }}`；内层 `<Checkbox>` 保持直传字符串标签（未使用箭头函数）。
   - 窄宽防裁切：外层 `<View>` 与 `<Checkbox>` 的 `style` 补齐 `minWidth: 0`，右侧状态徽章保持 `flexShrink: 0`，避免窄宽下文本挤压或裁切。
   - 文案：默认三态文案已为中文（`忽略`/`包含`/`排除`）。

4. **`expressive_motion.tsx`**
   - 审计结论：纯动效分级、临界阻尼弹簧与 `VenireMotionScope` 实现；无硬编码色值、无 JSX 控件、无英文枚举泄漏到界面；已正确接入 NSH `reduceMotion()` 响应信号。保持零改动以控制 diff。

5. **`expressive_shapes.tsx`**
   - 英文枚举防泄漏：`labelForExpressiveShape` 未知形状回退由原始 `shape` 枚举改为 `"默认形状"`；`labelForShapeToken` 未知 token 回退由原始 `token` 改为 `"默认"`。
   - 兼容保留：`VenireShapePreset.enLabel` 字段保留未删，避免影响外部 TypeScript 调用方。

## 类型与红线自检

- 未使用 `() => ...` 传递 `style`/`accessibilityLabel`/`accessibilityState`。
- 未使用 `numberOfLines` 或 `accessibilityRole`。
- 未引入未定义的色值 token；未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`NSH-88` 及 `done_queue.jsonl`。
- 未调用 `run_command`、`grep_search`、`list_dir`。
