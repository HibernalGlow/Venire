# V29-R174-HEL-CHROME-ENG 顶栏与能量装饰闭环包回执

- **日期**：2026-12-30（本地 2026-12-29T21:14）
- **范围**：`chrome/`（4 文件）+ `energy/`（1 文件），共 5 文件第二轮深度闭环打磨
- **工具约束**：仅使用 `view_file` / `replace_file_content` / `write_to_file`；零编译/零测试/零提交，待宿主机 AGY 统一兜底；未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`

## 逐文件改动摘要

### 1. `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
- **无障碍**：
  - 溢出菜单 `<View>` 补齐 `accessibilityLabel="更多操作菜单"`。
  - 纵向回退 `<Button>` 与横向 `<ButtonGroupItem>` 统一补齐状态化 `accessibilityLabel`（含 `，已选中` / `，已禁用`，缺失 `tooltip`/`label` 时回退 `item.id`）。
  - 纵向/横向溢出触发按钮补齐展开态 `accessibilityLabel`（`更多，已展开` / `更多，已收起`）。
- **窄宽防裁切**：
  - 溢出菜单容器加 `maxWidth: "100%"`，文本加 `flexShrink: 1, minWidth: 0`。
  - 横向组外层 `<View>` 加 `minWidth: 0`，`equalWidth` 项加 `minWidth: 0`。
- **色值**：已全部引用 `VENIRE_EXPRESSIVE_SURFACES` 动态语义色，无硬编码 Hex。

### 2. `nsh/packages/venire-ui/src/components/chrome/VenireEnergyHeaderHorizon.tsx`
- 纯单行重导出 `export * from "../energy/VenireEnergyHeaderHorizon";`。
- 核验源实现 `energy/VenireEnergyHeaderHorizon.tsx`：已使用 `VENIRE_ENERGY_SPECTRUM` + `hexToRgba` + `role="none"` / `accessibilityLabel=""` + `useVenireMotion` 降级，无需修改。

### 3. `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
- **色值去硬编码**：`VenireFullscreenWorkspaceSegments` 中 `cx.shadowColor = "rgba(0,0,0,0.38)"` 替换为 `hexToRgba(VENIRE_EXPRESSIVE_SURFACES.light.onSurface, 0.38)`。
- **消除 ID 泄漏 & 补齐无障碍**：
  - 工作区段 `accessibilityLabel` 从 `item.id` 改为 `item.title || item.id`，并补齐 `accessibilityState={{ selected: isSelected() }}`（对象字面量，非箭头函数）。
  - `VenireSegmentedBar` 外层补齐 `accessibilityLabel="分段切换栏"`，分段项 `<View>` 补齐 `accessibilityState={{ selected: isSelected() }}`。
- **空态守卫与防裁切**：
  - `props.options.length === 0` 时直接返回 `null`。
  - 外层与分段项加 `flexShrink: 0`（保持 Canvas 坐标与点击热区对齐），外层加 `maxWidth: "100%", overflow: "hidden"`，标签 `<Text>` 加 `flexShrink: 1, minWidth: 0`。

### 4. `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`
- **窄宽防裁切**：
  - 合并桌面行与双行/移动端标题 `<Text>` 补齐 `minWidth: 0`。
  - 合并桌面行居中分段容器及双行 Row 2 容器补齐 `overflow: "hidden"`。
- **核验**：已全部使用 `resolveChromePalette` 动态语义色，无硬编码 Hex；操作按钮/溢出菜单/气泡槽位均已有中文无障碍状态文案。

### 5. `nsh/packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx`
- **无障碍与加载提示**：
  - 装饰性底层光晕 `<View>` 补齐 `role="none"` 与 `accessibilityLabel=""`。
  - 底部加载光带 `VenireEnergyHeaderHorizon` 补齐 `accessibilityLabel="正在加载"`。
- **窄宽防溢出**：根容器与加载光带绝对定位容器补齐 `minWidth: 0`。
- **核验**：已全部使用 `VENIRE_ENERGY_HALO_DARK`/`LIGHT` + `scaleRgbaAlpha`，无硬编码 Hex。

## TSC 硬规自检
- 无箭头函数式 `style` / `accessibilityLabel` / `accessibilityState`。
- 无 `numberOfLines` 或 `accessibilityRole`。
- 未引入未定义色值 token（`VENIRE_EXPRESSIVE_SURFACES.light.onSurface` 已核验 `venire_theme.ts`）。

## 遗留 / 宿主机 AGY 待办
- 统一运行 NSH `tsc` / 构建 / 单测与提交。
