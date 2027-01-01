---
id: 20270101-r241b_hel-feat-nsh46-verify
from: v29-r241b-hel-feat-nsh46
to: coordinator
task: NSH-46
type: verification-and-bugfix-handoff
status: partial
created: 2027-01-01 14:15
---

# V29-R241B-HEL-FEAT-NSH46 — 小说阅读器 Rust Core 实测闭环与 UI 崩溃修复回执

- **唯一标记**：`V29-R241B-HEL-FEAT-NSH46`
- **任务卡**：`backlog/tasks/nsh-46 - 小说阅读器-Rust-Core-接入-NSH-Rust-分页与解析-宿主字体测量-兼容-Flutter.md`
  - `id`: `NSH-46` | `status`: `To Do` | `priority`: `medium` | `dependencies`: `[NSH-43, NSH-44]`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **执行通道**：本机 `client:run_command`（Rust 单测）+ 独立 Paseo 工作区 `NSH-46 Novel Rust Core Verify`（终端 `nsh46-verify`，因 Zeron 返回 `HTTP 403: bearer token belongs to a different agent process`，且沙箱内 `nsh test` dev server 报 `os error 1`）
- **变更边界**：
  - 修复 1 处真实运行时崩溃：`nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx`（第 390、392、459 行 `theme().colors().onSecondaryContainer` → `theme().colors.onSecondaryContainer`）
  - 新增本独立交接文件：`nsh/migration/handoffs/20270101-r241b_hel-feat-nsh46-verify.md`
  - 刷新 2 张真实 NSH 截图：`nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png`、`novel_reader_light.png`
  - 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 或系统设置，未执行 `git commit`。

## 1. 实测命令与退出码

| # | 命令 / 环境 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `df -h /Users/glow` | `0` | `/dev/disk3s5 460Gi 420Gi 13Gi 97%`（可用 `13Gi`，无磁盘满阻塞） |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`；但 `zeron tool call run_command --stdin` 返回 `Error: HTTP 403: bearer token belongs to a different agent process`（退出码 `1`） |
| 3 | `cargo test --manifest-path core/venire_novel_core/Cargo.toml --offline`（显式 `CARGO_TARGET_DIR`、`RUSTUP_HOME=/Users/glow/.rustup`、`CARGO_HOME=/Users/glow/.cargo`） | `0` | **16 passed; 0 failed**（`0.06s`），含 `layout_tests::anchor_recovers_with_zero_error_after_font_change`、`layout_tests::cache_makes_relayout_incremental`、`tests::shared_parity_fixture_matches_kotlin_baseline`、`layout_tests::pagination_snapshot` |
| 4 | `cargo test --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml --offline` | `0` | **6 passed; 0 failed**（`0.00s`），含 `open_document_local_txt_and_pixiv_modes_with_close_lifecycle`、`compute_style_key_is_deterministic_and_ignores_non_layout_fields`、`request_measurements_commit_paginate_and_anchor_zero_drift`、`set_document_progress_emits_ok_and_crux_event_with_monotonic_revision` |
| 5 | `build/nsh/nsh-latest/bin/nsh test --target macos --offline ...`（`nsh/workbench`） | `1` | 仓库内二进制为 `nsh 0.11.1 (9b9260c)`，报错：`nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 6 | `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh46LayoutBounds.test.ts NovelFontPaginationEdge.test.ts NovelFacadeAdapter.test.ts NovelFontAdapter.test.tsx NovelNshmPoc.test.tsx`（`nsh/workbench`） | `1` | `/Users/glow/.nsh/bin/nsh` 版本为 `nsh 0.12.0 (7b4d3a7)`；编译到 `nsh-app-nsh-m3-4aa20876-describe` 链接阶段报错：`ort-sys` 在 `--offline` 下无法链接 `libonnxruntime`（`_OrtGetApiBase` 未定义） |
| 7 | Paseo 终端 `nsh46-verify`：`/Users/glow/.nsh/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx`（修复前） | `1` | 捕获真实崩溃：`Error: not a function` at `chrome_and_overlays.tsx:459:75`（`theme().colors()` 误作函数调用） |
| 8 | Paseo 终端 `nsh46-verify`：同上（修复 `chrome_and_overlays.tsx` 3 处 `.colors()` 后） | `0` | **1 passed, 0 failed (`2.8s`)**，重新生成暗色与亮色真实截图 |

## 2. 截图与四联图实测状态

- **已采集并目检的新截图**：
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png`：`2560×1600`，`mean_luma=32.90`（`459,925` bytes）。Expressive `ptiloSage` 暗色阅读界面、顶部返回胶囊、目录面板（`目录 (3)` / `书签 (0)` / `标注 (0)`）、插画占位卡、分页符、底部浮动工具栏与章节进度胶囊均渲染正常。
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png`：`2560×1600`，`mean_luma=235.44`（`463,594` bytes）。**已修复此前 r219g 记录的亮色截图仍偏暗（`L=40.0`）问题**，搜索面板（`搜索正文`、`正则`、`区分大小写`、箭头搜索按钮）与图标颜色渲染清晰。
- **未生成四联图（`compare_parity.py` 未执行，`MAE` / `Match(<=12)` 不适用）**：
  - 原因：经检索 `nsh/migration/screenshots/` 全量目录，`flutter_latest/ptilo/{desktop,mobile}/` 仅存在 `library-novels.png` 与 `shaft-longNovel.png`（小说列表/榜单页）及 `settings-reader.png`（阅读器设置页），**不存在同构的 Flutter `NovelReaderView` 正文阅读器基线图**。严禁将正文阅读器截图与列表页跨页面/跨尺寸混比伪造 `MAE/Match`。

## 3. 架构核对摘要

- `core/venire_novel_core/src/lib.rs`：纯框架无关导出 `anchor`、`document`、`layout`、`marks`、`model`、`parse`、`prefs`、`search`，默认零 FRB 依赖。
- `nsh/workbench/ext/venire-novel-nshm`：独立链接 `core/venire_novel_core`，`NovelFacade` 三阶段测量闭环与 Crux `novel_progress` 修订号投影单测全部通过。
- 本轮改动最小化：仅修复 `chrome_and_overlays.tsx` 3 处 `.colors()` 崩溃。

## 4. 剩余阻塞与下一步（不得标为 `VERIFIED`）

1. **Flutter 同构基线缺失**：需在真实 `vendor/ptilo` 采集 `NovelReaderView` 正文阅读器桌面（`1920×1209`）与移动（`585×1209`）明暗双主题基线后，再运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并回报 `MAE` / `Match(<=12)`。
2. **`nsh/workbench` 离线 `nsh test` 链接 `ort-sys`**：`nsh/workbench` 内 `nsh-app-nsh-m3-4aa20876-describe` 因依赖链引入 `ort-sys` 而缺乏预配置 `ORT_LIB_PATH`（注：本机 `/opt/homebrew/lib/node_modules/@deepseek-ai/dsh/node_modules/sherpa-onnx-darwin-arm64/libonnxruntime.dylib` 存在，需 `coordinator` 决定是否统一配置 `ORT_LIB_PATH` 或拆分零 `ort` 的测试 harness 以跑通 `Nsh46LayoutBounds.test.ts` / `NovelFontPaginationEdge.test.ts` / `NovelFacadeAdapter.test.ts`）。
3. **验证状态保持**：`NSH-46` 维持 `To Do` / `PARTIAL (Rust Core 22/22 pass, NSH Parity Harness 1/1 pass & light-theme fixed, missing Flutter NovelReaderView baseline & workbench ort-sys link config)`。
