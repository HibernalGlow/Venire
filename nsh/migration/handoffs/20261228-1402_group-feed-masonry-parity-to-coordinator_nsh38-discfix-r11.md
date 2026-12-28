# NSH-38 Discover Fix R11 — 发现页最小几何/间距/排版对齐修复（group-feed-masonry-parity）

- 时间：2026-12-28 14:02
- 关联任务：`backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（维持 `PARTIAL`，待宿主实图复核）
- 依据：`nsh/migration/handoffs/20261228-1352_group-feed-masonry-parity-to-coordinator_nsh38-discover-r10.md`

## 1. 改动文件（仅修改 1 个业务文件）

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`（保持 `nsh-m3@0.3.3` 与 Batch 2 `VenireCoverTintedBentoCard` 复用，应用 9 处最小几何/间距/排版微调）：

| 区域 | 修改项 | 修改前 | 修改后 | 对齐目标 |
| --- | --- | --- | --- | --- |
| `DiscoverArtworkHeroTile` | 底部遮罩内边距 | `paddingTop: 22, paddingBottom: 10` | `paddingTop: 24, paddingBottom: 12` | 改善标题与画师名对比留白 |
| `DiscoverHotTagsShelf` | 标签拼贴卡宽度 | `compact ? 112 : 120` | `compact ? 116 : 132` | 对齐 Flutter 桌面 ~4.5 张宽卡视觉比例 |
| `DiscoverHotTagsShelf` | 标签拼贴图高度 | `compact ? 74 : 96` | `compact ? 88 : 112` | 对齐 Flutter 拼贴卡纵横比 |
| `DiscoverLatestPulseStrip` | 容器高度 `stripH` | `compact ? 176 : 196` | `compact ? 186 : 216` | 对齐 Flutter 深青脉冲条纵向占比 |
| `DiscoverLatestPulseStrip` | 竖卡宽度 `cardW` | `compact ? 128 : 138` | `compact ? 132 : 148` | 对齐 Flutter 竖卡视觉尺寸 |
| `DiscoverMonthlyCuratedBento` | 标题字号 | `fontSize: 17` | `fontSize: 18` | 对齐 Flutter 区块主标题层级 |
| `DiscoverPixivisionShelf` | 封面高度比例 | `isHero ? 0.62 : 0.42` | `isHero ? 0.65 : 0.44` | 对齐 Flutter 特辑大图竖向视觉占比 |
| 桌面 Row 1 `DiscoverHottestHeroBento` | 区块高度 | `height={364}` | `height={420}` | 对齐 Flutter `1920×1209` 首屏折叠线 |
| 桌面 Row 2 `DiscoverMonthlyCuratedBento` & `DiscoverPixivisionShelf` | 区块高度 | `height={320}` | `height={380}` | 对齐 Flutter Row 2 高度，避免过早露出 Row 3 |

## 2. 验证命令与退出码

- **通过 Zeron CLI（`glow-air`）运行 `nsh check --offline`**（`cwd: /Users/glow/Base/Code/Freya/Venire/nsh/workbench`）：
  - `exitCode`: **`0`**（耗时 `8719 ms`）
  - `✓ Checked venire-ptilo-native (2.2s)`
  - `✓ Checked venire-skwir-native (3.7s)`
  - `✓ Checked venire-wulfperl-native (1.1s)`
  - `✓ No type errors in .`

## 3. 阻塞与后续建议

- 本轮仅修改 `PtiloDiscoverPage.tsx`，未重跑 `group_page_discover` 实图截图；旧的 `discover_mobile.png` 双列布局问题仍需在宿主/Harness 按 `viewportWidth < 760` 重新采图复核（以及 `NavigationRail` / 底部导航壳层到位后重跑 `compare_parity.py`）。
- 注：本地非 Zeron 沙箱 shell 的 `PATH` 缺少 `cargo` 并在回退时混入 nightly `RUSTFLAGS`，已通过 Zeron CLI（`glow-air`）完整跑通 `nsh check --offline`。

## 4. 边界确认

- **仅修改**：`nsh/workbench/pages/PtiloDiscoverPage.tsx`
- **新增 handoff**：`nsh/migration/handoffs/20261228-1402_group-feed-masonry-parity-to-coordinator_nsh38-discfix-r11.md`
- **未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`
- **未执行**：`git commit`
