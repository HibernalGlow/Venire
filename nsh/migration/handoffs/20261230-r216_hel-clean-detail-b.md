# V29-R216-HEL-CLEAN-DETAIL-B 回执

- **日期**：2026-12-30
- **任务**：【V29-R216-HEL-CLEAN-DETAIL-B】详情组件禁用 NSH API 闭环清理 B（`nsh/packages/venire-ui/src/components/detail/` 后 8 个文件）
- **状态**：静态复核零残留，**未标记 VERIFIED**（`nsh test` 被沙盒 `HOME`/文件系统错误与 `ZERON_RUN_FILE` 缺失阻塞，未跑 Flutter/NSH 四联图对比，未执行 `git commit`）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）

## 扫描范围与静态复核结果

`nsh/packages/venire-ui/src/components/detail/` 共 110 个文件（不含 `.nsh/`、`translation/` 目录）。按文件名字母序取后 8 个文件（与批次 A 前 8 文件完全不重叠）：

| # | 文件 | 行数 | 扫描前命中（禁用 API） | 本轮改动 | 扫描后残留 |
| ---: | --- | ---: | ---: | --- | ---: |
| 1 | `ptilo_site_detail.tsx` | 400 | 0 | 无 | 0 |
| 2 | `ptilo_site_detail_sections.tsx` | 277 | 0 | 无 | 0 |
| 3 | `ptilo_tag_category_badges.tsx` | 194 | 0 | 无 | 0 |
| 4 | `ptilo_tag_meaning_sheet.tsx` | 396 | 0 | 无 | 0 |
| 5 | `ptilo_ugoira_settings.tsx` | 115 | 0 | 无 | 0 |
| 6 | `reader_detail_adapter_contract.ts` | 368 | 0 | 无 | 0 |
| 7 | `side_detail_media_parity.tsx` | 700 | 0 | 无 | 0 |
| 8 | `side_detail_shell_parity.tsx` | 528 | 0 | 无 | 0 |

### 逐项检查结果

