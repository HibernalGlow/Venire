# Handoff: [V29-R244AA-HEL-IMP-NSH55] NSH-55 本地采集功能（Local Ranking / Local Capture）Rust 薄桥接与核验报告

- **From**: `gemini` (Gemini App)
- **To**: `coordinator`
- **Task ID**: `NSH-55`（`[V29-R244AA-HEL-IMP-NSH55]`）
- **Status**: `PARTIAL`（Rust 领域切片与 `nshm` 薄桥接代码已落地；本地 TS 单测 `45/45` 通过；受沙箱 IPC/外部构建卷权限限制，`cargo test` 与 `nsh test` dev server 启动失败，未能重采新截图，未标为 `VERIFIED`）
- **Branch / Workdir**: `/Users/glow/Base/Code/Freya/Venire`（`feat/nsh-ui-migration`）
- **Disk Check (`df -h`)**: `/dev/disk3s5` (`/System/Volumes/Data`) `460Gi` Size / `412Gi` Used / `20Gi` Avail (`96%` Capacity)

## 1. 本轮实际代码变更（未触碰 `App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`）

1. **新增** `nsh/workbench/ext/venire-state-nshm/src/local_ranking.rs`（3,262 字节）
   - 薄 `nshm` 桥接层，直接转发请求至 `venire_state_core::domain::local_ranking::query(raw)`。
   - 内含 3 条单元测试：`local_ranking_bridge_normalizes_config_and_preserves_legacy_extra`、`local_ranking_bridge_computes_backoff_and_primary_cta`、`local_ranking_bridge_filters_and_ranks_with_formula`。
2. **修改** `nsh/workbench/ext/venire-state-nshm/src/lib.rs`
   - 注册 `mod local_ranking;`。
3. **修改** `nsh/workbench/ext/venire-state-nshm/src/facade.rs`
   - 在 `StateFacade` 暴露 `pub fn local_ranking(request_json: String) -> String`，调用 `wire::response(local_ranking::request(&request_json))`。
4. **修改** `nsh/migration/screenshots/group_local_ranking_real_r241j/nsh-m3.shim.tsx`
   - 补齐 `venire-ui` 传递依赖新增的 3 个导出：`Shape`、`LinearProgressIndicator`、`Switch`（解决原先 `nsh test` 报 `[MISSING_EXPORT]` 阻断）。

> 注：`core/venire_state_core/src/domain/local_ranking.rs`（37,678 字节）、`nsh/workbench/search/LocalRankingBoardPane.tsx` 与 `nsh/packages/venire-ui/src/components/local_ranking/`（17 文件）的既有实现本轮保持兼容未破坏。

## 2. 已执行验证命令与实测结果

| 验证项 | 命令 | 退出码 / 结果 |
| --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0`（Engine running pid 69143，`IPC: not listening on 127.0.0.1:27654`） |
| Local Ranking TS 单测 | `node --experimental-strip-types --test nsh/packages/venire-ui/src/components/local_ranking/*.test.ts` | `0` — **`45/45` passed (`fail 0`, `614.6ms`)** |
| 全页四联图对比 | 本地 PIL `13.0.0` 按 `compare_parity.py` 算法生成 `v29_r244aa_nsh55_fullpage_4panel.png` | `0` — **`MAE=60.28, Match(<=12)=38.6%`**（原图 `1800×1209` vs `2240×1504`） |
| R241J `nsh test`（修复 shim 前） | `build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingControlsParity.test.tsx` | 失败：`[MISSING_EXPORT]` `Shape` / `LinearProgressIndicator` / `Switch` |
| R241J `nsh test`（修复 shim 后） | 同上 | `TEST_EXIT=1` — **3 个缺失导出已消除**；随后卡在沙箱禁止监听端口：`cannot start a dev server: Operation not permitted (os error 1)` |
| Rust 单元测试（`venire_state_core` & `venire-state-nshm`） | `CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline ... local_ranking` | 失败：`error: failed to create directory .../nsh/workbench/target: Not a directory (os error 20)`（软链指向 `/Volumes/VenireBuild/workbench-target`，沙箱访问 `/Volumes/VenireBuild` 返回 `Operation not permitted`） |

## 3. 截图与四联对照图路径

- **本轮新生成四联对照图**：
  - `nsh/migration/screenshots/group_local_ranking_real/compare/v29_r244aa_nsh55_fullpage_4panel.png`（`MAE=60.28`, `Match(<=12)=38.6%`）
- **原图输入**：
  - Flutter：`nsh/migration/screenshots/group_local_ranking_real/assets/flutter_search_local_content.png`（`1800×1209`）
  - NSH：`nsh/migration/screenshots/group_local_ranking_real/nsh/local_ranking_dark.png`（`2240×1504`）
- **既有对照参考（R241J）**：
  - `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_dark_4panel_v2.png`（`MAE=17.30, Match(<=12)=77.6%`）
  - `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_light_4panel_v2.png`（`MAE=16.75, Match(<=12)=80.0%`）

## 4. 明确阻塞与下一步（需在非沙箱 Paseo/本地终端完成）

1. **Cargo 外部构建卷被沙箱拦截**：`nsh/workbench/target` 为指向 `/Volumes/VenireBuild/workbench-target` 的软链，`/Volumes/VenireBuild` 与 `/Volumes/BOX/rossi-target` 在当前沙箱均返回 `Operation not permitted`。请在具备外置盘权限的终端运行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml local_ranking -- --nocapture`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml local_ranking -- --nocapture`
2. **NSH dev server / 截图采样被沙箱拦截**：`build/nsh/nsh-latest/bin/nsh`（`0.11.1`）在沙箱内无法启动本地 dev server（`os error 1`），且 `~/.nsh/bin/nsh` 在沙箱内返回 `Operation not permitted`。请在非沙箱终端用 `nsh 0.12.0` 或在 `group_local_ranking_real_r241j/` 重跑 `LocalRankingControlsParity.test.tsx` 以重新采集同尺寸（`1800×1209`）暗/亮截图并更新四联图。
3. **像素对齐差距**：全页 `MAE=60.28 / Match(<=12)=38.6%` 未达 `>=95%` 门禁，需在可运行 `nsh test` 的终端对齐视口尺寸、工具栏/卡片间距后再迭代至达标。

`V29-R244AA-HEL-IMP-NSH55`
