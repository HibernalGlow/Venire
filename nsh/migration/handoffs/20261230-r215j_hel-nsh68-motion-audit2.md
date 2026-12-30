---
id: 20261230-r215j_hel-nsh68-motion-audit2
from: hel-r215j
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-30 07:08
---

## 摘要

按【V29-R215J-HEL-NSH68-MOTION-AUDIT2】完成 NSH-68 动效截图组核查、精确尺寸校验与 12 组同主题 Flutter vs NSH 4-Panel 实图对照（产物隔离输出至 `nsh/migration/screenshots/r65_neon_nsh68_motion/compare_r215j/`，不覆盖既有文件）。未修改任何业务源码、未碰 `vendor/`、`.nsh/` 或共享热点文件、未执行 `git commit`。

因目标目录 `nsh/migration/screenshots/group_motion_audit2/` 不存在，且 `nsh test --target macos --offline Nsh68R65MotionHarness.test.tsx` 在沙箱内被拦截（`~/.nsh` 与 `~/.rustup` 不可读、Zeron IPC 未监听），本次**未标为 `VERIFIED`**，按实测留证回传阻塞与 Top 5 差异。

## 任务卡核对

- **卡名**：`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`
- **ID / 优先级 / 依赖**：`NSH-68` / `priority: high` / `dependencies: [NSH-36]` / `status: To Do`
- **AC 状态**：`#1` 已勾、`#2` 已勾（待宿主补跑）、`#3` 未勾（缺宿主 `nsh check` 与 R65 实拍截图证据）

## 环境与目录核实

- **关联目录**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- **目录核对**：
  - `nsh/migration/screenshots/group_motion_audit2/`：**不存在**。
  - 同主题目录 `nsh/migration/screenshots/r65_neon_nsh68_motion/`：存在独立 harness（`Nsh68R65MotionHarness.test.tsx`、`Nsh68MotionDesktopStage.tsx`、`Nsh68MotionDesktopReducedStage.tsx`、`Nsh68MotionMobileStage.tsx`），但其 `nsh/` 与 `compare/` 目录当前均为空（`0` 文件）。
  - 既有同主题动效实拍对位于 `nsh/migration/screenshots/flutter_latest/` 与 `nsh/migration/screenshots/nsh_latest/`（Flutter 2× Retina vs NSH 1× 逻辑像素，严格 2:1 整数比例同主题同时间戳）。

## 实测命令与退出码

1. **Zeron 状态检查**
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`（`IPC: not listening on 127.0.0.1:27654`）
2. **R65 Harness 自采尝试（受沙箱阻塞）**
   - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68R65MotionHarness.test.tsx`（Cwd: `nsh/migration/screenshots/r65_neon_nsh68_motion`）
   - 退出码：`1`
   - 具体错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`，随后尝试连接网络更新 `nightly-aarch64-apple-darwin` 失败（DNS 不可解析）。
   - 补充核实：`ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` → `Operation not permitted`；`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo rustup toolchain list` → `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。
3. **4-Panel 对比生成（12 组全成功）**
   - 命令：`uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"`
   - 退出码：全部 `0`

## Flutter vs NSH 精确尺寸与 4-Panel 结果

> 注：`compare_parity.py` 固定以 Flutter 基线画布尺寸输出四联图（严禁跨组混比）。`ptilo_tag_article_motion_t*.png` 仅存在 NSH 图（`540x380`），缺 Flutter 基线，未参与混比。

