# [V29-R243B-HEL-VERIFY-NSH3] NSH-3 Group-D PtiloFeedCards 只读基线盘点与可派发验收清单

- **任务唯一标记**: `V29-R243B-HEL-VERIFY-NSH3`
- **任务卡**: `NSH-3` — `[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比`
- **卡片元数据**: `status: In Progress` | `assignee: @group-d` | `ordinal: 3000` | `dependencies: []` | `priority: high` | `labels: [group-d, needs-real-baseline, blocked]`
- **台账状态（`nsh/migration/ledger/ptilo_batch1_ledger.md`）**: `Group D` → **`NEEDS_REAL_BASELINE`**（禁止标为 `VERIFIED`）
- **本轮性质**: **严格只读盘点**（本机可用磁盘 `4.9Gi < 5Gi`，严禁 Cargo/nsh 构建与截图采样；未改任何源码、任务卡、台账、热点文件或 `vendor/`，未触碰 Telegram / 远程浏览器 / Quill，未执行 `git commit`）
- **本轮唯一新增文件**: `nsh/migration/handoffs/20270101-1828_group-d-to-coordinator_v29-r243b-hel-verify-nsh3-inventory.md`

---

## 1. 环境与只读约束核实

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘剩余空间 | `df -h /` | `0` | `/dev/disk3s1s1` 总计 `460Gi`，已用 `13Gi`，**可用 `4.9Gi`**（使用率 `73%`）；触发 `<5Gi` 禁令，本轮未执行任何构建/采样 |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；**`IPC: not listening on 127.0.0.1:27654`** |
| Git 工作区状态 | `git status --short -- nsh/packages/venire-ui/src/components/cards/ backlog/tasks/nsh-3* nsh/migration/screenshots/group_d_cards_real/ nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/` | `0` | 输出为空（上述 scoped 路径无未提交改动） |
| 工具链版本漂移（引自 `r241i_hel_nsh3_feed_cards/wb_check.log`） | 只读查看日志 | — | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |

---

## 2. 现有基线截图、NSH 截图与四联图全量核验（像素尺寸与大小实测）

通过只读 Python PNG Header 校验（`python3` 解析 IHDR，`exit 0`）核实全部关键文件存在性与尺寸：

### 2.1 Flutter 基线图
| 文件路径 | 像素尺寸 | 字节数 | 来源与可比性定性 |
| --- | --- | ---: | --- |
| `nsh/migration/screenshots/flutter_latest/ptilo_feed_cards_dark.png` | `840×840` | `142149` | 旧版 **Google Blue** 配色历史基线（2026-12-27 14:49），非 `ptiloSage` 同配色真实基线 |
| `nsh/migration/screenshots/flutter_latest/ptilo_feed_cards_light.png` | `840×840` | `146774` | 旧版 **Google Blue** 配色历史基线（2026-12-27 14:49），底色纯白 `#FFFFFF` |
| `nsh/migration/screenshots/flutter_latest/ptilo_feed_cards_motion_t{0,40,80,120,160,200,240}.png` | `840×840` | `117K–139K` | 历史动效关键帧（共 7 帧，2026-12-27 14:49） |
| `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png` | `1920×1209` | `2317522` | 实机整页桌面推荐页基线（含侧栏/顶栏/榜单/瀑布流，与孤立卡 harness 不可直接混比） |
| `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png` | `585×1209` | `642704` | 实机整页移动推荐页基线（同上，整页 vs 孤立卡不可直接验收） |
| `nsh/migration/screenshots/group_d_cards_real/flutter/real_artwork_card_single.png` | `332×466` | `194059` | 单卡裁片（尺寸与 `840×840` 不一致，不可直接做 4-Panel 验收） |
| `nsh/migration/screenshots/group_d_cards_real/flutter/real_artwork_card_multipage.png` | `332×344` | `133904` | 多页卡裁片（同上） |
| `nsh/migration/screenshots/group_d_cards_real/flutter/real_ranking_strip_1_3.png` | `582×280` | `189969` | 1–3 名榜单条裁片（同上） |

> **关键缺口**：`nsh/migration/screenshots/group_d_cards_real/flutter/` 内仍**缺失**同尺寸（`840×840`）且使用当前 `ptiloSage` 主题的真实 `import 'package:ptilo/features/discover/ptilo_feed_cards.dart'` Flutter 孤立卡片基线。

