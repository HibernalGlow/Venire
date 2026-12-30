# V29-R148-HEL-DTL-TRANS 只读审计：`PtiloDetailTranslateAction.tsx`

- **目标文件**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailTranslateAction.tsx`（共 123 行，已完整读取）
- **约束核验**: 只读审计，未修改 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- **无硬编码 Hex/RGB 色值**：前景与标准态背景均通过 `detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack)` 派生（L34），使用 `onPrimaryContainer` / `error` / `onSurfaceVariant` / `primaryContainer` / `surfaceContainerHigh`。
- **L47 `return "transparent"`**：`compactIconOnly` 非激活态背景硬编码 `"transparent"`（无实质主题冲突，但与标准态底色语义不对称）。
- **L90–92 状态冲突隐患**：标准态 `backgroundColor` 为 `isActive() ? scheme().primaryContainer : scheme().surfaceContainerHigh`，缺失 L40/L46 的 `!isFailed()` 守卫；当 `active && failed` 时，`fg` 为 `error` 而背景仍为 `primaryContainer`。建议改为 `isFailed() ? scheme().errorContainer : isActive() ? scheme().primaryContainer : scheme().surfaceContainerHigh`（前景配 `onErrorContainer`），或至少补齐 `!isFailed()`。
- **L24 `isDark: () => boolean`**：由外部传入透传给配色派生，建议确认是否可统一读取 `theme()` 避免调用方失步。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **直接复用度：0%**。仅引入 `nsh` 基础 `View` / `Text` 与自研 `DetailGlyph`，未接入任何 `nsh-m3 0.3.3` 原语。
- **手搓可替代点**：
  - `compactIconOnly`（L51–78）：32×32、`borderRadius: 10`、`borderCurve: "continuous"`、`role="button"`，可评估复用 M3 `IconButton` / `FilledTonalIconButton` 以获得标准按压/禁用态。
  - 标准态（L80–121）：`height: 36`、`borderRadius: 999`、`paddingHorizontal: 12`、`columnGap: 6`、`fontSize: 12`/`fontWeight: "700"`，可评估复用 M3 Pill `Button` 或 `FilterChip` / `AssistChip`。
- **能力/接线缺口**：
  - `props.onOpenEngineMenu`（L26）已声明且头部注释（L8）提及 secondary-tap / long-press 菜单，但 JSX 内**未绑定任何事件**。
  - 缺少按压态/禁用态视觉反馈、`accessibilityLabel` 与 `busy` 无障碍状态标注。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

全部位于标准态 `Text`（L112–118），共 4 处硬编码中文：

| 行号 | 硬编码文案 | 触发条件 | 建议 `nsh-i18n` key |
| --- | --- | --- | --- |
| L113 | `"翻译中…"` | `isBusy()` | `detail.translate.busy` |
| L115 | `"重试"` | `isFailed()` | `detail.translate.retry` |
| L117 | `"原文"` | `isActive()` | `detail.translate.original` |
| L118 | `"翻译"` | `props.label ?? "翻译"` | `detail.translate.action` |

- `compactIconOnly` 分支无 `accessibilityLabel`，接入 i18n 后建议复用上述 key。

## 4. 最小单测缺口

1. **四态渲染与文案/图标切换**：默认（`translate` / `"翻译"` 或自定义 `label`）、激活（`translate` / `"原文"` / `primaryContainer`）、忙碌（`"翻译中…"`）、失败（`refresh` / `"重试"` / `error`）。
2. **忙碌态点击拦截**：`busy() === true` 时触发 `onPress` 不得调用 `onToggle`（L56–58 / L84–86）。
3. **组合态回归**：`active() === true && failed() === true` 时标准态背景/前景对比度与语义一致性（对应 L90–92 缺陷）。
4. **双模式与 `testID`**：`compactIconOnly: true`（32×32、无文案节点、点击触发/忙碌拦截）、默认 `testID="ptilo_detail_translate"` 与自定义 `testID` 透传。
5. **引擎菜单回归（待修复接线后）**：`onOpenEngineMenu` 在长按/右键时的调用验证。

## 后续建议（交宿主机 AGY 兜底）

- 优先修复 L90–92 的 `active && failed` 背景守卫与 `onOpenEngineMenu` 未接线问题；
- 按批次迁移 L112–118 四处文案至 `nsh-i18n` 并补齐上述 1–4 项单测，随后在宿主机执行测试/构建/提交。
