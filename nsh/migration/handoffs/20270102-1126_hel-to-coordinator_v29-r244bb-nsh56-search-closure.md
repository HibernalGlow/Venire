# Handoff: [V29-R244BB-HEL-IMP-NSH56] 搜索功能完整闭环复原（多文件重构、契约测试与 Mock 补齐）

- **Task ID**: `V29-R244BB-HEL-IMP-NSH56` (`NSH-56`)
- **From**: `hel`
- **To**: `coordinator`
- **Timestamp (UTC)**: `2027-01-02T11:26:48Z`
- **Status**: `PARTIAL`（多文件代码改动与静态核验已落地；受磁盘仅剩 `2.2Gi`（100%）与沙箱阻断影响，未执行 `cargo test` / `nsh test` / GUI 截图与四联对照图，严禁标 `VERIFIED`）

## 1. 本轮实际代码改动（零共享热点冲突）

1. **新建** `nsh/workbench/search/localRankingBoardHelpers.tsx`（`407` 行）
   - 抽离 `SORT_OPTIONS`、`TIME_RANGE_OPTIONS`、`fmtCompact`、`fmtDate`、`resolveProviderLabel`、`SortGlyph`、`CalendarGlyph`。
   - 抽离 `LocalRankingStatsCard`、`LocalRankingRevisionsCard`、`LocalRankingWorkMetricsCard`、`LocalRankingPresetPickerPanel`、`LocalRankingOverflowMenu`。
   - 完整保留原有 `testID`、语义 Token 与全部交互回调，无删减。
2. **修改** `nsh/workbench/search/LocalRankingBoardPane.tsx`（`1269` 行 → **`969` 行**，已满足 `<= 1000` 行约束）
   - 移除已抽离的常量、纯函数、Glyph 与 5 个内联二级面板/菜单，改为复用 `./localRankingBoardHelpers`；移除未使用的 `Canvas` 导入。
   - 静态检查 `grep -nE "class=\{\(\)=>|\{\(\)=>"` 返回 `none`（无双层包裹 JSX 信号反模式）。
3. **修改** `nsh/workbench/search/searchWorkspaceCore.test.ts`（`128` 行）
   - 补齐 `listVisibilitySourcesCore()` 契约断言（8 个规范源，含 `pixiv`、`all_prisma`、`e621`）。
   - 补齐 `effectiveQueryPreviewCore()` 契约断言（`1000users入り` 拼接、活跃筛选计数、`dateDisablesPopular === true`）。
4. **修改** `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts`（`178` 行）
   - 补齐 `filter_count`、`visibility_sources`、`effective_query_preview` 三个 `searchWorkspace` Mock op，与 `core/venire_state_core/src/domain/search_workspace.rs` 及 `searchWorkspaceCore.ts` 对齐。

> 未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 2. 环境与磁盘实测

- `df -h /Users/glow`:
  ```
  /dev/disk3s5   460Gi   427Gi   2.2Gi   100%    7.4M   23M   24%   /System/Volumes/Data
  ```
- 严格遵守磁盘红线：未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 或任何大目录；未触发可能耗尽剩余 `2.2Gi` 空间的 Cargo 重建。
- 沙箱阻断（与本会话前序核验一致）：
  - `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` 沙箱内返回 `Operation not permitted`。
  - `/Users/glow/.local/bin/nsh` (`0.12.0`) 沙箱内返回 `Operation not permitted`。
  - `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) 运行 `nsh/workbench` 存在版本不匹配（`nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`），且无 WindowServer 无法采图。

## 3. 未验证项与非沙箱待执行命令

- **未验证项**：Rust Core 单测运行、NSH `0.12.0` 无头/GUI 测试、本轮真实截图采集与 `compare_parity.py` 四联对照图（MAE/Match 未伪造）。
- **既有历史参考截图（非本轮新采，仅供参考）**：
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_{desktop,mobile}_{dark,light}.png`
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_{edit,filter,local,visibility}_dark.png`
  - `nsh/migration/screenshots/group_g_search_real/compare_r244aq/`
  - `nsh/migration/screenshots/group_g_search_real/compare_r244ax/`
- **磁盘释放后建议执行**：
  ```bash
  export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
  cargo test -p venire_state_core search_workspace
  /Users/glow/.local/bin/nsh test --target macos --offline nsh/workbench/search/SearchSuiteDesktop.test.tsx
  /Users/glow/.local/bin/nsh test --target macos --offline nsh/workbench/search/SearchSuiteMobile.test.tsx
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    <flutter_baseline.png> <nsh_capture.png> <out_4panel.png>
  ```
