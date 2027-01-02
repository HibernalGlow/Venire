# Handoff: [V29-R244BF-HEL-IMP-NSH38] 信息流与瀑布流 EnergyUI 封面染色修复（F7）与 R244BF 隔离四联图实测

- **Task ID**: `V29-R244BF-HEL-IMP-NSH38` (`NSH-38`)
- **From**: `hel`
- **To**: `coordinator`
- **Timestamp (UTC)**: `2027-01-02T11:52:23Z`
- **Status**: `PARTIAL`（多文件修复 F7、单测补齐与 4 组隔离四联图已实跑；受沙箱拦截 `nsh 0.12.0`/`cargo`、Zeron IPC 未监听及磁盘仅 `4.5Gi`（99%）限制，未完成修改后的真实 `nsh-macos-host` 重采与 `nsh test` 执行，且既有基线四联图未达 `95%` 门禁，严禁标为 `VERIFIED`）

## 1. 本轮实际代码改动（零共享热点冲突）

对照 `r243a` 静态盘点清单 **F7**（Energy 模式下 `deriveCoverTintedSurface` 蓝色残留）完成闭环修复：

1. **`nsh/packages/venire-ui/src/components/expressive/VenireSurfaceTint.tsx`**（`383` 行）
   - `DeriveCoverTintedSurfaceInput` 新增可选字段 `readonly isEnergy?: boolean;`。
   - `deriveCoverTintedSurface` 在 `input.isEnergy === true` 时直接跳过 `tonalSpot` 色相混合，返回基于 `baseScheme` 的纯中性灰度表面、边框、对比度校验文字及 `rankBadgeBackground`（`surfaceContainerHighest`）色板，彻底消除 EnergyUI 封面染色蓝色残留。
2. **`nsh/packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard.tsx`**（`256` 行）
   - 调用 `deriveCoverTintedSurface(...)` 时透传 `isEnergy: t.isEnergy`（直接复用 `VenireThemeState.isEnergy`）。
   - 静态检查 `grep -nE "class=\{\(\)=>|\{\(\)=>"` 返回 `none`（无双层包裹 JSX 信号）。
3. **`nsh/workbench/FeedCardsShowcase.test.tsx`**（新增 `deriveCoverTintedSurface skips cover hue mixing in EnergyUI (F7)` 单测）
   - 校验 `isEnergy: true` + `coverSeed: "#3186FF"` 时返回 `surfaceContainerLow` / `surfaceContainerHighest` 中性灰度色板；`isEnergy: false` 保留 Expressive 封面色相染色。

> 未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 2. 本轮实跑环境与四联图实测（独立目录）

- **磁盘实测 (`df -h /Users/glow`)**：
  ```
  /dev/disk3s5   460Gi   423Gi   4.5Gi    99%    7.3M   47M   13%   /System/Volumes/Data
  ```
  严格遵守红线：未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 或其他大目录。
- **Zeron 状态**：`Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654`。
- **四联对照图（`nsh/migration/screenshots/r244bf_hel_nsh38_feed_masonry/compare/`，`python3 nsh/migration/tools/compare_parity.py`，全部退出码 `0`）**：

| 对比组 | Flutter 基线 | NSH 原图 | 四联图路径 | `MAE` | `Match(<=12)` |
| --- | --- | --- | --- | ---: | ---: |
| Recommend 桌面暗色 | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_desktop_dark.png` | `r244bf_recommend_desktop_dark_4panel.png` | **`62.59`** | **`22.7%`** |
| Recommend 移动暗色 | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_mobile_dark.png` | `r244bf_recommend_mobile_dark_4panel.png` | **`68.39`** | **`25.4%`** |
| Following 桌面暗色 | `flutter_latest/ptilo/desktop/tab-following.png` | `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `r244bf_following_desktop_dark_4panel.png` | **`72.12`** | **`16.9%`** |
| Discover 桌面暗色 | `flutter_latest/ptilo/desktop/tab-discover.png` | `r54_neon_nsh38_parity_pass/raw/discover_desktop_dark.png` | `r244bf_discover_desktop_dark_4panel.png` | **`81.00`** | **`11.8%`** |

## 3. 仍待统筹的缺口与非沙箱待执行命令

- **未闭环项**：
  - **F6**（共享主题 `venire_theme_provider.tsx`）：`VenireResolvedColors` 仍未导出 `errorContainer` / `onErrorContainer`（待 `coordinator` 统一补齐后，移除 `PtiloOverlayArtworkCard.tsx:322` 的 `hexWithAlpha(colors().error, 0.85)` 临时近似与 `PtiloArtworkBadgeRow.tsx` 的 `R-18` 回退）。
  - **F1/F2/F3/F4/F8**：需在磁盘释放至 `>=10Gi` 且具备 WindowServer 的非沙箱环境重采同素材双端原图（修复 Recommend 移动端顶栏半行垂直偏移、补齐底部悬浮导航栏、替换 Following/Discover `r54` 历史图）。
  - **环境阻断**：本沙箱内 `/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`，`cargo` 为 `command not found`。
- **磁盘释放后建议复跑命令**：
  ```bash
  export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
  /Users/glow/.local/bin/nsh test --target macos --offline nsh/workbench/FeedCardsShowcase.test.tsx
  ```
