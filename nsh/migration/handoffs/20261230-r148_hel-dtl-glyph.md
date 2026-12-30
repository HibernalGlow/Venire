# V29-R148-HEL-DTL-GLYPH 只读审计

- **目标文件**：`nsh/packages/venire-ui/src/components/detail/DetailGlyph.tsx`（全文 41 行，已读前 300 行）
- **关联核对**：`nsh/packages/venire-ui/src/components/icons/VenireGlyph.tsx`（前 120 行）
- **审计性质**：只读静态审计；测试/构建/提交由宿主机 AGY 兜底。

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：**0 处**（无 hex、`rgb/rgba` 或静态 Tailwind 颜色类）。
- **动态色值机制**：L32 强制要求 `color: () => string` 函数式 getter 并原样透传给 `VenireGlyph`（L38），由调用方注入动态主题色 token（符合响应式主题切换规范）。
- **硬编码数值**：L37 默认尺寸 `props.size ?? 16`（区别于 `VenireGlyph` 默认 `24`），符合 Bento 详情小图标场景；若后续统一尺寸规范，可收敛至共享图标尺寸常量（如 `DETAIL_ICON_SIZE = 16`）。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用情况**：**0% 直接引用 `nsh-m3 0.3.3`**；本文件是极薄透传层，直接委托给自有 `<Canvas>` 矢量图标 `VenireGlyph`（1:1 对齐 Flutter `AppGlyphs` / `GlyphPainter`，24×24 网格、strokeWidth 1.8、支持 `fill`/`cutout`）。
- **评估结论**：**合理保留，无需强行替换为 `nsh-m3` 内置图标**，以维持 Flutter `AppGlyphs` 视觉与填充镂空保真度。
- **可选类型/接口收口（非阻塞）**：
  - L36 使用 `props.name as VenireGlyphName` 强制断言；建议收紧为 `Satisfies` / `Extract<VenireGlyphName, ...>`，防止 20 个 `DetailGlyphName` 与 `SharedGlyphName` 失配时静默漏检。
  - 若详情区需要 `fill` 过渡动画，可按需透传 `VenireGlyph` 的 `fill` / `filled` props（目前 `heart`/`heartFilled`、`bookmark`/`bookmarkFilled` 以独立名称区分）。

## 3. 硬编码文案与 `nsh-i18n` key

- **硬编码文案**：**0 处**（纯图标透传组件，无文本节点、无 `title`/`aria-label`/`tooltip`）。
- **i18n 建议**：**无需新增 `nsh-i18n` key**；若未来某些调用点需要语义化无障碍标签，应由上层业务组件按语境注入，保持 `DetailGlyph` 为纯表现层原语。

## 4. 最小单测缺口

针对该文件（41 行透传层），建议由宿主机 AGY 兜底补齐以下最小单测（不扩写为重型快照测试）：

1. **枚举契约校验**：断言 `DetailGlyphName` 全部 20 个取值（`back`, `check`, `chevronUp`, `chevronDown`, `chevronRight`, `download`, `maximize`, `heart`, `heartFilled`, `layers`, `sparkle`, `translate`, `openExternal`, `book`, `openBook`, `clock`, `bookmark`, `bookmarkFilled`, `refresh`, `close`）均能被 `VenireGlyphName` / `resolveVenireGlyph` 正确解析，消除 `as VenireGlyphName` 断言盲区。
2. **默认与显式 `size` 透传**：未传 `size` 时传给 `VenireGlyph` 为 `16`；传入显式 `size`（如 `20`）时原样透传。
3. **`color` getter 透传**：验证 `color` 函数引用原样下传（动态主题变更可实时生效）。

## 5. 约束核对

- 仅使用 `view_file` 与 `write_to_file`；未调用 `run_command`、`grep_search`、`list_dir`。
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