### 2.2 NSH 实测截图与历史四联图
| 目录 / 文件路径 | 像素尺寸 | 字节数 | 定性与说明 |
| --- | --- | ---: | --- |
| `group_d_cards_real/nsh/ptilo_feed_cards_dark.png` | `840×840` | `243386` | 2026-12-30 NSH 暗色孤立卡 |
| `group_d_cards_real/nsh/ptilo_feed_cards_light.png` | `840×840` | `283979` | 2026-12-30 NSH 亮色孤立卡 |
| `group_d_cards_real/nsh/ptilo_feed_cards_dark_2x.png` | `840×840` | `289816` | 2026-12-27 NSH 暗色旧快照 |
| `group_d_cards_real/nsh/ptilo_feed_cards_light_2x.png` | `840×840` | `316260` | 2026-12-27 NSH 亮色旧快照 |
| `group_d_cards_real/nsh/ptilo_feed_cards_motion_t{0..240}.png` | `840×840` | `169K–238K` | 2026-12-30 动效 7 帧 |
| `group_d_cards_real/compare/ptilo_feed_cards_dark_4panel.png` | `3420×896` | `969981` | 2026-12-27 历史手写基线四联图（仅参考） |
| `group_d_cards_real/compare/ptilo_feed_cards_light_4panel.png` | `3420×896` | `1043195` | 2026-12-27 历史手写基线四联图（仅参考） |
| `group_d_cards_real/compare/feed_cards_mobile_4panel.png` | `2400×1265` | `2172682` | 2026-12-30 移动端跨尺寸诊断图 |
| `group_d_cards_real/compare_r215h/ptilo_feed_cards_dark_840_regression_4panel.png` | `3420×896` | `983166` | NSH 自身回归（12-27 vs 12-30），非 Flutter vs NSH |
| `group_d_cards_real/compare_r215h/ptilo_feed_cards_light_840_regression_4panel.png` | `3420×896` | `1089136` | NSH 自身回归（12-27 vs 12-30），非 Flutter vs NSH |
| `r241i_hel_nsh3_feed_cards/nsh/ptilo_feed_cards_dark.png` | `840×840` | `257195` | **最新**（R241I v2，含暗色角标白字修复） |
| `r241i_hel_nsh3_feed_cards/nsh/ptilo_feed_cards_light.png` | `840×840` | `296867` | **最新**（R241I v2，含 `ptiloSage` Provider 补齐） |
| `r241i_hel_nsh3_feed_cards/nsh/ptilo_feed_cards_mobile_dark.png` | `1170×1952` | `576679` | **最新**（R241I v2，4 卡 + 3 热度标签完整可见） |
| `r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_dark_4panel.png` | `3420×896` | `643104` | **最新**四联图（vs 旧 Google Blue 基线） |
| `r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_light_4panel.png` | `3420×896` | `747041` | **最新**四联图（vs 旧纯白底色基线） |
| `r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_mobile_dark_4panel.png` | `2400×1265` | `1686355` | **最新**移动诊断四联图（孤立卡 vs 整页） |
| `r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_motion_filmstrip.png` | `1680×240` | `120112` | **最新** `t0..t240ms` 动效关键帧胶片 |

---

## 3. 历史 MAE / Match(<=12) 实测记录汇总

以下指标均直接引自已落盘交接报告（本轮未重跑 `compare_parity.py`）：

| 轮次 / 报告 | 对比对象 | 类型 | `MAE` | `Match(<=12)` | 是否满足验收 |
| --- | --- | --- | ---: | ---: | --- |
| `2026-12-27` 任务卡记录（修复前） | `840×840` Dark vs 历史基线 | 旧手写基线 | `4.27` | `95.19%` | 否（非真实导入基线） |
| `2026-12-27` 任务卡记录（修复前） | `840×840` Light vs 历史基线 | 旧手写基线 | `5.12` | `95.81%` | 否（非真实导入基线） |
| `R215H` (`20261230-r215h`) | `dark_2x` (12-27) vs `dark` (12-30) | NSH 同尺寸自回归 | `7.65` | `89.8%` | 否（非 Flutter 对照） |
| `R215H` (`20261230-r215h`) | `light_2x` (12-27) vs `light` (12-30) | NSH 同尺寸自回归 | `11.75` | `88.9%` | 否（非 Flutter 对照） |
| `R241I` v1 (`20270101-1458`) | Dark `840×840` vs `flutter_latest` | 跨主题配色 | `7.85` | `91.2%` | 否（`<95%` 且主题不同） |
| `R241I` v1 (`20270101-1458`) | Light `840×840` vs `flutter_latest` | 跨主题配色 | `11.64` | `91.9%` | 否（`<95%` 且主题不同） |
| `R241I` **v2** (`20270101-1458`) | Dark `840×840` vs `flutter_latest` | 跨主题配色 | **`8.77`** | **`91.1%`** | 否（`<95%`） |
| `R241I` **v2** (`20270101-1458`) | Light `840×840` vs `flutter_latest` | 跨主题配色 | **`11.89`** | **`64.2%`** | 否（`#F8FAF0` vs `#FFFFFF` 底色差） |
| `R241I` **v2** (`20270101-1458`) | Mobile Dark `1170×1952` vs `tab-recommend.png` | 孤立卡 vs 整页 | **`82.47`** | **`19.7%`** | 否（口径不同） |

---

## 4. `PtiloFeedCards` 组件盘点与已知卡片状态差异