| 用例 | Flutter 基线（尺寸） | NSH 原图（尺寸） | 四联图输出路径（`r65_neon_nsh68_motion/compare_r215j/`） | MAE | Match(<=12) |
| --- | --- | --- | --- | ---: | ---: |
| Sidebar t=0ms | `flutter_latest/motion/sidebar_t000.png` (440×1600) | `nsh_latest/motion/sidebar_t000.png` (220×800) | `sidebar_t000_4panel.png` | 1.66 | 97.0% |
| Sidebar t=120ms | `flutter_latest/motion/sidebar_t120.png` (440×1600) | `nsh_latest/motion/sidebar_t120.png` (220×800) | `sidebar_t120_4panel.png` | 6.78 | 87.8% |
| Sidebar t=300ms | `flutter_latest/motion/sidebar_t300.png` (440×1600) | `nsh_latest/motion/sidebar_t300.png` (220×800) | `sidebar_t300_4panel.png` | 7.20 | 90.2% |
| TopBar t=0ms | `flutter_latest/motion_topbar/t000.png` (1920×440) | `nsh_latest/motion_topbar/t000.png` (960×220) | `topbar_t000_4panel.png` | 2.42 | 93.9% |
| TopBar t=300ms | `flutter_latest/motion_topbar/t300.png` (1920×440) | `nsh_latest/motion_topbar/t300.png` (960×220) | `topbar_t300_4panel.png` | 2.41 | 93.9% |
| Search t=0ms | `flutter_latest/motion_search/t000.png` (1920×400) | `nsh_latest/motion_search/t000.png` (960×200) | `search_t000_4panel.png` | 6.68 | 90.9% |
| Search t=300ms | `flutter_latest/motion_search/t300.png` (1920×400) | `nsh_latest/motion_search/t300.png` (960×200) | `search_t300_4panel.png` | 6.89 | 90.0% |
| Bubbles t=0ms | `flutter_latest/motion_bubbles/bubbles_t000.png` (720×1520) | `nsh_latest/motion_bubbles/bubbles_t000.png` (360×760) | `bubbles_t000_4panel.png` | 2.66 | 95.5% |
| Bubbles t=300ms | `flutter_latest/motion_bubbles/bubbles_t300.png` (720×1520) | `nsh_latest/motion_bubbles/bubbles_t300.png` (360×760) | `bubbles_t300_4panel.png` | 4.94 | 91.4% |
| Feed Cards t=0ms | `flutter_latest/ptilo_feed_cards_motion_t0.png` (840×840) | `nsh_latest/ptilo_feed_cards_motion_t0.png` (420×420) | `feed_cards_t0_4panel.png` | 5.38 | 91.4% |
| Feed Cards t=240ms | `flutter_latest/ptilo_feed_cards_motion_t240.png` (840×840) | `nsh_latest/ptilo_feed_cards_motion_t240.png` (420×420) | `feed_cards_t240_4panel.png` | 5.48 | 91.3% |
| Local Ranking t=240ms | `flutter_latest/ptilo_local_ranking_motion_t240.png` (1200×360) | `nsh_latest/ptilo_local_ranking_motion_t240.png` (600×180) | `local_ranking_t240_4panel.png` | 19.04 | 72.7% |

其他已核对 Flutter 基准原图尺寸（备查，未跨尺寸混比）：`ptilo/desktop/detail-dockedRight.png`、`tab-discover.png`、`tab-following.png` 均为 `1920×1209`；`ptilo/mobile/tab-discover.png`、`tab-following.png` 均为 `585×1209`。

## Top 5 差异（基于 4-Panel 实图人工目检）

1. **Local Ranking t=240ms 纵向整体错位（`MAE=19.04`，`Match=72.7%`）**：进度条行、底部搜索输入框、排序/时间下拉与 `筛选 (2)` 胶囊在 Flutter 与 NSH 之间存在明显的垂直位移，导致 4× 差异图下半部大面积亮红；左侧前缀图标形状与 `暂停` / `筛选 (2)` 胶囊内边距亦存在差异。
2. **Sidebar t=300ms 菜单项构成不一致（`MAE=7.20`，`Match=90.2%`）**：Flutter `探索` 下含 `榜单`、`个人资产` 下含 `收藏`；NSH 显示为 `探索` 下 `搜索`、`个人资产` 下 `我的` / `设置`，导致中部多行文本与图标高对比差异。
3. **Sidebar t=300ms 底部工作区胶囊与工具行纵向偏移**：NSH 的 `PT Ptilo BF UN +` 胶囊、`Dock 与导航定制` 及 `收起` 行相对 Flutter 略微下移。
4. **Search t=300ms 底部筛选胶囊横向右偏（`MAE=6.89`，`Match=90.0%`）**：NSH 的 `Pixiv v` / `全部` / `插画` / `漫画` / `动图` / `小说` 一排胶囊整体较 Flutter 右移，且 `存为预设` 与输入文字 `原创 风景` 有轻微横向偏移。
5. **Bubbles t=300ms 字体渲染与基线细微偏移（`MAE=4.94`，`Match=91.4%`）**：整体结构与配色高度一致（t=0ms `95.5%`、t=300ms `91.4%`），残余差异集中在中英文字重/字距、行内基线微偏及聚焦气泡边框亮度。

## 涉及改动文件

- 新增：`nsh/migration/screenshots/r65_neon_nsh68_motion/compare_r215j/*_4panel.png`（12 张四联图，独立目录未覆盖 `compare/`）
- 新增：`nsh/migration/handoffs/20261230-r215j_hel-nsh68-motion-audit2.md`（本回执）
- 未改动任何业务源码、`vendor/`、`.nsh/` 或共享热点文件。

## 剩余待宿主执行步骤

- [ ] 在可访问 `/Users/glow/.nsh` 与 `/Users/glow/.rustup`（或启动 Zeron IPC `127.0.0.1:27654`）的宿主执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68R65MotionHarness.test.tsx`，补齐 `r65_neon_nsh68_motion/nsh/{desktop_motion_stage,desktop_reduced_motion,mobile_motion_stage}.png` 后再做 R65 舞台级对照。
- [ ] 补齐 `ptilo_tag_article_motion_t*.png` 对应的 Flutter 基线截图（当前缺失）。
- [ ] 优先修复 Top 5 中的 **Local Ranking 纵向偏移**、**Sidebar 菜单项一致性** 与 **Search 底部胶囊横向偏移**，复跑后更新 `NSH-68` AC #3 与 ledger 状态。
