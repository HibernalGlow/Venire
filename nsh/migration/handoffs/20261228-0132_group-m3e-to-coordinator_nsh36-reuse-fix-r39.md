# Handoff: 【V28-IMPL-NSH36-REUSE-FIX-R39】`expressive/` 手搓按钮替换为 `nsh-m3@0.3.3` 原语

- **Date**: 2026-12-28 01:32 -08:00
- **Task**: `NSH-36`（依据 R38 差距清单实施无破坏原语替换，保持全部公开导出不变）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. 实际代码改动

### `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx`
- 核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 中 `ButtonProps` / `ButtonVariant` / `ButtonSize` 签名后，新增导入 `Button`（此前 `expressive/` 目录中 `Button` 直接引用数为 `0`）。
- 将 `VenireEnergyOverlapLab` 内的手搓 `<View role="button"> + <Text>` 药丸按钮（原第 875–896 行，含 4 处硬编码 hex `#23262C` / `#E7E9EF` / `#F2F3F5` / `#181A1F`）替换为官方 `nsh-m3@0.3.3` 原语：
  ```tsx
  <Button
    variant="tonal"
    size="extraSmall"
    shape="round"
    label="切换交叠偏移"
    accessibilityLabel="切换交叠偏移"
    testID="venire_energy_overlap_lab_step"
    onPress={() => shiftStep.update((n) => (n + 1) % OFFSETS.length)}
  />
  ```
- **收益**：消除 4 处硬编码 hex、复用 `nsh-m3` 原生状态反馈/焦点环/主题 token，文件行数从 `933` 行降至 **920 行**（距 1000 行上限余量更宽）。
- **未替换项说明（保持最小安全边界）**：其余 `role="button"` 命中（`VenireControlDial` 径向节点、`VenireMetaphorSegmentedSlider` 刻度文本标签、`VenireNonModalSideDrawer` 背景点击遮罩、`VenireSwipeToggleCapsule` 可拖拽胶囊、`VenireTactileDockCluster` 缩略图热区）均属非标准矩形按钮的复合交互容器，强行替换会破坏几何/拖拽/遮罩语义，故保留原薄适配实现。

### `nsh/workbench/ExpressiveShowcase.test.tsx`
- 追加 `R39 reuse fix: VenireEnergyOverlapLab step control preserves interaction & accessible name` 冒烟断言，文件增至 **683 行**。

## 2. 校验结果
- `VenireEnergyDecorators.tsx`：920 行，括号平衡 `(0, 0, 0)`，公开导出数量与名称保持完全不变。
- `ExpressiveShowcase.test.tsx`：683 行，括号平衡 `(0, 0, 0)`。
- 延续沙盒限制，宿主机侧补跑 `nsh check` / `nsh test` 时请一并验证 `VenireEnergyOverlapLab` 的 `<Button variant="tonal" size="extraSmall" shape="round" />` 视觉与交互表现。