### 4.1 组件源码行数（`nsh/packages/venire-ui/src/components/cards/`，总计 `1871` 行）
- `PtiloOverlayArtworkCard.tsx`：`755` 行（主作品叠加卡，含 `[8, 2]` 右露切片非受控切页）
- `PtiloCardMotion.ts`：`305` 行（临界阻尼弹簧参数）
- `PtiloTrendingTagCard.tsx`：`249` 行（热搜标签卡，含连续圆角与 EnergyUI 四族渐变色）
- `PtiloArtworkBadgeRow.tsx`：`227` 行（暗色 scrim 角标已于 R241I 修复为 `#FFFFFF` 前景，保留 `TopRankCookieBadge`）
- `PtiloBookmarkHeartButton.tsx`：`158` 行（收藏心形按钮）
- `PtiloCardMotion.test.tsx`：`152` 行（动效参数单测）
- `PtiloArtworkScrim.tsx`：`19` 行（渐变遮罩）
- `index.ts`：`6` 行（统一导出）

### 4.2 卡片状态与视觉差异汇总
1. **已修复并在仓库中落盘**：`PtiloArtworkBadgeRow.tsx` 暗色 scrim 角标（`rankBadge > 3`、`GIF`、`pageCount`）前景由 `inverseOnSurface`（暗色 `#2E312A` 不可读）改为 `#FFFFFF`，与 `ptilo_feed_card_metadata.dart` 对齐。
2. **有意保留的 NSH 演进（非缺陷）**：
   - `TopRankCookieBadge`（排名 1..3 的 M3E Expressive 星形徽章，渲染 `"1"` 而非旧 `#1` 胶囊）。
   - `ptiloSage` 主题配色（暗色与亮色暖米绿画布 `#F8FAF0`）替代历史旧 Google Blue 基线（亮色纯白 `#FFFFFF`）。
   - `PtiloTrendingTagCard` 连续圆角（`borderCurve: "continuous"`）与 Flutter `RRect` 曲率存在 ~0.5–1px 抗锯齿差异。
3. **测试断言状态（引自 `r241i_hel_nsh3_feed_cards/run_*_v2.log`）**：
   - `FeedCardsRealParity.test.tsx`：`1 test: 1 passed, 0 failed (6.4s)`（桌面 Dark/Light + `t0..t240ms`）
   - `FeedCardsMobileParity.test.tsx`：`1 test: 1 passed, 0 failed (668ms)`（移动端 4 张作品卡 + 3 张热度标签卡完整可见，零裁切）
   - `FeedCardsShowcase.test.tsx`（主工作区）：当前受 `nsh 0.11.1` vs `nsh-core requires nsh 0.12.0` 阻塞 `nsh check`。

---

## 5. 可派发验收清单（待磁盘 `>= 5Gi` 与工具链解除阻塞后执行）

| 序号 | 派发步骤 | 负责角色 | 前置依赖 / 命令 | 验收通过标准 |
| ---: | --- | --- | --- | --- |
| 1 | 清理磁盘缓存至可用空间 `>= 10Gi` | 宿主/协调者 | `df -h /` 核验 | 避免构建触发 `no space left on device` |
| 2 | 对齐 `nsh` CLI 与 `nsh-m3` / `nsh-core` 版本（`0.11.1` ↔ `0.12.0`） | 宿主/协调者 | 跑通 `cd nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh check --offline` | `exit 0`，无 `nsh-core requires nsh 0.12.0` 报错 |
| 3 | 解除 `zephyr` Rust hook 阻塞，用 **`ptiloSage` 同主题**重采真实 `import 'package:ptilo/features/discover/ptilo_feed_cards.dart'` 基线 | `@group-d` | 在 `>=480s` 超时窗口预热 `windcore`，输出 `840×840` Dark/Light + `t0..t240ms` 至独立目录（不覆盖旧文件） | 确认来自真实 `import`，零手写 mock，记录提交哈希与像素尺寸 |
| 4 | 重跑 NSH 隔离测试与主工作区回归 | `@group-d` | 使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 跑 `FeedCardsRealParity.test.tsx`、`FeedCardsMobileParity.test.tsx`、`FeedCardsShowcase.test.tsx` | 全部 `0 failed`，产出 `840×840` 与移动同尺寸截图 |
| 5 | 生成同尺寸同主题四联图并量化 | `@group-d` | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` | `exit 0`；Dark/Light **`Match(<=12) >= 95%`**（若保留 `TopRankCookieBadge` 等演进须在验收注记明确豁免范围） |
| 6 | 复核动效关键帧胶片（收藏心形/悬停） | `@group-d` | 对比 `t=0,40,80,120,160,200,240ms` 胶片 | 确认弹簧曲线与收敛状态一致，零跳变/裁切 |
| 7 | 更新台账与任务卡闭环 | `coordinator` | 完成 #1–#6 证据齐备后更新 `ptilo_batch1_ledger.md` 与 `NSH-3` | 全部 AC 勾完方可标 **`VERIFIED`** |
