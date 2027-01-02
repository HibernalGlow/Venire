# Handoff: [V29-R244BF-HEL-IMP-NSH40] 跨页小细节缺陷巡检与修复（NSH-40）

- **状态**: `PARTIAL`（多文件代码修复、静态审计与基线四联对照图已落地；因当前沙箱拦截 `paseo`、`nsh`、`rustup` 及 Zeron IPC，未能现场重跑 `nsh test` / `cargo test` 并重新采样修复后的 NSH 实机截图）
- **任务卡**: `backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`
- **接续基线**: `nsh/migration/handoffs/20270101-2055_hel-to-coordinator_v29-r244e-hel-imp-nsh40.md`
- **磁盘状态**: `/System/Volumes/Data` `423Gi / 460Gi Used, 4.3Gi Avail (99%)`（未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`）
- **共享热点**: 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.lock`、`nsh/migration/ledger/`、`vendor/`、`flutter/`

## 1. 本轮实际代码改动（4 个 `venire-ui` 文件，共 `+69 / -14` 行）

| 文件 | 行数 | 修复内容 |
| --- | ---: | --- |
| `nsh/packages/venire-ui/src/components/discover/ptilo_discover_shelf_list.tsx` | 541 | `Tree__DiscoverArtworkHeroTile_build` 标题与副标题 `<Text>` 补齐 `numberOfLines: 1, flexShrink: 1, minWidth: 0`；`Tree__DiscoverHottestSkeleton_build` 与 `Tree__DiscoverMonthlySkeleton_build` 圆角骨架块补齐 `borderCurve: "continuous"`；`Tree__DiscoverShelfPlaceholderCard_build` `<Card>` 补齐 `borderCurve: "continuous"`；`Tree__DiscoverMonthlyCuratedBento_build`「本月收藏精选」标题及其父容器补齐 `minWidth: 0` / `numberOfLines: 1, flexShrink: 1` |
| `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx` | 253 | `zh` 与 `jp` 两个 `<Text>` 补齐 `flexShrink: 1, minWidth: 0`（配合原有 `numberOfLines: 1, textOverflow: "ellipsis"` 防止窄宽下溢出） |
| `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx` | 126 | `name` 与 `@account` 两个 `<Text>` 补齐 `flexShrink: 1, minWidth: 0` |
| `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage.tsx` | 996 | `HeroWorkspaceCard` 与 `FeaturedCompanionCard` 容器补齐 `borderCurve: "continuous"`；`HeroWorkspaceCard` 标题补齐 `numberOfLines: 1, flexShrink: 1, minWidth: 0, textOverflow: "ellipsis"`、副标题补齐 `numberOfLines: 2, minWidth: 0, textOverflow: "ellipsis"`；`FeaturedCompanionCard`（`prominent` 与紧凑态）标题/副标题补齐 `numberOfLines: 1, flexShrink: 1, minWidth: 0, textOverflow: "ellipsis"`，标题行容器补齐 `min-w-0` |

## 2. 静态审计结果（exit code `0`）

- `<svg` 手写内联检查：4 个文件均为 `0`
- `borderCurve: "continuous"`：`ptilo_discover_shelf_list.tsx:9`、`PtiloTrendingTagCard.tsx:2`、`PtiloShaftTrendingArtistCard.tsx:1`、`VenireWorkspaceSwitcherStage.tsx:2`
- `numberOfLines:`：`ptilo_discover_shelf_list.tsx:3`、`PtiloTrendingTagCard.tsx:2`、`PtiloShaftTrendingArtistCard.tsx:2`、`VenireWorkspaceSwitcherStage.tsx:6`
- 单文件行数上限（`<= 1000`）：4 个文件均符合（最高 `VenireWorkspaceSwitcherStage.tsx` 996 行）

## 3. 四联对照图实测结果（exit code `0`）

使用托管 `python3` 执行 `nsh/migration/tools/compare_parity.py`（当前环境默认 `PATH` 无 `uv`，`/opt/homebrew/bin/python3` 无 `PIL`，托管 `python3` 自带 `PIL`），输出至独立目录 `nsh/migration/screenshots/r244bf_hel_nsh40/compare/`。

**重要说明**：以下对照图使用的是既有 R244E NSH 实机截图（`r244e_hel_nsh40/nsh/*.png`）对比 Flutter 原版最新基线（`flutter_latest/ptilo/`），**不是**本轮 4 文件修复后的新采样，因此数值与 R244E 基线完全一致：

| 对照图 | MAE | Match (`<=12`) |
| --- | ---: | ---: |
| `nsh/migration/screenshots/r244bf_hel_nsh40/compare/desktop_dark_vs_search_filter.png` | `19.83` | `55.8%` |
| `nsh/migration/screenshots/r244bf_hel_nsh40/compare/desktop_dark_vs_detail_center.png` | `28.07` | `26.6%` |
| `nsh/migration/screenshots/r244bf_hel_nsh40/compare/desktop_dark_vs_tab_me.png` | `33.89` | `47.2%` |
| `nsh/migration/screenshots/r244bf_hel_nsh40/compare/mobile_dark_vs_detail_ranking.png` | `30.42` | `40.4%` |

## 4. 未验证项与环境阻塞

以下检查在当前 `client:run_command` 沙箱中无法完成，需在未沙箱化的 Paseo 终端或 Zeron IPC 恢复后补跑：

1. `nsh test --target macos --offline`：`/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`；`build/nsh/nsh-latest/bin/nsh`（`0.11.1`）存在版本不匹配（`nsh-m3` 要求 `0.12.0`）且触发 Seatbelt `IORegisterForSystemPower` / `hiservices-xpcservice` 错误。
2. `paseo` CLI：`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` 返回 `Operation not permitted`。
3. `cargo test`：`RUSTUP_HOME=/Users/glow/.rustup` 报 `File exists (os error 17)`。
4. Zeron IPC：`zeron status` 显示引擎运行中，但 `127.0.0.1:27654` 未监听。
5. 修复后 4 文件的 NSH 实机新截图与 `compare_parity.py` 复测（目标 `Match >= 95%`，同时需补齐发现页/热门标签/画师榜/工作区切换器的对应同屏基准）。

## 5. 后续在未沙箱化 Paseo 终端的补验命令

```bash
cd /Users/glow/Base/Code/Freya/Venire
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/Nsh40R244ePolishParity.test.tsx
# 采样新截图到 nsh/migration/screenshots/r244bf_hel_nsh40/nsh/ 后复跑：
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-filter.png \
  nsh/migration/screenshots/r244bf_hel_nsh40/nsh/desktop_dark_1280x800.png \
  nsh/migration/screenshots/r244bf_hel_nsh40/compare/desktop_dark_vs_search_filter.png \
  "NSH-40 R244BF Search Filter"
```
