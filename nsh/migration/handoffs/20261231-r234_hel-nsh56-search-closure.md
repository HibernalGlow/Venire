---
id: 20261231-r234_hel-nsh56-search-closure
from: r234_hel
to: coordinator
task: NSH-56
marker: V29-R234-HEL-NSH56
type: implementation
status: open
created: 2026-12-31 08:15
---

## 摘要

执行 `V29-R234-HEL-NSH56`（核对 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`、`20261229-r81_hel-nsh56-search-audit.md`、`20261229-r83_hel-nsh56-slice1.md` 与 `20261231-r223_hel-nsh78-search-theme.md`）：直接对照 Rust core 源码（`source_and_search.rs`、`search_presets_and_ranking.rs`、`media_and_tools.rs`），补齐 **分组 / 历史 / 预设 / 时间线 / 多站点方言** 真实功能闭环，修复 `booru.search` `tags` 字符串→数组重大契约 bug 与 `mapBooruPost` 归一化缺口，接入 `nsh-m3@0.3.3` 原生组件与动态主题 token（零硬编码 Hex、零禁用 API、零触碰共享热点文件）。因沙盒内 `nsh test` 触发 `error File exists (os error 17)` 且未获本轮新 NSH/浅色 Flutter 实机截图，**严格保持非 `VERIFIED`（`PARTIAL / READY_FOR_HOST_VERIFY`）**。

## 1. 本轮实际完成的功能闭环与 Bug 修复

### 1.1 多站点方言与 Rust `booru.search` 契约修复
- **重大契约 Bug 修复**：核查 `vendor/ptilo/rust/crates/ptilo-engine/src/service/media_and_tools.rs:479` 发现 Rust `booru.search` 要求 `tags: Vec<String>`（数组）及可选 `sort`、`ratings`，而原 `searchBackend.ts` 传 `tags: rawQuery`（字符串）导致 Rust `unwrap_or_default()` 静默丢弃全部标签。
- 新增并导出 `buildBooruSearchParams()`（`searchBackend.ts`），将关键词拆分为 `tags: string[]`、同步传递 `query`、`sort`（`popular_desc`/`date_desc`/`date_asc`）与 `ratings`（`r18Mode === "hide"` → `["safe"]`）；`executeWorksSearch` Booru 分支切换调用该单一真源函数。
- 新增并导出 `normalizeBooruSourceKey()`、`canonicalBooruArtworkId()`、`isExternalRatingR18()` 与 `mapBooruPost()`：修复 `Yande.re` → `booru:yandere:<id>` 归一化、补齐 `authorName`/`nativeId`/`originalUrl`/`totalBookmarks` 字段映射、`raw.isR18` 优先级与 `nsfw`/`r18` 别名。
- `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts` 补齐 `"konachan"` 到 `PtiloSearchSourceId` 与 `PTILO_SEARCH_SOURCES`，消除与 `searchBackend.ts` 的源枚举漂移。

### 1.2 历史与预设时间戳、未读数与按源分组
- 核查 Rust core 确认：
  - `search.history.list`（`source_and_search.rs:314`）已返回 `historyEntries` / `pinnedEntries`（含真实 SQLite `updatedAt`）。
  - `search.presets.list`（`search_presets_and_ranking.rs:96`）已返回 `updatedAt`、`unreadNewCount`、`providerId`。
- `searchBackendTypes.ts` 为 `HistoryItem` 补齐 `updatedAt?: number`，为 `PresetItem` 补齐 `updatedAt?: number`、`unreadCount?: number`，为 `RawBooruPost` 补齐 `nativeId`、`authorName`、`originalUrl`、`totalBookmarks`、`isR18`。
- `searchBackend.ts` `loadSearchHistory()` 优先解析 `historyEntries` / `pinnedEntries` 真实时间戳（兼容旧字符串数组回退）。
- `searchBackendHelpers.ts` `loadSearchPresets()` 解析 `updatedAt` 与 `unreadNewCount`，并按 `providerId` 自动分组为 `Pixiv 预设` / `Danbooru 预设` / `Gelbooru 预设` / `Yande.re 预设` / `Konachan 预设` / `已保存预设`。

### 1.3 主看板分组 / 时间线切换与预设 CRUD 接线
- `nsh/workbench/src/PtiloSearchBoardSections.tsx`：
  - **`presetGroupMode` 真正生效**：`"grouped"` 按源分组并展示计数与未读数（`+N`），支持 `Chip` 关闭删除；`"timeline"` 按 `updatedAt` 降序并调用 `ptiloFormatSearchTimelineTime()` 展示真实时间戳，附「删除」按钮；顶栏新增「保存」按钮。
  - **`historyGroupMode` 真正生效**：`"grouped"` 展示「置顶 / 最近搜索」分组与数量；`"timeline"` 按 `updatedAt` 降序展示时间线列表并保留置顶/取消置顶/删除操作。
- `nsh/workbench/PtiloSearchBoardView.tsx`：接入 `saveSearchPreset`、`deleteSearchPreset` 与 `markSearchPresetRead`（点击预设自动标已读并刷新未读数），所有错误态真实透传至 `presetsError`。

### 1.4 契约单测升级
- `nsh/workbench/Nsh56SearchDialectContract.test.ts`：将原 R81 基线漂移断言升级为修复后的零漂移强断言，直接调用导出的 `normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`isExternalRatingR18`、`mapBooruPost`、`buildBooruSearchParams`，并校验 `HistoryItem.updatedAt`、`PresetItem.updatedAt`/`unreadCount` 与 `PTILO_SEARCH_SOURCES` 含 `konachan`。

