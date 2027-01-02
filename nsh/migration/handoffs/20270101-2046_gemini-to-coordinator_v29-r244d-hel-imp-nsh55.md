---
id: 20270101-2046_gemini-to-coordinator_v29-r244d-hel-imp-nsh55
from: v29-r244d-hel-imp-nsh55
to: coordinator
task: NSH-55
type: implementation-handoff
status: partial
created: 2027-01-01 20:46 PST
tag: V29-R244D-HEL-IMP-NSH55
previous_handoff: 20270101-2024_hel-verify-nsh55-to-coordinator_v29-r244b-nsh55-readonly-verify.md
---

## 摘要

按 `[V29-R244D-HEL-IMP-NSH55]` 完成 `NSH-55`（本地采集功能 Local Ranking 完整功能与复杂设置复原）的多文件真实代码闭环落地：承接 `R244B` 缺口清单（T1/T2/T3/T4 核心项），避开当前并行脏文件（`rossi_pages.rs`、`effect.rs`、`widget_protocol.rs`、`facade.rs`、`host.rs`、`rossi_host.rs`、`App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`vendor/`），新增纯 Rust Crux 领域切片并打通 `local_ranking.config.{get,set}` 与 `formula` 综合公式排序及复杂设置面板接线。

- **本机磁盘实测**：`/dev/disk3s5`（`/System/Volumes/Data`）`460Gi` / `404Gi` used / **`22Gi` avail (`95%`)**（未触发 `no space left on device`）。
- **状态**：**`PARTIAL`**（代码与 Node 单测、四联图均已真实落地；因沙箱拦截 Rust/NSH/Zeron/Paseo 运行期权限，Rust 单测与 NSH macOS 新一轮截图采样列为具体阻塞项，**未标 `VERIFIED`**）。

## 1. 实际代码变更清单

| 文件 | 操作 | 说明 |
| --- | --- | --- |
| `core/venire_state_core/src/domain/local_ranking.rs` | 新增 | 纯框架无关 Rust Crux 领域切片（`Event → Model → Effect → ViewModel`、`revision` 单调递增）：13 个规范 `~/.freya/` `collectionConfig` 键归一化与精确 `clamp_config()` 边界、未知旧版字段 `raw_json_extra` 保留、草稿脏态与保存失败回滚、运行控制状态机（`is_auto_resumable` / `is_controllable` / `compute_collection_backoff_ms` / 主按钮文案）、`formula` 综合公式评分与排序、非破坏二级筛选、多站 `interleave_by_source` 交错分页、无状态 `query()` JSON 分发器与 5 条 Rust 单元测试。 |
| `core/venire_state_core/src/domain/mod.rs` | 修改 | 注册 `pub mod local_ranking;`。 |
| `nsh/workbench/search/searchBackendTypes.ts` | 修改 | `LocalRankingSortKey` 扩展支持 `"formula"`；新增 `LocalRankingConfigEnvelope` 类型。 |
| `nsh/workbench/search/searchBackend.ts` | 修改 | 补齐真实 RPC `getLocalRankingConfig`（`local_ranking.config.get`）与 `saveLocalRankingConfig`（`local_ranking.config.set`），复用 `venire-ui` 的 `normalizeLocalRankingConfig` 并保留未知旧版字段 `rawJsonExtra`。 |
| `nsh/workbench/search/LocalRankingBoardPane.tsx` | 修改 | `SORT_OPTIONS` 增加 `综合公式↓`（`formula`）；溢出菜单新增 **采集设置**（`local_ranking_open_settings_btn`），挂载并复用 `PtiloLocalRankingAdvancedSettingsPanel`，打开时读取 `~/.freya/` 真实预设配置，保存时落盘 13 个规范键并支持失败自动回滚与错误/成功内联提示。 |

## 2. 实测验证结果

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| Node 单元测试 | `node --experimental-strip-types --test nsh/packages/venire-ui/src/components/local_ranking/*.test.ts` | `0` | **`45/45` 全部通过**（`fail 0`, `duration_ms 902.5`） |
| 四联对照图对比 | `python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_local_ranking_real/assets/flutter_search_local_content.png nsh/migration/screenshots/group_local_ranking_real/nsh/local_ranking_dark.png nsh/migration/screenshots/group_local_ranking_real/compare/v29_r244d_nsh55_fullpage_4panel.png "V29-R244D NSH-55 Local Ranking Dark (Flutter 1800x1209 vs NSH 2240x1504)"` | `0` | **`MAE=60.28, Match(<=12)=38.6%`**（现有基准画幅不一致 `1800×1209` vs `2240×1504`） |
| `cargo test` (`local_ranking`) | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml local_ranking -- --nocapture` | `1` / 阻塞 | 沙箱拦截：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` 且 `ls: /Users/glow/.rustup/toolchains/: Operation not permitted` |
| `nsh test` (macOS 实采) | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingRealParity.test.tsx` | `0` (2 failed) | 沙箱拦截：`open("./LocalRankingRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| Zeron CLI 代理执行 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/.../run): No such file or directory (os error 2)` |
| Paseo CLI 代理执行 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 ...` | 拦截 | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |

## 3. 截图与四联图路径

- Flutter 原图（已有）：`nsh/migration/screenshots/group_local_ranking_real/assets/flutter_search_local_content.png`（`1800×1209` RGBA）
- NSH 实图（已有，未重采）：`nsh/migration/screenshots/group_local_ranking_real/nsh/local_ranking_dark.png`（`2240×1504` RGBA）
- 本轮四联对照图：`nsh/migration/screenshots/group_local_ranking_real/compare/v29_r244d_nsh55_fullpage_4panel.png`（`MAE=60.28, Match(<=12)=38.6%`）

## 4. 未验证项与具体阻塞路径

以下项目在当前沙箱运行权限下**确实无法完成**，已如实停下等待宿主终端解除限制后复跑：
1. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml local_ranking -- --nocapture`（`/Users/glow/.rustup/toolchains/` 访问被拒 `Operation not permitted`）。
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingRealParity.test.tsx`（dev server 绑定端口被拒 `Operation not permitted`）。
3. 待 `nsh/workbench/ext/venire-state-nshm/src/{facade.rs,host.rs}` 并行脏改动落盘后，再补薄透传 `local_ranking(request_json)` 桥接 `core/venire_state_core::domain::local_ranking::query`。
4. 新一轮同尺寸双端（Flutter 与 NSH 同画幅）截图采样与 `Match(<=12) >= 95%` 像素对齐收口。
