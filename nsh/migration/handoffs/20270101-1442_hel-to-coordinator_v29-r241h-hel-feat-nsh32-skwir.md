# V29-R241H-HEL-FEAT-NSH32-SKWIR · NSH-32 Wulfperl/Skwir 本地图库与阅读器侧栏复核与阻塞交接

- **From**: `hel`
- **To**: `coordinator`
- **Task**: `NSH-32`（`backlog/tasks/nsh-32 - Wulfperl-Skwir-内嵌本地图库与阅读器侧栏-Tab.md`，`ordinal: 32000`，`dependencies: []`，原状态 `Done`）
- **Unique Marker**: `V29-R241H-HEL-FEAT-NSH32-SKWIR`
- **Timestamp**: `2027-01-01T14:42:07-08:00`
- **Verdict**: **BLOCKED / PARTIAL EVIDENCE（未标 `VERIFIED`）**

## 1. 环境、磁盘与工具链核验

| 命令 | 退出码 | 实测输出摘要 |
| --- | ---: | --- |
| `df -h / /Users/glow` | `0` | `/System/Volumes/Data`: `460Gi` 总量 / `423Gi` 已用 / **`7.9Gi` 可用（99%）**（未跌破 `<1Gi` 阈值） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`，`Mode: synced` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（stderr 报错） | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`（沙箱限制） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（`nsh-m3` 要求 `nsh 0.12.0`） |
| `/Users/glow/.nsh/bin/nsh --version` | `0`（stderr 报错） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱限制） |
| `uv run --no-project --with pillow python -c "import PIL; print('uv PIL ok', PIL.__version__)"` | `0` | `uv PIL ok 13.0.0` |

## 2. 架构与源码审计结论

1. **现有 Rust Core 切片（均已独立落盘，未重复造轮子）**：
   - `core/venire_state_core/src/domain/skwir_session.rs`（Crux `SkwirSessionEvent -> SkwirSessionState -> SkwirSessionEffect -> SkwirSessionView`：侧栏 keep-alive、`roots_boot_state`、`dir_seq` 防竞态、`selected_tag` / `search_query` / `view_mode`）
   - `core/venire_state_core/src/domain/skwir_archive_isolation.rs`（归档页提取、自然排序、LRU 缓存、Reader 期间输入隔离状态机）
   - `core/venire_state_core/src/domain/skwir_open.rs`（打开契约）
   - `core/venire_state_core/src/domain/skwir_settings_sync.rs`（设置同步）
   - `nsh/workbench/ext/venire-skwir-native/`（仅 `#[cfg(target_os = "macos")]` 注册 `dev.venire/skwir`）
2. **发现的代码回归缺陷（需修复，本轮未越界改动无单测验证的桥接文件）**：
   - `nsh/workbench/src/wulfperlThumbCacheController.ts:14,132` 导入并引用了 `getThumbSchedulerStats`（以及 `planThumbViewportFrame`、`remapThumbCacheShift`），但 `nsh/workbench/src/wulfperlThumbCache.ts` 当前仅导出 `isThumbCacheBridgeAvailable`、`planThumbCacheFrame`、`finishThumbCacheEntry`、`setThumbCacheSmall`、`clearThumbCache`，导致 `bun test nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts` 直接报 `SyntaxError: Export named 'getThumbSchedulerStats' not found`。
3. **热点文件告警（未修改）**：
   - `nsh/workbench/App.tsx` 当前 `711` 行（超出 `AGENTS.md` `<=600` 行上限）。
   - `nsh/workbench/WulfperlSkwirTabView.tsx` 当前 `744` 行（`<=1000` 行，但仍有 `filterWulfperlEntries`、`computeWulfperlThumbPrefetchWindow` 等辅助逻辑位于 `wulfperlTabViewHelpers.ts`）。
4. **重复编号任务卡提醒**：
   - `backlog/tasks/` 下存在两张 `nsh-32` 文件：`nsh-32 - Wulfperl-Skwir-内嵌本地图库与阅读器侧栏-Tab.md`（本任务）与 `nsh-32 - 修复-配置共享-...md`（共享配置任务）。

## 3. 实测验证结果

