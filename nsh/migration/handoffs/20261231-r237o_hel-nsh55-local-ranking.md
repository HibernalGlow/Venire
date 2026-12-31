---
id: 20261231-r237o_hel-nsh55-local-ranking
from: v29-r237o-hel-nsh55
to: coordinator
task: NSH-55
type: verification-and-parity-audit
status: partial
created: 2026-12-31 09:05 +09:00
---

## 摘要

按 `[V29-R237O-HEL-NSH-55]` 复核 NSH-55（本地采集功能 Local Ranking / Local Capture 完整功能与复杂设置复原）当前实现、测试、真实基线尺寸与四联图对比状态。

本轮未修改任何共享热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 均未触碰），仅追加本独立交接文件及生成 R237O 隔离四联图。

**状态**：`PARTIAL`（**未标 VERIFIED**）。纯 Node 单元测试 **45/45 pass（exit `0`）**；`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出 R237O 隔离四联图（Dark `73.0%` / Light `74.0%`，均低于 `>= 95%` 门禁）；`nsh check --offline` 与 `nsh test --target macos --offline` 因 `client:run_command` 沙箱对 `/Users/glow/.nsh/nshms/nsh-m3/` 返回 `Operation not permitted`（nsh 报 `error File exists (os error 17)`）而无法通过；Zeron IPC 未监听 `127.0.0.1:27654`。

## 1. 实测命令、退出码与结果

### 1.1 目录关联与 Zeron CLI 状态
- 已主动申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（会话同时具备 `~/.nsh` 等已关联目录）。
- 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`

### 1.2 `local_ranking` Node 单元测试（通过）
- 命令：
  ```bash
  /opt/homebrew/bin/node --test \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControlView.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts
  ```
- 退出码：`0`
- 结果：`tests 45 / suites 0 / pass 45 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 833.013875`

### 1.3 `nsh check --offline` 与 `nsh test --target macos --offline`（阻塞）
- 补充 `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo NSH_HOME=/Users/glow/.nsh` 与 `PATH="/opt/homebrew/opt/rustup/bin:..."`、`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 后执行：
  - `nsh check --offline` → exit `1`：`error File exists (os error 17)`
  - `nsh test --target macos --offline LocalRankingShowcase.test.tsx` → exit `1`：`error File exists (os error 17)`
  - `nsh test --target macos --offline Nsh55LocalRankingContract.test.ts` → exit `1`：`error File exists (os error 17)`
- 根因定位：
  - `ls -la /Users/glow/.nsh/nshms/nsh-m3/` → `Operation not permitted`
  - `ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/` → `Operation not permitted`
  - `nsh check --offline --verbose` 仅输出 `offline: no vendored sources in ./.nsh/vendor, Cargo's caches only` 后即报 `error File exists (os error 17)`。

### 1.4 截图尺寸核对（exit `0`）
- Widget 级现有对比图（存在 2× vs 1× 尺寸差异）：
  - `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png`: `(1200, 360) RGBA`
  - `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png`: `(1200, 360) RGBA`
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png`: `(600, 180) RGBA`
  - `nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png`: `(600, 180) RGBA`
- 真实应用整页基线已存在（同尺寸可作为后续整页对照真源）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-ranking.png`: `(1920, 1209) RGBA`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-local.png`: `(1920, 1209) RGBA`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-ranking.png`: `(585, 1209) RGBA`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/search-local.png`: `(585, 1209) RGBA`

### 1.5 R237O 隔离四联图（`uv run --no-project --with pillow python`）
- Dark：
  - 命令：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/compare/r237o_nsh55_local_ranking_dark_compare.png "R237O NSH-55 Local Ranking Dark"`
  - 退出码：`0`
  - 输出：**`MAE=17.60, Match(<=12)=73.0%`**
  - 产物：`nsh/migration/screenshots/compare/r237o_nsh55_local_ranking_dark_compare.png`
- Light：
  - 命令：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/compare/r237o_nsh55_local_ranking_light_compare.png "R237O NSH-55 Local Ranking Light"`
  - 退出码：`0`
  - 输出：**`MAE=13.72, Match(<=12)=74.0%`**
  - 产物：`nsh/migration/screenshots/compare/r237o_nsh55_local_ranking_light_compare.png`

## 2. 源码核对发现的后续缺口（非阻塞）

对照 `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_toolbar.dart` 与 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`：
1. 关键词搜索框当前为只读文本胶囊，原版为可编辑 `VenireSearchField`（支持输入与提交过滤）。
2. 工具栏排序/时间周期当前为循环切换按钮，尚未接通原版多优先级排序编辑器弹窗（`PtiloMultiPrioritySortEditor`）及自定义日期范围选择器（`showPtiloExpressiveDateTimeRangeDialog`）。
3. 尚未渲染非内联维度的 `PtiloCollectionActiveFilterChips` 活动筛选标签行。
4. Widget 截图需统一 2× Retina DPR（解决 `1200×360` vs `600×180` 差异），并补采桌面 `1920×1209` 与移动 `585×1209` 真实 NSH 整页截图对照 `flutter_latest/ptilo/{desktop,mobile}/{discover-ranking,search-local}.png`。

## 3. 剩余步骤与阻塞

1. 在可读写 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 的宿主终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh55LocalRankingContract.test.ts
   ```
2. 启用 Zeron IPC（`127.0.0.1:27654`）后重采桌面 `1920×1209` / 移动 `585×1209` 同尺寸同主题同状态截图并复跑 `compare_parity.py`，达 `Match(<=12) >= 95%` 后再将账本更新为 `VERIFIED`。
