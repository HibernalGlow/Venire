# R146 HEL-AUD-GLYPH: `GlyphShowcase.tsx` 只读审计报告

- **目标文件**: `nsh/workbench/GlyphShowcase.tsx`（全文共 66 行，已完整读取）
- **审计类型**: 只读静态审计（未修改源码、`vendor/`、共享热点及 `done_queue.jsonl`）

## 1. 硬编码 hex/RGB 颜色与建议主题 Token

文件中存在 **13 处硬编码 hex**（全为暗色固定值，无 `rgb()`/`rgba()`），导致浅色模式与动态主题失效：

| 行号 | 硬编码值 | 用途 | 建议主题 Token |
| :--- | :--- | :--- | :--- |
| L19 | `bg-[#111318]` | 根容器背景 | `bg-surface` / `surfaceContainerLowest` |
| L21, L29 | `text-[#e8eaed]` | 标题与 toggle 按钮文案 | `text-onSurface` / `text-onSecondaryContainer` |
| L26 | `bg-[#2b303a]` | `toggle-fill` pill 背景 | `bg-secondaryContainer` / `surfaceContainerHigh` |
| L35 | `border-[#2b303a]` | dynamic 行底部分割线 | `border-outlineVariant` |
| L36, L56 | `text-[#9aa0a6]` | `dynamic:` 标签与图标键名 | `text-onSurfaceVariant` |
| L37–L41 | `color={() => "#e8eaed"}` (×5) | 5 个动态 `VenireGlyph` 颜色 | `() => scheme().onSurface` |
| L49 | `bg-[#1a1d24]` | 静态图标网格卡片背景 | `bg-surfaceContainerLow` / `surfaceContainer` |
| L53 | `color={() => "#e8eaed"}` | 静态网格 `VenireGlyph` 颜色 | `() => scheme().onSurface` |

## 2. 硬编码文案与建议 `nsh-i18n` Key

（纯英文调试文案，无硬编码中文）

| 行号 | 原始文案 | 建议 `nsh-i18n` Key | 说明 |
| :--- | :--- | :--- | :--- |
| L22 | `` `AppGlyphs (${ALL_STATIC_KEYS.length} static + dynamic)` `` | `glyphShowcase.title` | 参数化 `{{count}}` |
| L30 | `"fill: 1.0 (filled)"` | `glyphShowcase.fillFilled` | toggle 开启态文案 |
| L30 | `"fill: 0.0 (stroke)"` | `glyphShowcase.fillStroke` | toggle 初始态文案 |
| L36 | `"dynamic:"` | `glyphShowcase.dynamicLabel` | 动态图标区标签 |

> 注：L57 `String(key)` 为 `AppGlyphs` 符号键名（调试定位用），无需国际化。

## 3. 平行手搓 M3 组件风险与 `nsh-m3@0.3.3` 复用审计

- **P1 风险（手搓交互按钮）**：L24–L32 `View` + `onPress` + `rounded-full` 手搓 `testID="toggle-fill"` pill 切换按钮，未复用 `nsh-m3@0.3.3` 的 `FilterChip` / `Button` / `Switch`，缺失 M3 状态层（ripple/pressed）、focus 与无障碍语义。
- **P2 建议（布局/分割）**：L35 `border-b` 分割线可按需替换为 `nsh-m3` `Divider`；L19 根容器未接入 `Surface`。
- **低风险**：L49 静态图标展示格子无交互，暂无需强行替换为 M3 卡片；若后续新增点击复制/详情，建议改用 `Card` / `Pressable`。
- **注释一致性**：文件头注释（L1–L4）仅说明排除 `sidebar`/`playPause`，L12 实际还过滤了 `backFor`，建议同步说明。

## 4. 最小单测覆盖建议

1. **键过滤与数量**：断言 `ALL_STATIC_KEYS` 不含 `sidebar`、`playPause`、`backFor`，且静态图标渲染数量等于 `ALL_STATIC_KEYS.length`。
2. **`toggle-fill` 状态切换**：初始文本为 `fill: 0.0 (stroke)` 且 `fill()` 为 `0`；触发 `onPress` 后文本变为 `fill: 1.0 (filled)` 且 `fill()` 为 `1`。
3. **动态图标挂载**：验证 `sidebar(0/1)` 与 `playPause(0/0.5/1)` 共 5 个动态 `VenireGlyph` 均正常渲染无异常。
4. **主题响应（整改后）**：切换浅色/深色主题时确认根背景与图标色跟随 token 变化，无固定 `#111318`/`#e8eaed` 残留。
