# NSH-14 / NSH-3 P0-① 多列瀑布流可复用组件落地（R1）

- **状态**：`PARTIAL`（组件与独立 harness 通过，尚未接入真实页面、无 Flutter 4-Panel，不标 VERIFIED）
- **执行者**：worker（本机官方 CLI `run_command`）
- **调度约束**：`owner=supervisor`、`page=p7`，本轮未做任何 Gemini 网页操作、未切页、未代点、未提交、未改共享热点。

## 1. Flutter 真源核对

- `vendor/ptilo/flutter/lib/features/discover/ptilo_masonry_grid.dart`：`PtiloCardAspectMode`、`PtiloCardInfoStyle`、`PtiloFeedLayoutMode`、`computePtiloAspectRatio`、`computePtiloAspectRatioOrNull`、`computeAdaptiveColumnCount`、`PtiloSliverMasonryGrid(.adaptive)`。
- `flutter/packages/venire_design_system/lib/src/ui/venire_masonry_grid.dart`：`_kMasonryMinAspectRatio=0.60`、`_kMasonryMaxAspectRatio=1.25`、`_kMasonryLandscapeDamping=0.32`、`computeVenireMasonryAspectRatio`、`computeVenireAdaptiveColumnCount`。
- `vendor/ptilo/flutter/lib/features/discover/ptilo_social_feed_layout.dart`：`resolvePtiloGridSpacing`、`resolvePtiloWaterfallColumns`，按 `cards.cardMinWidthDp`/`cards.cardGridSpacingDp` 计算真实列数。
- `vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart`：默认 `cardMinWidthDp=210`（clamp 140..320）、`cardGridSpacingDp=12`（clamp 4..24）。
- `vendor/ptilo/flutter/lib/features/discover/ptilo_recommend_view.dart:843-962`：Home/Recommend 使用 `resolvePtiloWaterfallColumns` + `computePtiloAspectRatioOrNull` + `PtiloSliverMasonryGrid`。
- NSH 缺口：`nsh/packages/venire-ui/src/components/discover/ptilo_masonry_grid.gen.tsx` 仅 12 行空 `View` 桩。

## 2. 新增产物

- `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`（245 行，独立适配器，未改共享 barrel / `.gen.tsx` / 生成器）：
  - 枚举与算法：`computePtiloAspectRatio`、`computePtiloAspectRatioOrNull`、`computeAdaptiveColumnCount`、`resolvePtiloGridSpacing`、`resolvePtiloWaterfallColumns`、`normalizePtiloFeedLayoutMode`、`nextPtiloFeedLayoutMode`。
  - 布局：`distributePtiloMasonryColumns` 最短列贪心分桶（对应 `SliverMasonryGrid`），`PtiloMasonryGrid<T>` 渲染按列 flex，支持 `spacing`/`mainAxisSpacing`/`crossAxisSpacing`/`aspectMode`/`densityOffset`/`cardMinWidthDp`/`getItemSize`/`renderItem`。
- 独立 harness `nsh/migration/screenshots/group_p0_masonry/`：
  - `nsh.json`、`tsconfig.json`、`MasonryHarness.tsx`、`App.tsx`（桌面 1220）、`Mobile.tsx`（移动 625）、`Masonry.test.tsx`（4 项测试）。
  - `nsh/masonry_desktop.png` 2440×1956（5 列）、`nsh/masonry_mobile.png` 1250×1956（2 列），2× 输出，目视确认列宽、间距、不同宽高比与无行间空隙。

## 3. 实测命令与结果（官方 CLI `run_command`，glow-air）

```
cwd=/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_masonry
export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
nsh check --offline && nsh build --offline && nsh test --offline --target macos Masonry.test.tsx
```

- `exitCode=0`：`✓ No type errors in .`、`✓ Built App.tsx into .nsh/out (8.8 KB js, 19.0 KB bytecode, 4ms)`、`4 tests: 4 passed, 0 failed (1.1s)`。
- 回归：`nsh/workbench` 的 `nsh check --offline` exit 1，仅既存 `GlyphShowcase.test.tsx`/`GlyphShowcase.tsx` 类型错误（与本轮无关，未改）。

## 4. 剩余项（待 NSH-35 单一 owner 串行合入）

- 将 `PtiloMasonryGrid` 接入 `nsh/workbench/App.tsx` Home/Recommend（替换 `flex-row flex-wrap` 卡片网格）与 `FeedCardsShowcase.tsx`，传入 `freyaSharedStore.cardGridSpacingDp()` 与 `cardMinWidthDp`。
- 采集真实 Flutter 与 NSH 同尺寸同主题截图并运行 `nsh/migration/tools/compare_parity.py` 生成四联图，目标 `Match(<=12px) >= 95%`。
- 在 `backlog/tasks/nsh-14 - Home-Recommend-...md` 更新实现与验收状态；缺证据不标 VERIFIED。