### 3.1 `bun test`（纯 TS 单测）
- 命令：`bun test` 运行 5 个 Wulfperl/Skwir 相关测试文件，退出码 `0`（总览 **`17 pass, 2 fail/errors, 164 expect() calls`**）：
  - `wulfperlHistorySync.test.ts`：**5/5 PASS**
  - `wulfperlSessionKeepAlive.test.ts`：**8/8 PASS**（含 Rust Core `StateFacade.rossiQuery` 委托用例）
  - `skwirSettingsSyncContract.test.ts`：**4/4 PASS**
  - `nsh106SkwirArchiveIsolation.test.ts`：**ERROR**（`SyntaxError: Export named 'getThumbSchedulerStats' not found in wulfperlThumbCache.ts`）
  - `skwirReaderBridge.test.ts`：**ERROR**（`Cannot find module 'nsh/test'`，需通过 `nsh test` 运行）

### 3.2 四联对照图与截图核验（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）
- 退出码：`0`
- 输出路径：`nsh/migration/screenshots/compare_r241h_nsh32/wulfperl_appkit_vs_gpui_r241h_4panel.png`（`9500×1576`，已通过 `view_file` 目视核验）
- 实测指标：**`MAE=21.71, Match(<=12)=80.1%`**
- 对照原图：
  - 左图（AppKit 原生 `NSView`）：`nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`（`2360×1520`，暗色侧栏内嵌原版 Skwir，`Pictures`，3 项，`3 个项目 · 0 B`）
  - 右图（GPUI Live）：`nsh/migration/screenshots/group_widget_board/live/gpui-wulfperl.png`（`2400×1600`，暗色侧栏内嵌 Wulfperl/Skwir，`主文件夹`，6 项，`6 个项目 · 0 B`）
  - 另有原生独立探针截图已核验：`nsh/migration/screenshots/group_nsh32_skwir_native/nsh/skwir_native.png`（`1920×1440`，`SKWIR_NATIVE_STATUS=ready:dev.venire/skwir`，`Venire > tools > skwir`，`21 个项目 · 70.8 kB`）
- **差异说明**：
  - 本四联图为 **NSH AppKit `NSView` vs NSH GPUI Live** 双实现对比，**并非 Flutter vs NSH 对照**（仓库 `nsh/migration/screenshots/flutter_latest/` 下无 Wulfperl/Skwir Flutter 基线 PNG）。
  - 像素差异（`19.9%` 超过 `<=12` 阈值）主要来自两张实拍图处于不同目录（`Pictures` 3 项 vs `主文件夹` 6 项）、侧栏分区差异（「书签/已保存」vs「标签/网络」）及分辨率差异（`2360×1520` vs `2400×1600`）。

## 4. 明确阻塞路径与待宿主侧补齐步骤

1. **宿主终端阻塞**：
   - `zeron tool call run_command --stdin` 缺少 `ZERON_RUN_FILE`（`os error 2`）。
   - 沙箱内 `paseo` 与 `/Users/glow/.nsh/bin/nsh` 均返回 `Operation not permitted`。
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，无法通过 `nsh-m3` 的 `nsh 0.12.0` 版本校验。
2. **修复 `wulfperlThumbCache.ts` 缺失导出**：
   - 补齐 `planThumbViewportFrame`、`remapThumbCacheShift`、`getThumbSchedulerStats` 导出（或对齐 `wulfperlThumbCacheController.ts`）并复跑 `bun test nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts`。
3. **在具备 `nsh 0.12.0` 与可写 Cargo/ZERON_RUN_FILE 的宿主终端执行**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx`
   - 同上运行 `WulfperlTabViewHelpers.test.ts` 与 `skwirReaderBridge.test.ts`
   - 如需 Flutter vs NSH 像素级四联验收，须先补充同目录、同主题、同尺寸的 Flutter 原版 Wulfperl/Skwir 截图基线并复跑 `compare_parity.py`。
4. **边界确认**：未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`，未修改系统设置或重启应用，未触碰 Telegram / Quill 会话。

任务唯一标记：`V29-R241H-HEL-FEAT-NSH32-SKWIR`
