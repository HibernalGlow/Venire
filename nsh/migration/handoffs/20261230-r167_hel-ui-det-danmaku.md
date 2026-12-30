# R167 HEL-UI-DET-DANMAKU Handoff

- **任务编号**: `V29-R167-HEL-UI-DET-DANMAKU`
- **日期**: 2026-12-30
- **改动文件**: `nsh/packages/venire-ui/src/components/detail/ptilo_danmaku_overlay.tsx`

## 改动摘要
1. **修复动态语义色访问契约**：核对 `expressive_theme.tsx` 中 `VenireExpressiveThemeState` 后，将全部无效的 `theme().scheme.*` 修正为 `theme().colors.*`，消除运行时 `undefined` 读取风险。
2. **增强来源语义色与可读性对比度**：
   - 新增内部辅助函数 `sourceLabel()`，为四类来源（评论/标签/画师作品/推荐）提供中文语义标签。
   - 新增 `palette()` 统一管理 `accent` / `container` / `onContainer` 配对：
     - `TRANSLUCENT_PILL`：使用 M3 tonal container + onContainer 搭配语义 `accent` 描边，提升多来源辨识度与前景/背景对比度。
     - `COMPACT_CARD`：保持 `surfaceContainerHighest` + `onSurface`，边框与指示圆点对齐 `palette().accent`。
     - `OUTLINED_TEXT`：补齐 `surfaceContainerLowest` 衬底与 1px 语义色圆角描边，避免纯文字叠加在亮/杂乱图面上对比度不足，同时兼容亮/暗模式。
   - 对 `fontScale` 增加 `[0.75, 2.0]` 安全钳位。
3. **补齐无障碍属性**：
   - `PtiloDanmakuChip` 的 `<Pressable>` 增加 `accessibilityLabel`（`${sourceLabel}弹幕：${text}`）与 `accessibilityState={{ disabled: false }}`。
   - `PtiloDanmakuOverlay` 根 `<View>` 增加 `accessibilityLabel`（实时显示条数）与 `accessibilityState={{ disabled, expanded }}`。

## 契约与约束核对
- 保持原有全部 `export` 与 `props` 类型不变（`DanmakuSourceKind`、`DanmakuStylePreset`、`PtiloDanmakuItem`、`PtiloDanmakuOverlayProps`、`PtiloDanmakuChip`、`PtiloDanmakuOverlay`、`Tree_PtiloDanmakuOverlay__buildChip`、`Tree_PtiloDanmakuOverlay_build`）。
- 零新增未核实导入；未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未执行编译/测试/构建/提交，待宿主机 AGY 兜底验证。
