# [V29-R244N-HEL-IMP-NSH86] NSH-86 Search 全入口补齐、清单同步与双端四联图/Rust 核验

- **Date**: 2027-01-01
- **From**: `hel-nsh86`
- **To**: `coordinator`
- **Task**: `[V29-R244N-HEL-IMP-NSH86]` / `NSH-86`（`Ptilo NSH 点图进入新 Reader：全入口接入、在线图源链路与返回上下文恢复`）
- **Ordinal / Dependencies**: `ordinal: 86000` / `dependencies: [NSH-84, NSH-85]`
- **Status**: `PARTIAL`（维持 `In Progress`；已完成 `search` 全入口接线、12/12 清单同步、Rust `reader_source` 9/9 通过、NSH `readerEntryAdapter` + `skwirReaderBridge` 19/19 通过与 Search 双端四联图实测。因 `nsh 0.11.1` 与 `nsh-m3`（要求 `nsh 0.12.0`）版本不匹配及缺少实时点击打开→原图→返回上下文的 GUI 截图，**不得标为 VERIFIED**）
- **App.tsx 行数核查**: `755` 行（已超出 `AGENTS.md` `<= 600` 行红线，本轮未修改）
- **共享热点文件**: 未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
- **磁盘空间实测**: `df -h / /Users/glow/Base/Code/Freya/Venire` 初始 `108Mi` 可用（100%），后续释放至 `16Gi` 可用（97%）。

---

## 1. 本轮实际代码改动（6 文件，+32 / -14）

完成 `V29-R243R` 静态盘点中识别的最后 1 处未接线入口 **`search`**，并同步更新 12 处入口清单与对应单测：

1. `nsh/workbench/src/AppWorkspacePages.tsx`（+1）：向 `<PtiloSearchBoardView>` 透传 `onOpenReader={openImage}`。
2. `nsh/workbench/PtiloSearchBoardView.tsx`（+13）：
   - `PtiloSearchBoardViewProps` 新增 `onOpenReader?: (art: LivePtiloArtwork, page?: number) => void`。
   - 新增 `openReader(id, page)`：从 `workResults()` 解析 `LivePtiloArtwork`，优先调用 `props.onOpenReader`，缺省回退 `props.onOpenDetail`。
   - 向 `<LocalRankingBoardPane>` 与 `<SearchResultsPane>` 传入 `onOpenReader={openReader}`。
3. `nsh/workbench/search/SearchResultsPane.tsx`（+2）：新增 `onOpenReader?: (id: string, page?: number) => void` 并转发至 `<PtiloOverlayArtworkCard>`。
4. `nsh/workbench/search/LocalRankingBoardPane.tsx`（+2）：新增 `readonly onOpenReader?: (id: string, page?: number) => void` 并转发至 `<PtiloOverlayArtworkCard>`。
5. `nsh/workbench/src/ptilo/reader_entry/index.ts`（±12）：将 `following`、`search`、`library`、`downloads_center`、`quick_review` 5 处状态更新为 `wired`（与实时源码一致），**12/12 全部 `wired`，0 `adapter_ready`**。
6. `nsh/workbench/src/ptilo/reader_entry/readerEntryAdapter.test.ts`（±2）：更新清单计数断言为 `total: 12, wired: 12, adapterReady: 0`。

---

## 2. 本轮实测验证结果

### 2.1 Rust 核心单测（独立 Paseo 终端 `NSH-86 Reader Entry Verification (R244N)` 执行）
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -j2 --offline --locked --manifest-path core/venire_state_core/Cargo.toml --test reader_source`
- 退出码：**`0`**（**9 passed, 0 failed**，0.02s）
  - `breeze_scheme_validation_and_zero_copy_callback_routing` ✓
  - `external_original_skips_partial_and_foreign_downloads` ✓
  - `provider_thumbnail_skips_download_scan_and_keeps_only_safe_headers` ✓
  - `local_and_cached_paths_are_metadata_only` ✓
  - `invalid_and_failed_fetches_never_become_reader_paths` ✓
  - `pixiv_original_matches_source_and_slot_before_media_cache` ✓
  - `reader_facade_restores_by_key_and_rejects_stale_events` ✓
  - `reader_open_resolves_a_detail_click_once_before_resume_and_preserves_bookmarks` ✓
  - `progress_snapshot_across_processes` ✓

### 2.2 NSH 单元测试
- 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/reader_entry/readerEntryAdapter.test.ts src/skwirReaderBridge.test.ts`
- 退出码：**`0`**（**19 passed, 0 failed**，241ms）
  - `src/ptilo/reader_entry/readerEntryAdapter.test.ts`: **6/6**
  - `src/skwirReaderBridge.test.ts`: **13/13**
- 沙箱内 `src/ptilo/readerLaunch.test.ts`：`exit_code: 1`（`venire-state-nshm` 未在当前测试目标链接）。
- 独立 Paseo 终端内 `Nsh86ReaderStorage.test.ts Nsh62ReaderDetailContract.test.ts Nsh63SkwirReaderBridge.test.ts`：
  - 退出码：**`1`**
  - 真实阻塞报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`

### 2.3 四联对照图与视觉核验（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）
基于现有 `flutter_latest/ptilo/{desktop,mobile}/tab-search.png` 与 `group_g_search_real/nsh/r241c_search_*.png` 生成独立输出（未覆盖其他任务文件）：

| 视图 | 退出码 | 四联图路径 | MAE | Match(<=12) | 视觉差异实测 |
| --- | --- | --- | --- | --- | --- |
| Search Desktop Dark | `0` | `nsh/migration/screenshots/nsh86_r244n_verify/search_desktop_dark_4panel.png` | `23.82` | `43.7%` | 既有 NSH 快照缺左侧导航栏与右侧「尚未选择作品」预览栏，且含 `Invalid widget board export` 离线横幅与空标签区。 |
| Search Mobile Dark | `0` | `nsh/migration/screenshots/nsh86_r244n_verify/search_mobile_dark_4panel.png` | `29.83` | `41.2%` | 既有 NSH 快照含 `Invalid widget board export` 横幅、顶部模式栏偏高及占位预设词（vs Flutter 真实 `~/.freya` 预设）。 |

---

## 3. 阻塞项与剩余步骤（不得标为 VERIFIED）

1. **工具链版本阻塞**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 依赖的 `nsh-core` 要求 `nsh 0.12.0`，阻塞全工作台 `Nsh86ReaderStorage.test.ts` / `Nsh62ReaderDetailContract.test.ts` / `Nsh63SkwirReaderBridge.test.ts`。
2. **缺少真实 GUI 交互链路截图**：本轮四联图验证的是既有 Search 静态快照与 Flutter 基线差异；尚未在双端（macOS / Android）采集「点图 → 打开新 Reader → 原图呈现 → 关闭返回上下文恢复」的实时截图与耗时指标（AC #1–#4）。
3. **跨卡待拍板项（沿用 V29-R243R）**：`thumbnailUrl` 渐进占位 vs 2026-12-30 原像素直显口径、OpenSpec `doc-10`（`ptilo-reader-auto-save`）边看边存自动入队、`rossi.reader.v1:` 账号作用域隔离与 `App.tsx` 755→≤600 行拆瘦。