## 2. 静态检查与行数红线（实测 `exit 0`）

| 文件 | 行数 | 硬编码 Hex | 禁用 NSH API | 状态 |
| --- | ---: | ---: | --- | --- |
| `nsh/workbench/App.tsx`（未修改） | `555` | - | - | `<= 600` ✅ |
| `nsh/workbench/PtiloSearchBoardView.tsx` | `673` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/workbench/src/PtiloSearchBoardSections.tsx` | `668` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/workbench/search/searchBackend.ts` | `620` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/workbench/search/searchBackendHelpers.ts` | `390` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/workbench/search/searchBackendTypes.ts` | `215` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts` | `226` | `0` | `[]` | `<= 1000` ✅ |
| `nsh/workbench/Nsh56SearchDialectContract.test.ts` | `425` | - | - | `<= 1000` ✅ |

## 3. 命令、退出码与阻塞记录

1. **目录关联**：`client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`。
2. **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`、`Mode: synced`）。
3. **NSH 单测（沙盒 `client:run_command`）**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh56SearchDialectContract.test.ts`（默认沙盒 PATH）→ `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）。
   - 追加 `PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:..."` + `HOME=/Users/glow` + `CARGO_HOME=/Users/glow/.cargo` + `RUSTUP_HOME=/Users/glow/.rustup` → `exit_code: 1`（`error File exists (os error 17)`）。
4. **四联图对比（隔离输出 `r234_*`）**：
   - 托管 `python3 nsh/migration/tools/compare_parity.py ...` → **`exit_code: 0`**：
     - 桌面暗色：`MAE=17.36`, `Match(<=12)=56.5%` → `nsh/migration/screenshots/group_g_search_real/compare/r234_search_desktop_dark_4panel.png`（输入复用 `flutter_latest/ptilo/desktop/tab-search.png` 与 `nsh_latest/assembled_demo_search_desktop_dark.png`，未采集新实机截图）。
     - 移动暗色：`MAE=17.65`, `Match(<=12)=68.8%` → `nsh/migration/screenshots/group_g_search_real/compare/r234_search_mobile_dark_4panel.png`（输入复用 `flutter_latest/ptilo/mobile/tab-search.png` 与 `nsh_latest/assembled_demo_search_mobile_dark.png`）。
     - 浅色桌面/移动：缺失真实 Flutter 搜索页浅色基线，未跨主题混比。

## 4. 变更文件清单

- 修改：`nsh/workbench/search/searchBackendTypes.ts`
- 修改：`nsh/workbench/search/searchBackendHelpers.ts`
- 修改：`nsh/workbench/search/searchBackend.ts`
- 修改：`nsh/workbench/PtiloSearchBoardView.tsx`
- 修改：`nsh/workbench/src/PtiloSearchBoardSections.tsx`
- 修改：`nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`
- 修改：`nsh/workbench/Nsh56SearchDialectContract.test.ts`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r234_search_desktop_dark_4panel.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r234_search_mobile_dark_4panel.png`
- 新增：`nsh/migration/handoffs/20261231-r234_hel-nsh56-search-closure.md`

**未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 5. 宿主待执行验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh56SearchDialectContract.test.ts
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline search/booruCrossSourceContract.test.ts
```
