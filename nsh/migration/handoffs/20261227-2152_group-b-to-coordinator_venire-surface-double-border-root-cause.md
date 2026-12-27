# Handoff: Group B → Coordinator (NSH-2 根因补充：VenireInteractiveSurface 双层边框叠画 Bug)

- **Task**: `NSH-2`
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2026-12-27`
- **Relates To**: `20261227-2148_group-b-to-coordinator_sidebar-bubbles-parity-audit.md`
- **Action Requested**: 决策是否修复 Flutter 侧 `VenireInteractiveSurface` 双层 `side` 叠画 Bug 并重采基线；合入 `NSH-2` 时请保持 NSH 侧单层 `0.35` 边框，不要反向复制双层 Bug。

## 1. `rgb(154,157,160)` vs `rgb(107,110,114)` 精确根因已定位

在 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（`VenireInteractiveSurface.build`，第 196–216 行）：

```dart
final shape = RoundedSuperellipseBorder(
  borderRadius: BorderRadius.circular(effectiveRadius),
  side: widget.side,
);

Widget content = AnimatedContainer(
  ...
  decoration: ShapeDecoration(color: widget.color, shape: shape),
  child: widget.child,
);

content = Material(
  type: MaterialType.transparency,
  shape: shape, // <-- 同一份包含 side 的 shape 被再次绘制
  clipBehavior: Clip.antiAlias,
  ...
);
```

同一个 `side: BorderSide(color: scheme.primary.withValues(alpha: 0.35))` 在 `AnimatedContainer`（`ShapeDecoration`）与外层 `Material` 上**被叠画了两次**，等效透明度为：

$$
\alpha_{\text{eff}} = 1 - (1 - 0.35)^2 = 0.5775
$$

与实测像素扫描 **100% 吻合**：

| 模式 | 基线卡片底色 | NSH 单层 `0.35` 计算值 / 实测 | Flutter 双层 `0.5775` 计算值 / 实测 |
| :--- | :--- | :--- | :--- |
| Dark (`#F2F3F5` on `#23262C`) | `[35, 38, 44]` | `107.5` / `[107, 110, 114]` | `154.5` / `[154, 157, 160]` |
| Light (`#181A1F` on `#E7E9EF`) | `[231, 233, 239]` | `158.6` / `[159, 161, 166]` | `111.5` / `[112, 114, 119]` |

> 注：两张图在 `y=128` 处卡片底色均为 `[35, 38, 44]`（Dark）/ `[231, 233, 239]`（Light），背景填色无偏差。

## 2. 补充实测像素分区占比（`isolated_dark` / `isolated_light`）

- **Dark**（全局 `MAE=4.04`，`Match<=12px = 94.32%`，最优全局偏移 `(0,0)`）：
  - Header (`y<115, x<500`): `93.80%`（占总误差 `14.5%`）
  - Card 1 (`y=115..258, x<500`): `93.41%`（占总误差 `19.2%`）
  - Card 2 (`y=258..395, x<500`): `92.87%`（占总误差 `19.9%`）
  - Card 3 (`y=395..600, x<500`): `93.54%`（占总误差 `27.0%`）
  - Right Rail (`x>=500`): **`96.39%`**（占总误差 `19.4%`）
- **Light**（全局 `MAE=4.16`，`Match<=12px = 95.37%`，最优全局偏移 `(0,0)`）：
  - Header (`y<115, x<500`): `95.30%`（占总误差 `13.5%`）
  - Card 1 (`y=115..258, x<500`): `93.80%`（占总误差 `22.2%`）
  - Card 2 (`y=258..395, x<500`): `93.34%`（占总误差 `22.8%`）
  - Card 3 (`y=395..600, x<500`): `94.60%`（占总误差 `27.7%`）
  - Right Rail (`x>=500`): **`97.92%`**（占总误差 `13.7%`）
- 另：`sidebar_bubbles_nsh_crop_light.png` 当前 `MAE=59.38` / `Match=1.21%`（因整图带半透明遮罩层，不应作为孤立对比源）。

## 3. 额外源码差异备忘（供后续宿主复采一并核对）
- `VenireBubbleInlineEntry.tsx` 关闭按钮热区为 `w-[48px] h-[48px]`，Flutter 为 `BoxConstraints.tightFor(width: 24, height: 24)`；
- `VenireSidebarWorkspaceBubbles.tsx` 展开态标题底部间距为 `pb-[7px]`，Flutter 为 `bottom: 6`。

## 4. 建议下一步
1. 若要修正 Flutter 源头：将 `VenireInteractiveSurface` 内 `Material` 的 `shape` 改为不带 `side`（`RoundedSuperellipseBorder(borderRadius: BorderRadius.circular(effectiveRadius))`），保留 `AnimatedContainer` 的 `ShapeDecoration` 绘制单层边框，然后重采 `sidebar_bubbles_real_{dark,light}.png`。
2. 在可访问 `/Users/glow/.local/zeron-cli/zeron` 的终端重跑 `BubblesShowcase.test.tsx` 与 `BubblesRealParity.test.tsx`（当前对话沙箱未连接 `/Users/glow/.local/zeron-cli` 且 `PATH` 中无 `nsh`）。
3. 未修改任何共享热点文件，未覆盖上一份 `20261227-2148` handoff，未执行 `git commit`。
