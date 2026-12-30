# V29-R146-HEL-AUD-DENSITY · 只读审计报告

- **目标文件**：`nsh/workbench/CardDensityCustomizerShowcase.tsx`（只读审计，已读完至文件尾 `mount`）
- **约束合规**：未改动源码、`vendor/`、`App.tsx`、共享热点与 `done_queue.jsonl`；构建/测试由宿主机 AGY 兜底。

## 1. 硬编码 hex/RGB 颜色与主题 token 建议

- **硬编码色值**：**0 处**（未发现 `#hex`、`rgb()`、`rgba()` 或 `hsl()` 字面量）。
- **现状 token**：已复用 `VENIRE_EXPRESSIVE_SURFACES.{dark|light}.{canvas|onSurface|onSurfaceVariant|surfaceContainer}`，以及 `nsh-m3` 语义名 `surfaceContainerLow`、`secondaryContainer`、`onSecondaryContainer`、`primaryContainer`、`tertiaryContainer`、`surfaceContainerHigh`。
- **改进建议**：
  1. 静态表 `VENIRE_EXPRESSIVE_SURFACES` + 手动 `isDark() ? ... : ...` 未随 `preset`（`ptiloSage` / `energy`）动态切换，迁入正式页时建议改为消费主题 Provider 动态 token。
  2. 预览卡 `overlay` / `minimal` 文本固定用 `onSurface`，建议按 `item.tone` 映射到 `onPrimaryContainer` / `onSecondaryContainer` / `onTertiaryContainer` / `onSurface`，保障浅/深色对比度。

## 2. 硬编码中英文文案与 `nsh-i18n` key 建议

| 位置/分组 | 硬编码文案（节选） | 建议 `nsh-i18n` key |
| --- | --- | --- |
| 标题 | `卡片密度与瀑布流列数（NSH-39 R14）` | `densityCustomizer.title` |
| 状态提示 | `未修改（默认 ...）` / `已保存(N次写回) · ...` / `已重置为默认草稿...` | `densityCustomizer.status.{default\|saved\|reset}` |
| 顶栏按钮 | `切 Energy` / `切 Sage` / `切浅色` / `切深色` | `densityCustomizer.action.switch{Energy\|Sage\|Light\|Dark}` |
| 顶栏无障碍 | `切换主题预设` / `切换深浅色` | `densityCustomizer.a11y.toggle{Preset\|Theme}` |
| 列数 Badge | ``当前 ${cols} 列`` | `densityCustomizer.badge.currentColumns` |
| 布局模式 | `瀑布流` / `单列流` | `densityCustomizer.layout.{masonry\|stream}` |
| 比例模式 | `比例·原图` / `方图` / `竖图` / `横图` | `densityCustomizer.aspect.{masonry\|square\|portrait\|landscape}` |
| 信息样式 | `信息·浮层` / `底部` / `极简` | `densityCustomizer.infoStyle.{overlay\|below\|minimal}` |
| 密度与档位 | `列-1..+2` / ``间距${gap}`` / ``圆角${radius}`` / ``宽·${vw}`` | `densityCustomizer.{offset\|spacing\|radius\|viewport}.option` |
| 预览元信息 | ``实时预览 · 视口 ${vw}px · 间距 ${gap}dp...`` | `densityCustomizer.preview.meta` |
| 底栏按钮与无障碍 | `重置默认` / `保存应用` / `重置卡片密度默认配置` / `保存卡片密度配置` | `densityCustomizer.action.{reset\|save}`、`densityCustomizer.a11y.{reset\|save}` |
| Mock 卡片 | `SAMPLE_FEED_CARDS` 中文 `title`/`tags` + 英文 `author`（8 条） | 仅 Showcase 夹具，可保留或迁入 `densityCustomizer.sample.*` |

## 3. `nsh-m3 0.3.3` 复用与平行手搓风险

- **总体结论**：无平行手搓 M3 基础控件风险。已直接复用 `nsh-m3` 的 `Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Divider`，以及 `PtiloMasonryGrid`、`VenireExpressiveThemeProvider`、`VenireMotionScope`。
- **关注点**：
  1. `gridSpacingDp` / `cornerRadiusDp` / `densityOffset` 使用离散 `ButtonGroup`；若正式设置页需连续调节，应复用 `nsh-m3` `Slider` 而非手搓滑块。
  2. `cardMinWidthDp` 已有 store 读写与 clamp 逻辑，但 UI 尚未暴露调节控件。
  3. `below` 信息底板为普通 `View`（`borderRadius: 8`），`overlay` 暂无底部遮罩层；仅适用于 Showcase 示意，正式业务应复用既有媒体卡片组件。
  4. 文件尾部顶层执行 `mount(CardDensityCustomizerShowcase)`，单测直接 import 时需注意挂载副作用。

## 4. 最小单测覆盖建议

1. `clampCardDensityConfig`：越界夹紧（`densityOffset` `-5→-1`/`9→2`，`cornerRadiusDp` `-1→0`/`99→32`，`gridSpacingDp` 与 `cardMinWidthDp` 上下界），以及 `"grid"` 归一化。
2. `readCardDensityFromStore`：空 store 回退默认；无 `numberValue` 时走 `stringValue` 解析及非法数值回退；未知枚举值回退默认。
3. `saveCardDensityToStore`：断言写回全部 7 个 `K_CARD_*_KEY` 且已 clamp，并与 `readCardDensityFromStore` 往返一致。
4. 交互烟测（可选）：验证 `density-layout-stream`、`density-offset-2`、`density-save`、`density-reset`、`density-toggle-theme`、`density-toggle-preset` 后状态文案与写回计数正确更新。
