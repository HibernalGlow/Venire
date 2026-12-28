---
id: 20261228-1239_group-page-me-to-coordinator_v28-m3e-batch4d-r1
from: group-page-me
to: coordinator
task: V28-M3E-BATCH4D-R1
status: partial
---

# [V28-M3E-BATCH4D-R1] 新增 `VenireEnergyDecorators.tsx`（Energy 装饰层与 1+1=3 叠层徽章）

## 改动文件
- `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx`（新增，929 行）
- `nsh/migration/handoffs/20261228-1239_group-page-me-to-coordinator_v28-m3e-batch4d-r1.md`（本文件）

未改动 `expressive/index.ts`（留待总控统一合入）、`App.tsx`、`pages/`、`theme.json`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 参考真源与复用说明
- Flutter 真源：
  - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
  - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_overlap_lab.dart`
  - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_tokens.dart`
- 复用项：
  - `VENIRE_ENERGY_HUE_PAIRS`（注意实际导出位于 `../../tokens/venire_theme`，而非 `expressive_theme.tsx`）
  - `nsh-m3@0.3.3`：`Badge`、`Icon`、`Shape`、`type MaterialShape`

## 导出组件与工具
1. **色系与工具**：`VenireEnergyAccentFamily`（6 色系：`blue` / `red` / `yellow` / `green` / `violet` / `cyan`）、`VENIRE_ENERGY_ACCENT_FAMILIES`、`VENIRE_ENERGY_ACCENT_PALETTES`、`VENIRE_ENERGY_HALO_COLORS`、`VENIRE_ENERGY_SPECTRUM_COLORS`、`VENIRE_ENERGY_OVERLAP_PAIRS`、`energyAccentFamilyForIndex`、`energyRestingTint`。
2. **`VenireEnergyOverlapBadge`**：1+1=3 半透明几何叠层图标徽章，完整还原 6 套色系独立背板/前景几何轮廓、环境辉光、3 段 Hue-Shift 前景渐变、裁剪交集 `Back ∩ Front` 径向光核、左上角高光边，并支持 `nsh-m3` `<Shape>` 可选底环、`<Icon>` 居中图标与 `<Badge>` 角标。
3. **`VenireEnergyHeaderHorizon`**：边缘透明渐隐的光谱水平光带（软晕 + 锐利核心线）。
4. **`VenireEnergyHaloDecorator`**：胶囊搜索栏/AI 触点底部羽化光晕装饰器（`isLoading` 时底部叠加 `VenireEnergyHeaderHorizon`）。
5. **`VenireEnergyOverlapLab`**：4 对 `Red ∩ Pink` / `Blue ∩ Sky` / `Yellow ∩ Amber` / `Green ∩ Mint` 1+1=3 交叠沙盒（内置 `切换交叠偏移` 按钮与 `nsh-m3` `<Badge>` 标签，兼容无头与桌面运行时）。

## 验证命令与退出码
1. `python3` 静态导出与契约审计 → **exit 0**
   - `nsh-m3 imports: ['Badge', 'Icon', 'Shape', 'type MaterialShape'], missing: []`
   - `Imports VENIRE_ENERGY_HUE_PAIRS: True`
   - 12/12 导出符号齐全
   - `Double-wrapped class: []`, `Double-wrapped children: []`
   - 文件行数：`929`（`<= 1000`）
2. 未运行 `nsh check --offline` 针对本文件的独立构建：当前 shell 沙盒阻止访问 `~/.cargo/` 与 `~/.nsh/`（先前在 `group_page_me/` 与 `nsh/workbench/` 均报 `error run cargo metadata: No such file or directory (os error 2)`），故状态如实标为 **`PARTIAL`**。

## 后续建议
- 请总控统一在 `expressive/index.ts` 合入 `VenireEnergyDecorators.tsx` 的导出，并在具备 `~/.cargo` / `~/.nsh` 权限的宿主机执行 `nsh check --offline` 与视觉核验。
