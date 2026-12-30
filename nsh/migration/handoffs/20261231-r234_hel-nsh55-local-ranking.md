---
id: 20261231-r234_hel-nsh55-local-ranking
from: v29-r234-hel-nsh55-local-ranking
to: coordinator
task: NSH-55
type: run-controls-state-closure-and-parity-check
status: partial
created: 2026-12-31 08:10 +09:00
---

## 摘要

按 `[V29-R234-HEL-NSH55]` 与任务卡 `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`，对照 Flutter 原版 `ptilo_local_ranking_run_controls.dart` 与 `ptilo_local_ranking_toolbar.dart`，补齐 **Local Ranking 运行控制与状态机派生闭环**（纯逻辑模块 `PtiloLocalRankingRunControlView.ts` + 单测 `PtiloLocalRankingRunControlView.test.ts` + `PtiloLocalRankingRunControls.tsx` 接线 + `PtiloLocalRankingGlyph.tsx` `close` 图标）。

全程仅修改 `nsh/packages/venire-ui/src/components/local_ranking/` 目录内文件与本独立交接文件；未触碰共享热点文件（`nsh/workbench/App.tsx` 保持 `555` 行、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`）。

**状态**：`PARTIAL`（**未标 VERIFIED**）。纯 Node 单元测试 **45/45 pass（exit `0`）**；`nsh test --target macos --offline` 与 `nsh check --offline` 因当前聊天沙箱未放行 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/`（`Operation not permitted`）而退出码 `1`；R234 隔离四联图已重新生成（Dark `73.0%` / Light `74.0%`，尚未达 `>= 95%`）。

## 1. 本轮新增与修改文件

- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControlView.ts`（163 行）
  - 1:1 复原 `ptilo_local_ranking_run_controls.dart` 运行控制派生规则，零 DOM/NSH 依赖：
    - `formatLocalRankingRetryTime(retryAtMs)`：输出本地 `HH:MM`。
    - `deriveLocalRankingRunControlsState(input)`：完整推导 `primaryActionKind`（`pause`/`resume`/`refresh`/`start`）、`primaryLabel`（`暂停`/`继续采集`/`刷新`/`开始采集`）、`showPrimaryButton`（`!other && !mixed`）、`showProgressBar`（`busy && !isRetrying`）、`showCancelAction`（`busy || isControllable`）、`statusText`（含 `等待重试 · HH:MM`、`请先登录账号`、`已暂停`、`正在更新详情`、`等待采集`、`正在扫描`、`采集失败`、`部分完成`、`已扫描/新增/更新`、`筛选后显示`、`其他预设正在采集`、`聚合视图仅支持浏览`）及错误态对普通状态的抑制逻辑。
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControlView.test.ts`（159 行，6 条单测覆盖空闲/空列表/暂停续采/账号失效/重试隐藏进度条/他预设与聚合提示/失败与部分完成/覆盖文案）。
- 修改 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`（359 行）
  - 接入 `deriveLocalRankingRunControlsState`，新增可选 props：`rawCount`、`filteredCount`、`otherPresetBusy`、`mixedSite`、`run`、`onCancel`。
  - 保持与 `LocalRankingShowcase.tsx` 完全向后兼容；复用 `nsh-m3 0.3.3` `Button`/`IconButton`/`Chip`。
  - 仅在 `viewState().showProgressBar` 时渲染线性进度条（重试倒计时期间自动隐藏）；提供可选停止按钮 `ptilo-local-ranking-cancel-btn`。
- 修改 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingGlyph.tsx`：新增 `"close"` 矢量绘制分支供停止按钮复用。
- 修改 `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（11 行）：导出 `PtiloLocalRankingRunControlView`。

## 2. 实测命令、退出码与结果

### 2.1 目录关联与 Zeron CLI 状态
- 已申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
  - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`

### 2.2 Node 单元测试（通过）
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
- 结果：`tests 45 / suites 0 / pass 45 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 356.188917`

### 2.3 `nsh check` 与 `nsh test --target macos --offline`（沙箱边界阻塞）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` → exit `1`：`error File exists (os error 17)`
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx` → exit `1`：`error File exists (os error 17)`
- 根因排查：`ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/` → `Operation not permitted`（当前聊天内应用文件夹连接边界未覆盖 `/Users/glow/.nsh`）。

### 2.4 R234 隔离四联图复测（`compare_parity.py`）
- 说明：`uv` 在 `/bin/sh` 默认 `PATH` 未找到（exit `127`），按技能规范改用本地 `python3`（含 Pillow）成功执行（exit `0`）。
- 原图：
  - Flutter：`nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
  - NSH：`nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
- 产出四联图与指标：
  - Dark：`nsh/migration/screenshots/compare/r234_nsh55_local_ranking_dark_compare.png` — **`MAE=17.60`, `Match(<=12)=73.0%`**
  - Light：`nsh/migration/screenshots/compare/r234_nsh55_local_ranking_light_compare.png` — **`MAE=13.72`, `Match(<=12)=74.0%`**

### 2.5 行数检查（`wc -l`，exit `0`）
- `nsh/workbench/App.tsx`: `555`（`<= 600`）
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControlView.ts`: `163`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControlView.test.ts`: `159`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`: `359`
- `nsh/packages/venire-ui/src/components/local_ranking/index.ts`: `11`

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
2. 开启 Zeron IPC（`127.0.0.1:27654`）后重采桌面与移动端同尺寸同主题同状态原图并复跑 `compare_parity.py`，达 `Match(<=12) >= 95%` 后再更新账本为 `VERIFIED`。
