# V29-R208-HEL-BACKLOG-PROMOTE-PROPOSAL 回执

- **日期**: 2026-12-30 | **性质**: 纯只读晋级提案（基于 `20261230-r207_hel-backlog-ac-audit.md` 与最新 4-Panel 实证）
- **最小晋级结论**: 建议仅将 **2 项**（`NSH-11`、`NSH-40`）晋级 `VERIFIED`；其余 **5 项**暂缓晋级。

## 一、建议晋级 `VERIFIED`（2 项）

### 1. `NSH-11`（现状态: `Done` | AC: 3/3 `[x]`）
- **AC 逐条核验**:
  - `[x]` `#1` `VenireInteractiveSurface` 拆分无 `side` 的 `clipShape`（`de9ee5c9`），`ShapeDecoration` 单层绘制 `alpha=0.35`。
  - `[x]` `#2` `VenireBubbleInlineEntry` 关闭按钮热区对齐 `24×24`，`VenireSidebarWorkspaceBubbles` 标题底部对齐 `pb-[6px]`。
  - `[x]` `#3` 重采基线并刷新 4-Panel，双层边框 RGB 差完全归零（Dark `[107,110,114]` / Light `[159,161,166]`）。
- **实证文件与实测值**:
  - `nsh/migration/screenshots/group_b_bubbles_real/compare/sidebar_bubbles_real_vs_isolated_dark.png`: MAE `4.32` / Match `94.45%`
  - `nsh/migration/screenshots/group_b_bubbles_real/compare/sidebar_bubbles_real_vs_isolated_light.png`: MAE `4.30` / Match `95.55%`
  - 同目录 `floating_island_rail_dark_4panel.png` `97.53%`、`sidebar_bottom_sage_dark_4panel.png` `96.32%`、`ptilo_real_left_rail_4panel.png` `97.05%`
  - Handoffs: `20261227-2252_group-b-to-coordinator_nsh11-verified-and-nsh2-ready.md`、`20261228-2352_group-b-to-coordinator_v28-core-nsh11-surf-r19.md`、`20261228-0048_group-b-to-coordinator_nsh11-surface-full-r29.md`
- **仍需豁免 / 后续项**: `isolated_dark` 差 `0.55pp`（Skia vs CoreText 抗锯齿/圆角微差，需 coordinator 豁免）；同文件 `VenireSurfaceCard`（约 L104–L135）同款双描边需另开卡；R29 单测 `BubblesShowcase.test.tsx` 受宿主 `os error 17` 阻塞待复跑。

### 2. `NSH-40`（现状态: `In Progress` | AC: 3/3 `[x]`）
- **AC 逐条核验**:
  - `[x]` `#1` 按严重度输出跨页缺陷清单与 `文件:行号` 定位（`r1` → `r11` → `r14` → `r20`）。
  - `[x]` `#2` 518 文件清零：内联 `<svg>` 资产 `57→0`（仅 `ConnectedButtonGroup.tsx:86` 守卫）、JSX `numberOfLines` `8→0`、手写 `style.numberOfLines` `106→0`、`#6B8E42` `0`；R20 补齐 5 处 `accessibilityLabel`，`nsh check --offline` `exit 0`（`7138 ms`，`No type errors in .`）。
  - `[x]` `#3` 全部只追加 handoff 已落盘，未执行 `git commit`。
- **实证文件**: `20261228-2215_group-polish-audit-to-coordinator_nsh40-finalcheck-r14.md`、`20261228-1515_group-polish-audit-to-coordinator_v28-core-nsh40-polish-r20.md`、`20261228-1745_group-polish-audit-to-coordinator_v28-big-nsh40-a11y-sweep-r29.md`
- **仍需豁免项**: 3 个 `.gen.tsx`（`PtiloDetailMedia.gen.tsx:66`、`MeTinyBadge.gen.tsx:15`、`PtiloSearchArtistScopeBar.gen.tsx:25`）仍含 `style.numberOfLines`，归后续 codegen 豁免；`#5D7A44` 3 处仅留 `expressive_theme.tsx:50,92,137` 预设种子；`#ACD28B` 9 处位于 6 token + 2 sidebar 文件。无独立 4-Panel（非单组件视觉卡）。

## 二、暂缓晋级 / 维持现状（5 项）

| ID | 现状态 | AC | 最新 4-Panel 实证与 MAE / Match | 缺口与豁免条件 |
| --- | --- | --- | --- | --- |
| `NSH-2` | `In Progress` | 2/3 `[x]` | `dark_iso` `94.32%` / MAE `4.04`（差 `0.68pp`）；`light_iso` `95.37%` / MAE `4.16` | 旧基线双描边未重采 + `RealBubblesPopover.tsx` XPC 阻断未出图（`r205_hel-bubbles-testid-4panel.md`）；需重采或豁免 `0.68pp`。 |
| `NSH-8` | `Done` | 历史已过 | 旧基线 `ptilo_real_topbar_recommend_4panel.png`（2026-12-27） | 新 shim `RealTopBarShim.test.tsx` 为 `CODE_READY / XPC_BLOCKED`（`r205_hel-shim-topbar-nsh8.md`），未产出新 3 组 4-Panel。 |
| `NSH-66` | `In Progress` | 2/3 `[x]` | `masonry_desktop_4panel.png` MAE `85.73` / `10.9%`；`masonry_mobile_4panel.png` MAE `80.06` / `14.0%` | 非同构基线（`r207_hel-parity-p0-masonry.md`）；`nsh test` 受 `/Volumes/BOX` `._*` 竞态阻塞。 |
| `NSH-67` | `To Do` | 0/3 `[x]` | `detail_docked_light_4panel.png` MAE `27.50` / `61.2%`；`detail_center_light_4panel.png` MAE `49.89` / `51.2%` | 状态滞后；`r207_hel-detail-center-mae.md` 已修 scrim/阴影但沙箱阻断重截，待复跑并验互动闭环。 |
| `NSH-68` | `To Do` | 2/3 `[x]` | 无 keyframe filmstrip / `nsh check` 实证 | AC #3 受沙箱/IPC 阻塞；待宿主机跑通 check/unit 并补齐 filmstrip。 |

## 三、R208 新增诊断备注（不构成晋级依据）
- `20261230-r208_hel-parity-unified.md`: 4 组均为 NON-ISO 参考代理（Match `3.9%–25.8%`），缺同构全页 Flutter 基线。
- `20261230-r208_hel-parity-page-settings.md`: 9 组同构 4-Panel MAE `13.95–37.44` / Match `33.5%–73.2%`，缺桌面 Bento 布局且未达 95%。

## 四、合规核验
- **纯只读**: 未改 Backlog、源码、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`；未跑 `cargo` 或 `git commit`。
