# V29-R216B-HEL-CLEAN-DOWNLOADS 回执

- **日期**：2026-12-30
- **任务**：`【V29-R216B-HEL-CLEAN-DOWNLOADS】下载中心禁用 NSH API 闭环清理（8 文件）`
- **状态**：静态复核 **0 残留**（无需改动源码）；定向测试实跑受环境阻塞（**未标 `VERIFIED`**）
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`；未修改任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`ledger/`；未执行 `git commit`。

## 1. 目录核查与范围说明

- 扫描 `nsh/workbench/pages/` 下 `PtiloDownloadsPage.tsx` 及 `ptilo_downloads_*`：**0 个匹配文件**（下载中心 UI 实际位于 `nsh/packages/venire-ui/src/components/downloads/`，共 35 个文件）。
- 延续先前同日回执 `20261230-r209_hel-clean-downloads-each.md`、`20261230-r210_hel-clean-downloads-view.md`、`20261230-r215_hel-clean-downloads.md`，本轮抽取下载中心 8 个核心 UI 文件做全量禁用 API 复核，并对整个 `downloads/` 目录及 `nsh/workbench/*download*` 做交叉扫描。

## 2. 逐文件静态复核结果（8 文件）

检查项：`<Each>`、`<If>`、`<Show>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、函数形式 `accessibilityLabel={() => ...}`、JSX `id=`、`errorContainer`、`onErrorContainer`、`(colors|scheme|c).outline`、`<Image fit=>`、`style={{ ... }}` 裸 token 色值字符串。

| # | 文件 | 行数 | 禁用 API 命中 | 结论 |
| ---: | --- | ---: | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx` | 496 | 0 | 零残留 |
| 2 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_parts.tsx` | 572 | 0 | 零残留 |
| 3 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools.tsx` | 466 | 0 | 零残留 |
| 4 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools_parts.tsx` | 362 | 0 | 零残留 |
| 5 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx` | 372 | 0 | 零残留 |
| 6 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` | 655 | 0 | 零残留 |
| 7 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_automation_section.tsx` | 483 | 0 | 零残留 |
| 8 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx` | 314 | 0 | 零残留 |

### 全目录交叉扫描备注（未改动）

- `ptilo_download_models.ts` L168-169、L190-191、L212-213 保留 6 行 `errorContainer` / `onErrorContainer`：纯 TS 数据模型接口字段与十六进制常量值，非 NSH `theme().scheme` 调用，保留以免破坏导出类型契约。
- `DownloadGlyph.tsx`、`PtiloDownloadProgressParts.tsx`、`PtiloDownloadThumbnailAdapter.tsx`、`ptilo_download_center_tools.tsx` 中的 `"error"` 为图标名/状态字面量；`ptilo_download_storage_tiles_parts.tsx` 中的 `containerColor`/`contentColor` 为 `nsh-m3` 合法 `ColorRole` prop，均非 CSS `style` 裸 token 字符串。
- `nsh/workbench/*download*` 中的 `"error"` 均为任务/面板状态枚举或错误信息键名。

## 3. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，数据目录 `/Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. Python 静态扫描（上述 8 文件 + 全 `downloads/` 目录 + `nsh/workbench/*download*`）
   - 退出码：`0`
   - 结果：本批 8 个核心文件 **0 命中**。
3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`（`cwd`: `nsh/workbench`，默认沙盒环境）
   - 退出码：`1`
   - 错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 及 rustup 试图拉取 `nightly-aarch64-apple-darwin` 的 DNS 错误。
4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`（与 `20261230-r216_hel-clean-settings.md` 阻塞一致）。
5. `zeron tool call run_command --stdin`（执行 `PtiloMeDownloadQueue.test.tsx`）
   - 退出码：`1`
   - 错误：`could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`。

## 4. 剩余步骤

- 本批 8 个下载中心核心文件已静态确认零禁用 API 残留，未修改源码。
- 未执行真实 Flutter/NSH 截图与 `compare_parity.py` 四联图对比；缺 `nsh test` 通过结果及四联图证据前保持非 `VERIFIED`。
- 待无 `os error 17` 锁冲突的宿主终端或具备有效 `ZERON_RUN_FILE` grant 的会话补跑：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`
