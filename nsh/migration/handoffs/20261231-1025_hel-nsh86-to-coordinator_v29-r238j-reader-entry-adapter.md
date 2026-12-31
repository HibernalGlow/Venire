# V29-R238J-HEL-NSH-86 Handoff: Ptilo NSH 点图进入新 Reader 入口盘点与独立适配层

- **Date**: 2026-12-31
- **Task**: `[V29-R238J-HEL-NSH-86]` / `NSH-86`（Ptilo NSH 点图进入新 Reader：全入口接入、在线图源链路与返回上下文恢复）
- **Status**: `PARTIAL`（缺 Rust Cargo 实测、带 `cargo metadata` 的 NSH 测试及真实 GUI/双端截图，**不得标为 VERIFIED**）
- **App.tsx 行数核查**: `555` 行（符合 `<= 600` 行红线，未修改）
- **共享热点文件**: 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`vendor/`

## 1. 新增独立入口适配目录

- `nsh/workbench/src/ptilo/reader_entry/index.ts`
  - 导出全量 12 处 Ptilo NSH 点图/阅读入口盘点清单 `PTILO_READER_ENTRY_INVENTORY`（含对应 NSH 源码路径、Flutter 参考路径、sourceKind、接线状态、有序页列表/初始索引/标签透传审计）。
  - 导出纯适配函数 `resolveUnifiedReaderLaunch`：统一处理 `online_artwork`、`completed_download`、`local_skwir`、`breeze_comic` 四类入口；严格保持 **原图-only** 策略（Pixiv 仅接受 `/img-original/`，拒绝 `img-master`/预览/缺页；外站仅接受 `originalFileUrls`）；归一化并钳制越界/负数/非有限页索引；去重并保留标签顺序；失败返回明确原因码（`missing_original`、`unsupported_download`、`empty_path`、`empty_pages`）。
  - 导出在线图源回退链路 `resolveOnlineArtworkWithFallback`：先尝试即时原图启动，仅对 Pixiv 且 `illustId > 0` 触发异步详情拉取，通过 `isActive()` 丢弃过期并发回调，失败优雅降级 `fallbackToDetail: true`。
  - 严格遵守 Rust-First 边界：TSX 仅构造 `ReaderLaunch` 元数据描述符，不下载图片、不搬运字节。
- `nsh/workbench/src/ptilo/reader_entry/readerEntryAdapter.test.ts`
  - 覆盖 12 处入口盘点计数（7 `wired` / 5 `adapter_ready`）、页索引钳制与标签归一化、在线原图有序页列表、Pixiv/外站过滤、异步详情拉取与过期取消、完成下载/Skwir 本地路径/Breeze 章节校验。

## 2. Ptilo NSH 12 处点图入口盘点汇总

| Surface | Status | NSH 文件 | 有序页/索引/标签 |
| --- | --- | --- | --- |
| `detail` | `wired` | `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | 是 / 是 / 是 |
| `recommend` | `wired` | `nsh/workbench/pages/PtiloRecommendPage.tsx` | 是 / 是 / 是 |
| `discover` | `wired` | `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 是 / 是 / 是 |
| `series_overlay` | `wired` | `nsh/workbench/src/ReaderSeriesOverlay.tsx` | 是 / 否 / 是 |
| `me_downloads` | `wired` | `nsh/workbench/pages/ptilo_me_page_sections_parts.tsx` | 否 / 否 / 否（本地路径） |
| `skwir_browser` | `wired` | `nsh/workbench/src/WulfperlSkwirReaderPane.tsx` | 否 / 是 / 是（本地路径+initialPageName） |
| `breeze_comic` | `wired` | `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | 是 / 是 / 是 |
| `following` | `adapter_ready` | `nsh/workbench/pages/PtiloFollowingPage.tsx` | 待补 `onOpenReader` prop 透传 |
| `search` | `adapter_ready` | `nsh/workbench/PtiloSearchBoardView.tsx` | 待补结果卡片 `onOpenReader` |
| `library` | `adapter_ready` | `nsh/workbench/pages/PtiloLibraryPage.tsx` | 待补收藏/历史网格 `onOpenReader` |
| `downloads_center` | `adapter_ready` | `nsh/workbench/src/AppWorkspacePages.tsx` | 待给 `PtiloDownloadsViewAdapter` 接入 `downloadReaderLaunch` |
| `quick_review` | `adapter_ready` | `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` | 待补快捷打开新 Reader 动作 |

## 3. 本轮实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running pid 695, synced）
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/reader_entry/readerEntryAdapter.test.ts src/ptilo/readerLaunch.test.ts src/skwirReaderBridge.test.ts` → `exit_code: 0`（**27 passed, 0 failed**, 262ms）
  - `src/ptilo/readerLaunch.test.ts`: 8/8
  - `src/ptilo/reader_entry/readerEntryAdapter.test.ts`: 6/6
  - `src/skwirReaderBridge.test.ts`: 13/13
- `wc -l nsh/workbench/App.tsx` → `555`（`exit_code: 0`）

## 4. 阻塞项与未验证内容

1. **沙箱环境限制（`cargo` / `uv` 不可访问）**：
   - `/Users/glow/.cargo/bin/cargo` → `No such file or directory` / `Operation not permitted`（`exit_code: 127`）
   - `/Users/glow/.local/bin/uv` → `Operation not permitted`
   - 依赖 `cargo metadata` 的 NSH 测试因此失败（`exit_code: 1`, `error run cargo metadata: No such file or directory`）：
     - `Nsh86ReaderStorage.test.ts`
     - `Nsh62ReaderDetailContract.test.ts`
     - `Nsh63SkwirReaderBridge.test.ts`
   - Rust 侧测试未能在本会话重跑：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -j2 --offline --locked --manifest-path core/venire_state_core/Cargo.toml --test reader_source`
2. **缺少真实 GUI/双端截图与四联图对比**：未执行 macOS/Android 实机运行截图及 `compare_parity.py` 四联图（MAE / Match(<=12) 未采集）。
3. **剩余待接入页面**：`following`、`search`、`library`、`downloads_center`、`quick_review` 5 处已在适配层覆盖契约，待对应页面 owner 按需透传 `onOpenReader` / `downloadReaderLaunch`。

## 5. 变更文件清单

- `nsh/workbench/src/ptilo/reader_entry/index.ts`（新增）
- `nsh/workbench/src/ptilo/reader_entry/readerEntryAdapter.test.ts`（新增）
- `nsh/migration/handoffs/20261231-1025_hel-nsh86-to-coordinator_v29-r238j-reader-entry-adapter.md`（本交接文件）
