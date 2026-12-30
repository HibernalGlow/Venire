---
id: 20261230-r213e_hel-nsh55-local-ranking
from: v29-r213e-hel-nsh55-local-ranking
to: coordinator
task: NSH-55
type: rpc-adapter-slice-and-verification
status: partial
created: 2026-12-30 05:35 PST
---

## 摘要

按 `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`、`AGENTS.md` 与 `.agents/skills/venire-dev/SKILL.md` 及前序 `r81`/`r83`/`r85` 交接推进 **S1 薄 RPC 适配器切片**，并在本轮隔离输出路径下复测现有 Flutter/NSH 四联对比图。全程仅修改 `nsh/packages/venire-ui/src/components/local_ranking/` 下文件与本回执，零触碰 `vendor/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`；未执行 `git add` 或提交。

**状态**：`PARTIAL`（**未标 VERIFIED**）。纯 TS/Node 模型与新增 RPC 适配器单测 **38/38 pass（exit `0`）**；但宿主沙箱仍拦截 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 导致 `nsh test --offline` 失败，Zeron IPC 未监听 `127.0.0.1:27654` 无法重采新实机截图，既有基线四联图仍为 Dark `73.0%` / Light `74.0%`（未达 `>= 95%`）。

## 1. 环境与边界核查

- **目录关联**：已确认/主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅供 CLI 使用，未翻阅私密数据）。
- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
  - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- **Zeron MCP `run_command`**：调用返回 `Error: no Zeron engine reachable at ws://127.0.0.1:27654 (transport: ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized))`。
- **`nsh` CLI 版本**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`（exit `0`）→ `nsh 0.11.1 (9b9260c)`。
- **行数红线（`wc -l`，exit `0`）**：
  - `nsh/workbench/App.tsx`: `496` 行（`<= 600` 目标、`<= 1000` 硬上限）
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.ts`: `372` 行
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts`: `204` 行
  - `nsh/packages/venire-ui/src/components/local_ranking/index.ts`: `10` 行

## 2. 本轮新增与修改文件

- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.ts`（372 行）
  - 无 DOM/Node/`venire-ptilo-native` 依赖，通过注入 `dispatchJson(method, paramsJson)` 解耦原生桥接与测试环境。
  - 方法名严格对齐 `nsh/workbench/src/ptilo/catalog.gen.ts`：`local_ranking.{clear,collect,config.get,config.set,list,revisions.list,run.control,run.status}` 及 `search.presets.{list,save,delete,reorder,mark_read}`。
  - 提供 `unwrapLocalRankingEnvelope`、`createLocalRankingRpcClient`（`getConfig` / `setConfig` / `saveAdvancedSettings` / `getRunStatus` / `controlRun` / `startCollect` / `listItems` / `listRevisions` / `clearPreset`）。
  - 写入 `local_ranking.config.set` 时严格将配置收敛为 Rust `collection_runs.rs` 的 13 个规范键，同时合并并保留 `rawJsonExtra` 中的旧版 Flutter 未知字段；`listItems` 通过 `{ ...toListQueryParams(advanced), presetId, offset }` 投影查询参数。
  - 相对导入保留 `.ts` 后缀以兼容 Node ESM 直接运行。
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts`（204 行，4 条端到端单测，覆盖 envelope 解包、13 键 + `rawJsonExtra` 往返、高级设置投影、运行控制/列表/修订/错误透传）。
- 更新 `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（10 行）：导出 `PtiloLocalRankingRpcAdapter`。

## 3. 实测命令、退出码与结果

### 3.1 Node 纯模型与适配器单测（通过）
- 命令：
  ```bash
  /opt/homebrew/bin/node --test \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts
  ```
- 退出码：`0`
- 结果：`tests 38 / suites 0 / pass 38 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 820.116667`

### 3.2 `nsh test --offline --target macos`（环境阻塞）
- 默认沙箱 `HOME`：
  - `LocalRankingShowcase.test.tsx` → exit `1`：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（随后 rustup 在无网下尝试拉取 nightly toolchain）
  - `Nsh55LocalRankingContract.test.ts` → exit `1`：同上
  - `../packages/venire-ui/src/components/local_ranking/*.test.ts` → exit `0`（含 `|| true`），stdout：`no app around it (an App.tsx or nsh.json)`
- 指定 `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup`（含与不含 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
  - `LocalRankingShowcase.test.tsx` → exit `1`：`error File exists (os error 17)`
  - `Nsh55LocalRankingContract.test.ts` → exit `1`：`error File exists (os error 17)`
  - 排查：`ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 返回 `Operation not permitted`。

### 3.3 四联图复测（`compare_parity.py`，隔离路径）
- 命令：
  ```bash
  python3 nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png \
    nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png \
    nsh/migration/screenshots/compare/r213e_nsh55_local_ranking_dark_compare.png \
    "R213E NSH-55 Local Ranking Dark"
  python3 nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png \
    nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png \
    nsh/migration/screenshots/compare/r213e_nsh55_local_ranking_light_compare.png \
    "R213E NSH-55 Local Ranking Light"
  ```
- 退出码：`0`
- 原图路径：
  - Flutter：`nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
  - NSH：`nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
- 隔离四联图路径与指标：
  - Dark：`nsh/migration/screenshots/compare/r213e_nsh55_local_ranking_dark_compare.png` — **`MAE=17.60`, `Match(<=12)=73.0%`**
  - Light：`nsh/migration/screenshots/compare/r213e_nsh55_local_ranking_light_compare.png` — **`MAE=13.72`, `Match(<=12)=74.0%`**
- 差异说明：既有基线截图仍停留在 2026-12-27（未重采新 UI 与配置面板/高级设置面板），且桌面/移动双端新截图因 Zeron IPC 未监听而未重采。

## 4. 剩余风险与下一步（供调度者/宿主接续）

1. **宿主终端复跑 `nsh` 测试门禁**：在具备 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 读写权限的宿主终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos LocalRankingShowcase.test.tsx
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos Nsh55LocalRankingContract.test.ts
   ```
2. **S2 页面与面板接线**：在宿主联调环境下将 `PtiloLocalRankingRpcAdapter` 接入 `PtiloLocalRankingConfigSheet`、`PtiloLocalRankingAdvancedSettingsPanel` 与 `PtiloLocalRankingPresetCrud`，验证真实 `~/.freya/` SQLite 读写往返与保存失败回滚提示。
3. **S3 修订历史与对比视图**：基于 `client.listRevisions(presetId)` 补齐采集历史记录、错误详情与前后修订结果对比抽屉。
4. **S4 实机截图收口**：开启 Zeron IPC（`127.0.0.1:27654`）后重采桌面与移动端 Flutter/NSH 原图与四联对比图，达 `Match(<=12) >= 95%` 后再更新账本标为 `VERIFIED`。
