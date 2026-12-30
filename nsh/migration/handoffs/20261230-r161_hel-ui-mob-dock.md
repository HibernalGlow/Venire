# V29-R161-HEL-UI-MOB-DOCK 回执

- **时间**: 2026-12-29T18:19-08:00
- **范围**: `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`
- **目标**: 补齐 Dock Tab/工作区动作按钮无障碍状态，消除静态默认强调色阻断浅/深色切换，保持 `mobileDockLayout` 与原有 props/export 契约不变。

## 改动摘要
1. **无障碍属性补齐**：
   - Dock Tab 按钮新增 `accessibilityState={{ selected: active(), disabled: false }}`（保留既有 `role="button"` 与 `accessibilityLabel={dest.label}`）。
   - 工作区切换 Orb 按钮更新 `accessibilityLabel={`切换工作区（当前 ${orbShort()}）`}` 并补齐 `accessibilityState={{ selected: false, disabled: false }}`。
2. **浅/深色动态色值修复**：
   - 将原静态 `defaultOrbAccent = VENIRE_ENERGY_FAMILIES.blue.topColor` 改为响应式 `() => (props.isDark() ? FAMILY_ACCENT.blue.dark : FAMILY_ACCENT.blue.light)`，避免深色模式下回退到浅色强调色。
   - 提取共享响应式 `orbShort()` 与 `orbAccent()` getter，供 `Canvas` 描边/填充、文本颜色与无障碍标签统一复用；经核查组件内其余背景/边框/前景/光晕色值均已随 `props.isDark()` 动态切换，无其它阻断色值。
3. **契约与约束校验**：
   - 完整保留 `mobileDockLayout` 全部导入/再导出与 `resolveMobileDockBottomOffset` 安全区计算。
   - 未修改任何 props、export 签名或新增未核实导入。
   - 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。

## 验证说明
- 本轮未调用 `run_command`/`grep_search`/`list_dir`；类型检查、构建、视觉验收与提交由宿主机 AGY 兜底。
