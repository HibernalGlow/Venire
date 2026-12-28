# V28-CORE-NSH40-POLISH-R20 Handoff — NSH-40 Core UI Polish Audit

- **Task**: `NSH-40` (`V28-CORE-NSH40-POLISH-R20`)
- **Date**: `2026-12-28`
- **Status**: `In Progress`

## 巡检范围与零残留结论

范围：`nsh/packages/venire-ui/src/components/{expressive,sidebar,bubbles}/`

- 残留 `numberOfLines`：**0**
- 残留内联 `<svg>` / `<Svg>`：**0**
- 残留硬编码 `#6B8E42`：**0**
- 残留硬编码 `#ACD28B`：**0**（该三目录内）
- `#5D7A44`：**3**（仅 `expressive/expressive_theme.tsx:50,92,137` preset 种子定义真源，刻意保留）

## 改动文件（最小、安全修复）

1. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`
   - `<View role="button">`（L46）补充 `accessibilityLabel={props.workspace().name}`。
2. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceQuickStrip.tsx`
   - `<View role="button">`（L101，管理按钮）补充 `accessibilityLabel="管理工作区"`。
3. `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`
   - `<View role="button">`（L366，遮罩关闭层）补充 `accessibilityLabel="关闭工作区切换面板"`。
4. `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx`
   - `<View role="button" testID="venire_energy_overlap_lab_step">`（L876）补充 `accessibilityLabel="切换交叠偏移"`。
5. `nsh/packages/venire-ui/src/components/expressive/VenireMetaphorSegmentedSlider.tsx`
   - `<View role="button">`（L386，档位标签）补充 `accessibilityLabel={stop.label}`。
6. `backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`
   - 追加 `V28-CORE-NSH40-POLISH-R20` 巡检与修复记录。

未改动（避免扩改通用容器 API）：
- `expressive/VenireActionGlowLayer.tsx:1203`（通用光效容器，由外层调用方提供语义）
- `expressive/VenireEnergyDecorators.tsx:540`（通用 `badgeCore` 容器，无专属标签 prop）

## 命令与退出码

- `python3` 巡检脚本 → **`exit 0`**
- `python3` 批量补丁（5 文件）→ **`exit 0`**
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`durationMs: 7138`，`✓ No type errors in .`）
  - 提示：`nsh-m3 0.3.3 ships no API record: nsh.json's requirement on it is not checked against what the app uses`（预期提示）。

## 阻塞

- 无构建或类型阻塞；剩余 3 个 `.gen.tsx` 的 `style={{ numberOfLines }}`（前轮 R14 已记录）及通用容器标签透传不在本轮三目录最小修复范围内。
