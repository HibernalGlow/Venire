---
id: 20261230-r215d_hel-nsh55-local-ranking
from: v29-r215d-hel-nsh55-local-ranking
to: coordinator
task: NSH-55
type: local-ranking-parity-audit-and-adapter-fix
status: partial
created: 2026-12-30 06:40 PST
---

## 摘要

按任务卡 `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`（`status: To Do`、`priority: high`、`dependencies: [NSH-32]`）、`.agents/skills/flutter-to-nsh-migration/SKILL.md` 及前序回执 `20261230-r213e_hel-nsh55-local-ranking.md`，对照 Flutter/Rust 上游源码完成 **本地排序规则与 RPC 契约核对**，修复 `PtiloLocalRankingRpcAdapter.ts` 中 2 处会静默丢数据的 Rust 响应结构不匹配问题，并补充定向单测与 R215D 隔离路径四联图复测。

全程仅修改 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.ts`（404 行）、`PtiloLocalRankingRpcAdapter.test.ts`（266 行）及本回执；未触碰动态页/首页/`nsh/workbench/App.tsx`/`nsh/theme.json`/`nsh/packages/venire-ui/src/index.ts`/`nsh/migration/ledger/`/`vendor/`，未执行 `git add` 或提交。

**状态**：`PARTIAL`（**未标 VERIFIED**）。纯 Node 单元测试 **39/39 pass（exit `0`）**；`nsh test --target macos --offline` 仍被宿主沙箱对 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 的权限限制阻塞（exit `1`）；Zeron IPC 未监听 `127.0.0.1:27654` 无法重采新实机截图；既有基线四联图仍为 Dark `73.0%` / Light `74.0%`。

## 1. 上游差异核对与本轮修复

对照源码：
- `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/list_query.rs`
- `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs`
- `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/sort.rs`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_board.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_config_sheet.dart`

### 已修复的 2 处契约缺陷
1. **`local_ranking.revisions.list` 响应结构不匹配（会导致真实后端返回空列表）**
   - Rust `collection_runs.rs` 返回 `{ ok: true, data: { presetId, items: [{ id, fingerprint, createdAt, archivedAt, seenAt }] } }`，无 `revisions` 字段且条目内无 `presetId`。
   - 原 `PtiloLocalRankingRpcAdapter.ts` 仅读取 `res.data.revisions` 且强制要求条目内存在 `raw.presetId`，在真实后端上会静默返回 `[]`。
   - 修复：在 `LocalRankingRevisionSummary` 补充可选字段 `fingerprint`、`archivedAt`、`seenAt`；`listRevisions()` 优先读取 `data.items` 并以顶层 `data.presetId` / 入参 `presetId` 回填 `presetId`，同时向后兼容 `data.revisions` 与裸数组。
2. **`local_ranking.list` 分页总数键名不匹配（会导致 `hasMore` 恒为 `false`）**
   - Rust `list_query.rs` 返回 `{ ok: true, data: { presetId, collectedCount, totalCount, items } }`。
   - 原 `PtiloLocalRankingRpcAdapter.ts` 仅读取 `data.total`，真实后端下会回落为 `items.length`，导致翻页误判无更多数据。
   - 修复：在 `LocalRankingListResponse` 增加可选 `collectedCount`；`listItems()` 优先读取 `data.totalCount`，回落兼容 `data.total` 与 `items.length`。

### 已确认对齐与记录的上游差异
- **排序规则链对齐**：`PtiloLocalRankingAdvancedSettingsModel.ts` 的 `VALID_SORT_FIELDS`（`bookmarks` / `views` / `rate` / `published` / `pages` / `title`）与 `list_query.rs::compare_field` 完全一致，多字段链式比较与 `id DESC` 收尾规则对齐。
- **差异备注（未改共享模型）**：Flutter `ptilo_local_ranking_board.dart::_activePrimarySortField` 中存在 `'formula'` 分支，而 Rust `list_query.rs::compare_field` 未实现 `'formula'` 分支（会回落到 `totalBookmarks`）。后续接通真实公式排序时需在 Rust 与 TS 模型同步定义。

## 2. 实测命令、退出码与结果

### 2.1 目录关联与 Zeron CLI 状态
- 已主动申请并确认关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅供 CLI 使用，未翻阅私密数据）。
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 输出：`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。

### 2.2 Node 定向单元测试（通过）
- 命令：
  ```bash
  /opt/homebrew/bin/node --test \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts \
    nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts
  ```
- 退出码：`0`
- 结果：`tests 39 / suites 0 / pass 39 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 1863.589459`（含新增用例 `listItems and listRevisions match Rust list_query.rs and collection_runs.rs response shapes`）。

### 2.3 `nsh test --target macos --offline`（环境阻塞）
- 命令 1（默认沙箱 `HOME`）：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx
  ```
  - 退出码：`1`
  - 错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`，随后 rustup 尝试联网更新 `nightly-aarch64-apple-darwin` 因无网 DNS 失败。
- 命令 2（显式指定真实 `HOME`）：
  ```bash
  HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx
  ```
  - 退出码：`1`
  - 错误：`error File exists (os error 17)`
- 排查：`ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 返回 `Operation not permitted`。

### 2.4 隔离路径四联对比图复测（`compare_parity.py`）
- 命令：
  ```bash
  python3 nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png \
    nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png \
    nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_dark_compare.png \
    "R215D NSH-55 Local Ranking Dark" && \
  python3 nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png \
    nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png \
    nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_light_compare.png \
    "R215D NSH-55 Local Ranking Light"
  ```
- 退出码：`0`
- 原图：
  - Flutter：`nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
  - NSH：`nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png`、`ptilo_local_ranking_light.png`
- 四联图与指标：
  - Dark：`nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_dark_compare.png` — `MAE=17.60`, `Match(<=12)=73.0%`
  - Light：`nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_light_compare.png` — `MAE=13.72`, `Match(<=12)=74.0%`
- 差异说明：既有基线截图仍未按新 UI 与双端（桌面/移动）重采，未达 `>= 95%`。

## 3. 剩余步骤与阻塞

1. 在具备 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/` 访问权限的宿主终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingShowcase.test.tsx
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh55LocalRankingContract.test.ts
   ```
2. 启动 Zeron IPC（`127.0.0.1:27654`）后重采桌面与移动端同尺寸/同主题/同状态 Flutter 与 NSH 截图并复跑 `compare_parity.py`，达 `Match(<=12) >= 95%` 后再更新账本为 `VERIFIED`。
3. 视需要对齐 Flutter `'formula'` 排序字段与 Rust `list_query.rs`。
