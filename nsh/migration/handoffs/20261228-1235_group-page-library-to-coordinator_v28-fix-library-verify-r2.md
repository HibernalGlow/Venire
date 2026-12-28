# V28-FIX-LIBRARY-VERIFY-R2 Handoff

- **Task**: `【V28-FIX-LIBRARY-VERIFY-R2】`
- **Owner**: `group_page_library`
- **Timestamp**: `2026-12-28 12:35 +08:00`
- **Status**: `PARTIAL`（静态类型核对、5 分区代码核对、`nsh check --offline` 与 `nsh build --offline` 全部通过；`nsh test --offline --target macos --headless` 命中 Zeron MCP 120s 单次 RPC 上限，在 `Building the development host for macOS…` 阶段超时，未生成 `nsh/library_*_m3.png`）

## 1. 核对结果

### 1.1 `nsh-m3@0.3.3` 签名与 API 核对
- 核对文件：`nsh/workbench/pages/PtiloLibraryPage.tsx`（1,653 行）对照 `nsh/workbench/.nsh/types/nsh-m3.d.ts`。
- 先前本机修复的 10 处 `IconButton` variant（`filledTonal` → `tonal`，`standard` → `text`）已生效，全文件**零残留** `filledTonal` 或 `IconButton variant="standard"`。
- 全部 `variant` / `size` / `containerColor` 属性值均落在 `nsh-m3@0.3.3` 真实联合类型内（`ButtonVariant`、`ButtonSize`、`ButtonShape`、`ButtonGroupVariant`、`CardVariant`、`ChipVariant`、`TextFieldSize`、`DividerInset`、`IconButtonWidth`）。
- 全部 27 个 Material Symbols 图标（来自 `nsh-m3/icons/rounded` 与 `nsh-m3/icons/rounded-filled`）均已在真实类型声明中确认存在。

### 1.2 五大子分区与真实状态核对
- 覆盖 5 个书库子分区：`收藏`、`策展夹`、`Keep 暂存`、`历史记录`、`本地缓存` 及标签侧栏/筛选条。
- 占位符扫描：`TODO: 0`、`FIXME: 0`、`TBD: 0`、`onPress={() => {}}: 0`、`onPress={undefined}: 0`。
- 回调与共享状态契约：11 个外部回调（`onBack`、`onOpenDetail`、`onToggleBookmark`、`onToggleKeep`、`onRefresh`、`onBatchOrganize`、`onBatchMoveToFolder`、`onClearHistory`、`onCreateFolder`、`onAddSiteTag`、`onRemoveSiteTag`）均已接线，兼容 `LibrarySharedStoreLike` / `LibraryArtworkItem` / `LibraryMirrorStats`。
- **说明**：保留内置离线 fallback fixture（`DEFAULT_BOOKMARKS`、`DEFAULT_GROUPS`、`DEFAULT_FOLDERS`、`DEFAULT_HISTORY`、`DEFAULT_SITE_TAGS`、`DEFAULT_MIRROR_STATS`），仅在宿主未注入真实 props 时用于独立 harness / 离线预览。

## 2. 本轮验证命令与退出码

执行环境：`glow-air`（Zeron CLI MCP `run_command`），NSH 二进制 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh`（`nsh 0.11.1`），工作目录 `nsh/migration/screenshots/group_page_library/`。

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `nsh check --offline` | `0` | `✓ Built the Rust crate nsh-m3 (921ms)`，`✓ No type errors in .` |
| `nsh build --offline` | `0` | `✓ Built the Rust crate nsh-m3 (1.3s)`，`✓ Built App.tsx into .nsh/out (98.2 KB js, 329.4 KB bytecode, 6 assets, 152ms)` |
| `nsh test --offline --target macos --headless`（第 1 轮，含冷编译 `nsh-m3`） | `null` (`timedOut: true`, `120017ms`) | 卡在 `Building the Rust crate nsh-m3…`（后台 `rustc` 仍在编译至 `/Volumes/BOX/nsh-target/debug/build/nsh-m3/`） |
| `nsh test --offline --target macos --headless`（第 2 轮） | `null` (`timedOut: true`, `120029ms`) | `✓ Built the Rust crate nsh-m3 (1m 18s)`，随后进入 `Building the development host for macOS…` 时命中 120s 上限 |
| `nsh test --offline --target macos --headless`（第 3 轮） | `null` (`timedOut: true`, `120018ms`) | 跳过 `nsh-m3`（已缓存），停在 `Building the development host for macOS…` 命中 120s 上限 |

## 3. 阻塞与后续建议

- **阻塞原因**：Zeron MCP `run_command` 单次调用存在硬性 `120s` 超时上限；叠加本机同时运行其他 `nsh build` / `cargo check` 任务，导致 `group_page_library` 的 macOS 开发宿主首次冷编译超过 120s。因此本轮**未生成** `nsh/library_desktop_m3.png` 与 `nsh/library_mobile_m3.png`，无法标为 `VERIFIED`。
- **历史基线保留**：`nsh/library_{desktop,mobile}_r4.png` 及 r4 四联图均原样保留，未覆盖。
- **建议下一步**：
  1. 待本机并行 `cargo check` / `nsh build` 空闲后，在本机终端直接执行（或分步后台日志执行）：
     `cd nsh/migration/screenshots/group_page_library && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless`
  2. 生成 `nsh/library_desktop_m3.png` 与 `nsh/library_mobile_m3.png` 后，用 `nsh/migration/tools/compare_parity.py` 对比 `flutter_latest/ptilo/{desktop,mobile}/tab-library.png` 并回填 `MAE` / `Match(<=12)`。

## 4. 边界核对

- **本轮改动/新增文件**：仅新增本 handoff 文件 `nsh/migration/handoffs/20261228-1235_group-page-library-to-coordinator_v28-fix-library-verify-r2.md`（`PtiloLibraryPage.tsx` 与 `group_page_library/` 无需额外代码修复，维持已通过 `nsh check` / `nsh build` 的状态）。
- **禁改文件未触碰**：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