- `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `onCleanup` / `numberOfLines`：**0**
- `accessibilityRole` / JSX `id=` / `key=` / `source={{` / `fit=` / `<Image`：**0**
- `errorContainer` / `onErrorContainer` / `outline`（token，排除 `outlineVariant`）：**0**
- 裸颜色 token 字符串（`surface`、`onSurface`、`primary` 等）与硬编码 hex 颜色：**0**
- `accessibilityLabel`：共 29 处（`ptilo_site_detail.tsx` 3、`ptilo_site_detail_sections.tsx` 3、`ptilo_ugoira_settings.tsx` 1、`side_detail_media_parity.tsx` 12、`side_detail_shell_parity.tsx` 10），逐一核对均为 `string` 表达式；其中 2 处多行表达式已 `view_file` 人工复核：
  - `ptilo_site_detail_sections.tsx:L223`：三元模板字符串（`string`）
  - `side_detail_media_parity.tsx:L262`：`props.indicatorSemanticsLabel ? ... : \`...\``（`string`）
- 补充说明：上述 4 个文件（`ptilo_site_detail.tsx`、`ptilo_site_detail_sections.tsx`、`ptilo_tag_category_badges.tsx`、`ptilo_tag_meaning_sheet.tsx`）仍使用 `import { Show } from "nsh"`。`<Show>` 不在本批禁用清单（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/`id=`/`errorContainer`/`onErrorContainer`/`outline`/`fit=`/裸 token）内，故保持未改。

### 关联测试文件（引用本批模块）

- `nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx` → `ptilo_ugoira_settings`
- `nsh/workbench/Nsh73UgoiraContract.test.ts` → `ptilo_ugoira_settings`
- `nsh/workbench/Nsh62ReaderDetailContract.test.ts` → `reader_detail_adapter_contract`
- `nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts` → `reader_detail_adapter_contract`
- `nsh/packages/reader-kit/src/rossi/rossi_reader_r65_closed_loop.test.ts` → `reader_detail_adapter_contract`
- `nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts` → `reader_detail_adapter_contract`

## 已执行验证与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. Python 静态正则复核（后 8 个文件，禁用 API + 裸 token + hex + `Image` + `nsh` 导入）
   - 退出码：`0`
   - 结果：8 个文件合计 **0 命中**
3. `git status --short -- nsh/packages/venire-ui/src/components/detail/`
   - 退出码：`0`
   - 结果：无未提交变更
4. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx`
   - 退出码：`1`
   - 错误：`error nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx: no app around it (an App.tsx or nsh.json)`
5. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts`
   - 退出码：`1`
   - 错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（沙盒默认 `HOME` 指向 `/Users/glow/.gemini/users/user1`）
6. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts`
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`
7. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（运行 `nsh test`）
   - 退出码：`1`
   - 错误：`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`
8. `/opt/homebrew/bin/bun test nsh/workbench/Nsh73UgoiraContract.test.ts nsh/workbench/Nsh62ReaderDetailContract.test.ts`
   - 退出码：`1`
   - 错误：`error: Cannot find module 'nsh/test'`（需由 NSH 运行时测试命令执行）

## 边界核查

- 仅新增本回执文件 `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`
- 未修改本批 8 个源文件（静态检查已零残留）
- 未触碰其他批次、共享热点文件或 `vendor/`，未执行 `git commit`

## 剩余步骤

- 需在真实宿主环境（非沙盒 `HOME` 且具备 `ZERON_RUN_FILE` 或直接宿主机终端）排查 `nsh test` 的 `File exists (os error 17)`，并执行 `nsh/workbench/Nsh73UgoiraContract.test.ts` 与 `nsh/workbench/Nsh62ReaderDetailContract.test.ts`。
- 缺 `nsh test` 通过证据与 Flutter/NSH 四联图（`compare_parity.py`）对比证据前，保持非 `VERIFIED` 状态。

## R217E 独立复核补充（2026-12-30）

- **静态扫描复核**：按字母序重新核验后 8 个文件（`ptilo_site_detail.tsx`、`ptilo_site_detail_sections.tsx`、`ptilo_tag_category_badges.tsx`、`ptilo_tag_meaning_sheet.tsx`、`ptilo_ugoira_settings.tsx`、`reader_detail_adapter_contract.ts`、`side_detail_media_parity.tsx`、`side_detail_shell_parity.tsx`），禁用 API 零残留（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`onCleanup`/`numberOfLines`/`accessibilityRole`/JSX `id=`/JSX `key=`/`source={{`/`<Image`/`fit=`/`errorContainer`/`onErrorContainer`/`outline` token/硬编码 hex/裸颜色 token/函数式 `accessibilityLabel` 均为 `0`）。
  - `side_detail_shell_parity.tsx` 中的 4 处 `id=` 与 1 处 `key=` 文本命中均为普通 JS/TS 属性访问或赋值（`this.id = init.id`、`t.id === openMenuTabId()`、`tab.id === props.activeTabId`、`e.key === "Enter"`），非 JSX 属性。
- **环境与测试复跑**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
  - `git status --short -- nsh/packages/venire-ui/src/components/detail/` → 退出码 `0`（无未提交变更）。
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts` → 退出码 `1`（`error File exists (os error 17)`）。
  - `printf '{"command":"...nsh test..."}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → 退出码 `1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）。
- **结论**：本批 8 个文件源码无需修改，维持非 `VERIFIED` 状态；未执行 `git commit`。

## R217G 独立复核补充（2026-12-30）

- **静态扫描复核**：重新按文件名字母序枚举 `nsh/packages/venire-ui/src/components/detail/`（共 110 个文件，不含子目录），确认后 8 个文件与批次 A（前 8 个文件）完全不重叠，禁用 API 扫描合计 **0 命中**：
  - `ptilo_site_detail.tsx`（400 行）：0 命中，`accessibilityLabel` 动态表达式 3 处均为 `string`
  - `ptilo_site_detail_sections.tsx`（277 行）：0 命中，`accessibilityLabel` 动态表达式 2 处均为 `string`
  - `ptilo_tag_category_badges.tsx`（194 行）：0 命中
  - `ptilo_tag_meaning_sheet.tsx`（396 行）：0 命中
  - `ptilo_ugoira_settings.tsx`（115 行）：0 命中，`accessibilityLabel` 动态表达式 1 处均为 `string`
  - `reader_detail_adapter_contract.ts`（368 行）：0 命中
  - `side_detail_media_parity.tsx`（700 行）：0 命中，`accessibilityLabel` 动态表达式 8 处均为 `string`
  - `side_detail_shell_parity.tsx`（528 行）：0 命中，`accessibilityLabel` 动态表达式 9 处均为 `string`
- **检查命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
  - Python 静态扫描脚本 + `git status --short -- nsh/packages/venire-ui/src/components/detail/` → 退出码 `0`（仅见 `M nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`，属批次 A / 他批既有改动，本批 8 文件干净未改）
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx` → 退出码 `1`（`error nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx: no app around it (an App.tsx or nsh.json)`）
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts` → 退出码 `1`（`error File exists (os error 17)`）
- **边界与结论**：本批 8 个文件源码无需改动，仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`，未执行 `git commit`。因 `nsh test` 被 `no app around it` / `File exists (os error 17)` 阻塞且未完成 Flutter/NSH 四联图对比（`compare_parity.py`），维持 **非 VERIFIED** 状态。

## R217J 独立复核补充（2026-12-30）

- **目录关联与环境**：已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`；`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- **静态扫描复核**：按文件名字母序取 `nsh/packages/venire-ui/src/components/detail/`（共 110 个文件，不含子目录）后 8 个文件，与批次 A（前 8 文件）不重叠，禁用 API、裸颜色 token 与硬编码 hex 扫描合计 **0 命中**：
  - `ptilo_site_detail.tsx`（400 行）：0 命中（`a11yLabels=3`，`<Show>=20`）
  - `ptilo_site_detail_sections.tsx`（277 行）：0 命中（`a11yLabels=3`，`<Show>=6`）
  - `ptilo_tag_category_badges.tsx`（194 行）：0 命中（`a11yLabels=0`，`<Show>=2`）
  - `ptilo_tag_meaning_sheet.tsx`（396 行）：0 命中（`a11yLabels=0`，`<Show>=26`）
  - `ptilo_ugoira_settings.tsx`（115 行）：0 命中（`a11yLabels=1`，`<Show>=0`）
  - `reader_detail_adapter_contract.ts`（368 行）：0 命中（`a11yLabels=0`，`<Show>=0`）
  - `side_detail_media_parity.tsx`（700 行）：0 命中（`a11yLabels=12`，`<Show>=0`）
  - `side_detail_shell_parity.tsx`（528 行）：0 命中（`a11yLabels=10`，`<Show>=0`）
- **已执行命令与退出码**：
  - `git status --short -- nsh/packages/venire-ui/src/components/detail/` → 退出码 `0`（仅见 `M nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`，本批 8 文件干净未改）
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx` → 退出码 `1`（`error nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx: no app around it (an App.tsx or nsh.json)`）
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts` → 退出码 `1`（`error File exists (os error 17)`，仓库根目录与 `nsh/workbench` 目录复测一致）
  - `printf '{"command":"echo ok"}\n' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → 退出码 `1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）
- **边界与结论**：本批 8 个文件源码无需改动，仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`，未执行 `git commit`。因 `nsh test` 阻塞且缺 Flutter/NSH 四联图对比（`compare_parity.py`），维持 **非 VERIFIED** 状态。

## R217K 独立复核补充（2026-12-30）

- **目录关联与环境**：已主动发起并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`；`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- **静态扫描复核**：按文件名字母序枚举 `nsh/packages/venire-ui/src/components/detail/`（共 110 个文件，不含子目录），确认后 8 个文件与批次 A（前 8 个文件）无重叠，禁用 API、裸颜色 token 与硬编码 hex 合计 **0 命中**：
  - `ptilo_site_detail.tsx`（400 行）：0 命中（`a11yLabel=3`，`<Show>=10`）
  - `ptilo_site_detail_sections.tsx`（277 行）：0 命中（`a11yLabel=3`，`<Show>=3`）
  - `ptilo_tag_category_badges.tsx`（194 行）：0 命中（`a11yLabel=0`，`<Show>=1`）
  - `ptilo_tag_meaning_sheet.tsx`（396 行）：0 命中（`a11yLabel=0`，`<Show>=13`）
  - `ptilo_ugoira_settings.tsx`（115 行）：0 命中（`a11yLabel=1`，`<Show>=0`）
  - `reader_detail_adapter_contract.ts`（368 行）：0 命中（`a11yLabel=0`，`<Show>=0`）
  - `side_detail_media_parity.tsx`（700 行）：0 命中（`a11yLabel=12`，`<Show>=0`）
  - `side_detail_shell_parity.tsx`（528 行）：0 命中（`a11yLabel=10`，`<Show>=0`）
  - 逐行核查全部 29 处 `accessibilityLabel=` 表达式，均为 `string` 表达式。
- **已执行命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - Python 静态扫描 + `accessibilityLabel` 逐行复核 → 退出码 `0`（禁用残留 `0`）
  - `git status --short -- nsh/packages/venire-ui/src/components/detail/` → 退出码 `0`（仅见 `M DetailLaneBPrimitives.tsx` 与 `M ptilo_detail_download_feedback.tsx`，非本批 8 文件）
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh73UgoiraContract.test.ts` → 退出码 `1`（`error File exists (os error 17)`，仓库根目录与 `nsh/workbench` 目录复测一致）
  - `printf '{"command":"echo ok"}\n' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → 退出码 `1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）
- **边界与结论**：本批 8 个文件源码无需修改，仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`，未执行 `git commit`。因 `nsh test` 阻塞且缺 Flutter/NSH 四联图对比（`compare_parity.py`），维持 **非 VERIFIED** 状态。

## V29-R218 独立复核补充（2026-12-30）

- **目录关联与环境**：已申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（`NEWLY_CONNECTED`）；`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- **静态扫描复核**：按 `UTF-8`/`LC_ALL=C` 文件名字母序枚举 `nsh/packages/venire-ui/src/components/detail/`（共 110 个文件，不含子目录），确认后 8 个文件与批次 A（前 8 个文件）零重叠（`overlap: set()`），禁用 API（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/JSX `id=`/`errorContainer`/`onErrorContainer`/`outline` token/`fit=`/`<Image`/裸颜色 token/硬编码 hex/函数式 `accessibilityLabel`）合计 **0 命中**：
  - `ptilo_site_detail.tsx`（400 行）：0 命中（`Show=10`，`a11yLabel=3`）
  - `ptilo_site_detail_sections.tsx`（277 行）：0 命中（`Show=3`，`a11yLabel=3`）
  - `ptilo_tag_category_badges.tsx`（194 行）：0 命中（`Show=1`，`a11yLabel=0`）
  - `ptilo_tag_meaning_sheet.tsx`（396 行）：0 命中（`Show=13`，`a11yLabel=0`）
  - `ptilo_ugoira_settings.tsx`（115 行）：0 命中（`Show=0`，`a11yLabel=1`）
  - `reader_detail_adapter_contract.ts`（368 行）：0 命中（`Show=0`，`a11yLabel=0`）
  - `side_detail_media_parity.tsx`（700 行）：0 命中（`Show=0`，`a11yLabel=12`）
  - `side_detail_shell_parity.tsx`（528 行）：0 命中（`Show=0`，`a11yLabel=10`）
  - 逐行复核全部 29 处 `accessibilityLabel=`，均为 `string` 表达式。
- **已执行命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - Python 静态扫描（后 8 文件禁用 API + 裸 token + hex + `a11yLabel`）→ 退出码 `0`（`TOTAL_BANNED_HITS=0`）
  - `git status --short -- nsh/packages/venire-ui/src/components/detail/` → 退出码 `0`（仅见 `M DetailLaneBPrimitives.tsx` 与 `M ptilo_detail_download_feedback.tsx`，非本批 8 文件）
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh73UgoiraContract.test.ts`（Cwd: `nsh/workbench`）→ 退出码 `1`（stderr: `error File exists (os error 17)`）
  - `printf '{"command":"echo ok"}\n' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → 退出码 `1`（stderr: `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）
- **边界与结论**：本批 8 个文件源码无需改动，仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`，未执行 `git commit`。因 `nsh test` 被 `File exists (os error 17)` 阻塞、`zeron tool call run_command` 缺 `ZERON_RUN_FILE` 且未完成 Flutter/NSH 四联图对比（`compare_parity.py`），维持 **非 VERIFIED** 状态。
