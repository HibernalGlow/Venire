# V29-R240Y-HEL-FEAT-NSH106 · Skwir 压缩包条目解析缓存与输入隔离状态机下沉 Rust Core 交接

- **任务标记**：`V29-R240Y-HEL-FEAT-NSH106`
- **任务卡**：`backlog/tasks/nsh-106 - Skwir-压缩包阅读与输入隔离.md`（`ordinal: 106000`，`dependencies: []`，状态保持 `In Progress`，**不得标为 `VERIFIED`**）
- **来源 → 目标**：`hel` → `coordinator`
- **时间**：`2027-01-01T13:55:00-08:00`
- **边界声明**：未触碰任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），仅向 `core/venire_state_core/src/domain/mod.rs` 追加 1 行模块导出；未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram / Quill 会话。

## 1. 本轮架构下沉与代码变更

1. **纯 Rust Core 切片（零 GUI / NSH / Flutter 依赖，Crux Event→Model→Effect→ViewModel）**：
   - 新增 `core/venire_state_core/src/domain/skwir_archive_isolation.rs`：
     - **压缩包条目解析与自然排序**：`is_supported_archive_image_ext`（覆盖 `avif/webp/jpg/jpeg/png/gif/jxl/bmp/heic/heif/tif/tiff`）、`is_ignored_archive_entry`（过滤目录、`__MACOSX/`、`._*`、`.DS_Store`、`Thumbs.db`、`desktop.ini`、`..` 路径穿越与 `\0`）、`natural_cmp`（数字段自然排序，`page2.png` < `page10.png`）与 `parse_archive_pages`。
     - **有界 LRU 压缩包条目缓存**：`SkwirArchiveEntryCache`（默认容量 `16`，记录 `hits` / `misses` / `evictions`，提供 `invalidate(source_path)` 供坏包失效重试）。
     - **输入隔离状态机**：`SkwirInputIsolationState`（单调递增 `revision`，状态 `ActiveBrowser / OpeningReader / Reading / Suspended`）：
       - 在 `OpeningReader` 与 `Reading` 期间阻断 `ContextMenu`、`LongPress`、`FileDrag`、`BrowserPress`、`SearchEdit`、`ScrollWheel`、`KeyNav` 并累计拦截计数；
       - 拒绝过期 `epoch` 的 `ReaderFirstFrame` / `ReaderFailed` / `ExitReader`；
       - 失败时派发 `InvalidateArchiveCache` + `SetNativeSuspended(false)` + `RestoreBrowserContext`；退出时派发恢复原浏览器滚动偏移与选中项；
       - 固化 AC #3 不变量：`show_sidebar_expand_fab` 恒为 `false`；`show_topbar_expand_action` 仅在非 Reader 且侧栏折叠时为 `true`。
     - 补齐 3 项针对性 Rust 单元测试。
   - 在 `core/venire_state_core/src/domain/mod.rs` 追加 `pub mod skwir_archive_isolation;`。
2. **NSH 薄 TS 契约适配与单测**：
   - 新增 `nsh/workbench/src/skwirArchiveIsolation.ts`（镜像 Rust 切片契约，TSX 零平行业务状态）。
   - 新增 `nsh/workbench/src/nsh106ArchiveIsolationCore.test.ts`（验证过滤、自然排序、AC #2 输入隔离与 AC #3 侧栏入口不变量）。

## 2. 实测验证结果

| 运行环境 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| 本机 `glow-air` | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml skwir_` | `0` | **20 passed, 0 failed**（含既有 `skwir_open`/`skwir_session`/`skwir_settings_sync` 与新增切片） |
| 本机 `glow-air` | `... cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib skwir_archive_isolation` | `0` | **3 passed, 0 failed**（`input_isolation_blocks_all_browser_events_and_restores_context`、`parse_archive_pages_filters_junk_and_sorts_naturally`、`archive_cache_hits_lru_evicts_and_invalidates_on_error`） |
| 本机 `glow-air` | `/opt/homebrew/bin/bun test nsh/workbench/src/nsh106ArchiveIsolationCore.test.ts nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts` | `0` | **6 pass, 0 fail, 62 expect() calls** |
| 本机 `glow-air` | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| Paseo 专属工作区 `V29-R240Y-HEL-FEAT-NSH106` / 终端 `nsh106-verify` | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `nsh 0.12.0 (7b4d3a7)` 已越过 `nsh-m3` 版本检查，阻塞于 `ort-sys` 缺少 ONNX Runtime（`libonnxruntime` 未配置；`/opt/homebrew/opt/onnxruntime/lib` 无匹配文件） |
| Paseo 专属工作区 `V29-R240Y-HEL-FEAT-NSH106` / 终端 `nsh106-verify` | `ORT_LIB_PATH=/Users/glow/.local/paseo-cli/node_modules/sherpa-onnx-darwin-arm64 ORT_STRATEGY=system ... /Users/glow/.nsh/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `ort-sys@2.0.0-rc.12: ort-sys could not link to the ONNX Runtime build in .../sherpa-onnx-darwin-arm64` |
| 本机 `glow-air` | `df -h /` | `0` | `/dev/disk3s5` 可用 `19Gi`（已用 96%） |
| 本机 `glow-air` | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 69143`), mode `synced`, IPC 未监听 |

## 3. 具体阻塞与未验证项（严禁标为 VERIFIED）

1. **`nsh test` 链接阻塞**：
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，不满足 `nsh-m3` 的 `nsh 0.12.0` 约束；
   - `~/.nsh/bin/nsh` (`0.12.0`) 在 Paseo 终端内编译 `nsh-app-nsh-m3-4aa20876-describe` 时因离线环境下 `ort-sys v2.0.0-rc.12` 无法链接 `libonnxruntime` 失败（需在本机配置兼容 `ort-sys` 的 `libonnxruntime` / `ORT_LIB_PATH` 或开启在线 `download-binaries`）。
2. **截图与四联图缺失**：
   - `nsh/migration/screenshots/` 下无 `NSH-106` 专属 Flutter / NSH 同尺寸同主题同状态原图与四联图（`compare_parity.py` 未运行，无 `MAE` / `Match(<=12)` 实测值）。
   - AC #1–#4 的真实图形界面双击、右键/长按/拖拽隔离及 760px 断点双向拖动仍待隔离图形环境补验。

## 4. 变更与交接文件

- `core/venire_state_core/src/domain/skwir_archive_isolation.rs`
- `core/venire_state_core/src/domain/mod.rs`（仅追加 1 行导出）
- `nsh/workbench/src/skwirArchiveIsolation.ts`
- `nsh/workbench/src/nsh106ArchiveIsolationCore.test.ts`
- `nsh/migration/handoffs/20270101-1355_hel-to-coordinator_v29-r240y-hel-feat-nsh106.md`

任务唯一标记：`V29-R240Y-HEL-FEAT-NSH106`
