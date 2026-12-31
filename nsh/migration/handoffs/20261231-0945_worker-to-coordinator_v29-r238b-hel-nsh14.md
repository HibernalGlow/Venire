# [V29-R238B-HEL-NSH-14] NSH-14 推荐主页增量闭环与四联图复核回执

- **任务标记**: `[V29-R238B-HEL-NSH-14]`
- **任务卡**: `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`（`ordinal: 14000`, `milestone: m-0`, `dependencies: [NSH-13]`, `assignee: @group-d`）
- **状态**: `PARTIAL`（**未标为 VERIFIED**：因沙箱阻断 `cargo` 与 `com.apple.hiservices-xpcservice` 且 Zeron IPC 未监听，无法在本轮重采最新真实 NSH 截图与跑通真实 `nsh-m3` 回归测试）
- **日期**: `2026-12-31T09:45:00+09:00`

## 1. 已有交接与源码核对

- **历史交接核对**：
  - `20261228-1040_group-page-recommend-to-coordinator_v28-page-recommend-n1-partial.md`
  - `20261228-0040_group-d-to-coordinator_v28-big-nsh13-14-homes-r28.md`
  - `20261228-r64_nsh14-recommend-wire.md`
  - `20261230-r187_hel-wire-recommend.md`
- **架构与复用确认**：
  - `nsh/workbench/pages/PtiloRecommendPage.tsx`（<=600 行）已拆分为 `ptilo_recommend_page_shared.tsx`、`ptilo_recommend_page_cards.tsx`、`ptilo_recommend_page_sections.tsx`、`ptilo_recommend_page_sections_parts.tsx`、`recommendFeedState.ts`。
  - `ptilo_recommend_page_cards.tsx:236-240` 已通过 `BoardSettings()` + `ConfiguredArtworkCard` 接入 `cards.*` 共享配置；其余路径继续复用 `PtiloMasonryGrid` / `RecommendArtworkCard` 与 `nsh-m3@0.3.3`（`Badge` / `Button` / `ButtonGroup` / `Card` / `Chip` / `Icon` / `IconButton` / `Shape`）。
  - 未修改任何共享热点文件：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 2. 本轮独立目录修复（仅限 `nsh/migration/screenshots/group_page_recommend/`）

为恢复独立 harness 对最新拆分与依赖的解析能力，仅在独立目录补齐离线 mock 与 alias：

1. `nsh/migration/screenshots/group_page_recommend/venire-ptilo-native.mock.ts`：补齐 `PtiloArtworkFacade` 导出（`mediaFetchImage` / `illustrationDetail` / `illustrationComments` / `bookmarkAdd` / `bookmarkRemove` / `keepToggle` / `userFollow` / `userUnfollow`）。
2. `nsh/migration/screenshots/group_page_recommend/nsh-m3.mock.tsx`：补齐 `Avatar`、`Switch`、`Toolbar`、`Checkbox`、`Tooltip`、`Slider`、`BottomSheet`、`Dialog` 导出。
3. `nsh/migration/screenshots/group_page_recommend/nsh-m3-icons-rounded.mock.ts`：新增离线图标常量 mock。
4. `nsh/migration/screenshots/group_page_recommend/venire-state-nshm.mock.ts`：新增离线 `StateFacade` mock。
5. `nsh/migration/screenshots/group_page_recommend/nsh.json`：追加 `venire-state-nshm` 与 `nsh-m3/icons/rounded` alias 映射。

修复后，`RecommendPage.test.tsx` 已完全消除 `[MISSING_EXPORT]` 与 `[UNRESOLVED_IMPORT]` 编译报错并成功启动 `nsh-macos-host`。

## 3. 实测命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline RecommendShowcase.test.tsx` | `nsh/workbench` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙箱阻断 `/Users/glow/.cargo/bin` 读取） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline RecommendPage.test.tsx` | `nsh/migration/screenshots/group_page_recommend` | `9`（终止） | 依赖解析全部通过；`nsh-macos-host` 在沙箱内报 `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 未连接 |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（桌面与移动） | `Venire` | `0` | 基于既有 Dec 28 NSH 截图与 Flutter 基线成功产出 R238B 四联图并计算 MAE/Match |

## 4. 四联图结果（基线 vs 既有 NSH 截图）

- **桌面端 `1920×1209`**：
  - Flutter 基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`
  - NSH 截图：`nsh/migration/screenshots/group_page_recommend/nsh/recommend_desktop.png`（2026-12-28）
  - 四联图：`nsh/migration/screenshots/group_page_recommend/compare/recommend_desktop_r238b_4panel.png`
  - 指标：**`MAE=65.99`、`Match(<=12)=17.1%`**
- **移动端 `585×1209`**：
  - Flutter 基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png`
  - NSH 截图：`nsh/migration/screenshots/group_page_recommend/nsh/recommend_mobile.png`（2026-12-28）
  - 四联图：`nsh/migration/screenshots/group_page_recommend/compare/recommend_mobile_r238b_4panel.png`
  - 指标：**`MAE=56.84`、`Match(<=12)=24.8%`**

### 肉眼差异记录
1. **桌面与移动均使用占位渐变图**（未加载真实 Pixiv 作品图），这是造成 `MAE=56–66` / `Match=17%–25%` 的最主要原因。
2. **桌面端缺少左侧窄轨导航**（独立 harness 仅挂载推荐页本体，与完整 `tab-recommend.png` 存在整体横向偏移）。
3. **移动端独立 harness 未挂载底部 Expressive 浮动 Dock**（`推荐 / 发现 / 动态 / 我的`），且历史截图未体现 R187 顶栏紧凑度与 `paddingTop` 调整。
4. **独立 harness 使用离线 mock 图标/形状**，`Icon` 渲染为空白方块，无法替代真实 `nsh-m3@0.3.3` 矢量图标与异形徽章。

## 5. 阻塞与剩余步骤（需非沙箱宿主机执行）

1. 在非沙箱终端或开启 Zeron IPC 后运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RecommendShowcase.test.tsx
   ```
2. 重采真实 `nsh-m3@0.3.3` + 真实作品封面的桌面 `1920×1209` / 移动 `585×1209`（含移动 Expressive 4-Tab 浮动 Dock）截图，并重跑 `compare_parity.py` 达到 `Match(<=12) >= 95%` 后再更新 AC #3/#4 并标 `VERIFIED`。
