# V29-R216B / V29-R217K-HEL-CLEAN-DOWNLOADS 回执

- **日期**：2026-12-30
- **任务**：`【V29-R217K-HEL-CLEAN-DOWNLOADS】下载中心禁用 NSH API 闭环清理（8 文件）`
- **状态**：静态复核 **0 真实禁用 API 残留**（本轮新清理 `ptilo_detail_download_feedback.tsx` 共 16 处命中：14 处 `<Show>` 开闭标签 → 三元表达式、2 处 `theme().scheme.errorContainer` / `onErrorContainer` → `error` / `onError`）；定向 `nsh test` 实跑受 `os error 17` 锁冲突阻塞（**未标 `VERIFIED`**）
- **改动范围**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_download_feedback.tsx`（本轮：移除 `Show` 导入、7 组 `<Show>` 改三元、`errorContainer`/`onErrorContainer` 改 `error`/`onError`）
  - 既有 r216b 清理：`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx`、`nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`
  - `nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`（本回执）
  - 未修改 `vendor/`、`flutter/`、`nsh/theme.json`、`ledger/`；未执行 `git commit`。

## 1. 目录核查与范围说明

- `nsh/workbench/pages/` 下匹配 `PtiloDownloadsPage.tsx` 或 `*download*`：**0 个文件**（下载中心 UI 实际位于 `nsh/packages/venire-ui/src/components/downloads/`，共 35 个文件；全 `nsh/` 下载相关 `.ts`/`.tsx` 共 **52 个文件**）。
- 本轮对全部 52 个下载相关文件执行禁用 API 扫描（`<Each>`、`<If>`、`<Show>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`.outline`、`<Image fit=>`、`accessibilityLabel={() => ...}`、裸 token 色值字符串）：
  - **改动前**：
    - `packages/venire-ui/src/components/detail/ptilo_detail_download_feedback.tsx`：**16 处命中**（`Show`: 14, `errorContainer`: 1, `onErrorContainer`: 1）。
    - `packages/venire-ui/src/components/downloads/ptilo_download_models.ts`：6 行纯 TS 数据模型接口字段与十六进制常量值（L168-169、L190-191、L212-213），非 NSH `theme().scheme` 调用，保留以免破坏导出类型契约。
    - 其余 50 个文件（含 8 个 `downloads/` 核心 UI 文件）：**0 命中**。
  - **改动后**：
    - `ptilo_detail_download_feedback.tsx`：**0 命中**。
    - 51 / 52 文件 **0 命中**；仅 `ptilo_download_models.ts` 保留上述 6 行纯 TS 定义。

## 2. 逐文件静态复核结果（8 核心文件 + 跨包清理文件）

| # | 文件 | 本轮改动 | 禁用 API 命中 | 结论 |
| ---: | --- | --- | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx` | 无（已干净） | 0 | 零残留 |
| 2 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 3 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools.tsx` | 无（已干净） | 0 | 零残留 |
| 4 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 5 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 6 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` | 无（已干净） | 0 | 零残留 |
| 7 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_automation_section.tsx` | 无（已干净） | 0 | 零残留 |
| 8 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx` | 无（已干净） | 0 | 零残留 |
| 9 | `nsh/packages/venire-ui/src/components/detail/ptilo_detail_download_feedback.tsx` | 7 组 `<Show>` → 三元，移除 `Show` 导入；`errorContainer`/`onErrorContainer` → `error`/`onError` | 0 | 零残留 |
| 10 | `nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` | 既有 r216b 已清理 `<Each>` | 0 | 零残留 |
| 11 | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx` | 既有 r216b 已清理 `<Each>` | 0 | 零残留 |

> 注：额外核查 `accessibilityLabel={expr}` 全部 64 处动态绑定，无一处使用 `() =>` 函数形式；`.outline` 与 `<Image fit=>` 均为 0 命中。

## 3. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
2. Python 静态扫描（改动前 / 改动后全量 52 个下载相关文件）
   - 退出码：`0`
   - 结果：改动前仅 `ptilo_detail_download_feedback.tsx`（16 处）和 `ptilo_download_models.ts`（6 行纯 TS 类型/常量）有命中；改动后 **51 / 52 文件为 0 命中**。
3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`（`cwd`: `nsh/workbench`，默认沙盒 env）
   - 退出码：`1`
   - 错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 及 rustup 拉取 `nightly-aarch64-apple-darwin` 的 DNS 错误。
4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。

## 4. 剩余步骤

- 待无 `os error 17` 锁冲突的宿主终端补跑定向测试：
  `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`
- 未执行真实 Flutter/NSH 截图与 `nsh/migration/tools/compare_parity.py` 四联图对比（缺 `nsh test` 通过结果及四联图证据前保持非 `VERIFIED`）。

## 5. V29-R217I 复核补录（2026-12-31 01:36 JST）

- **目录核查**：确认 `nsh/workbench/pages/` 下仍无 `PtiloDownloadsPage.tsx` 或 `*download*` 文件；下载中心 UI 位于 `nsh/packages/venire-ui/src/components/downloads/`（35 个文件），全 `nsh/` 下载相关 `.ts`/`.tsx` 共 **52 个文件**。
- **静态复核**：重新运行全量 52 文件正则扫描（`<Each>`/`<If>`/`<Show>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/JSX `id=`/`errorContainer`/`onErrorContainer`/`.outline`/`<Image fit=>`/`accessibilityLabel={() => ...}`/裸 color token 字符串）：
  - 上表 8 个核心下载中心文件均 **0 真实禁用 API 残留**。
  - `ptilo_download_automation_section.tsx`、`ptilo_download_storage_tiles_parts.tsx`、`ptilo_novel_download_studio.tsx`、`ptilo_bulk_download_manager.tsx` 中的 `containerColor`/`contentColor`/`color` 字符串经核查为 `nsh-m3` 组件的 `ColorRole` 类型参数（非裸 CSS 样式值），保持原样以免破坏组件契约。
  - `ptilo_download_models.ts` 保留纯 TS 数据模型字段与十六进制常量定义（非 `theme().scheme` 调用）。
  - 本轮未改动任何源码文件，未执行 `git commit`。
- **命令与退出码**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`；`Engine: not running`、`IPC: not listening on 127.0.0.1:27654`（附 `rpc: cannot read the IPC token ... Operation not permitted (os error 1)` 警告）。
  2. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`（`cwd`: `nsh/workbench`）→ 退出码 `1`，错误：`error File exists (os error 17)`。
- **结论**：静态复核零残留已完成；因定向 `nsh test` 受 `os error 17` 阻塞且缺四联图证据，继续保持非 `VERIFIED`。
