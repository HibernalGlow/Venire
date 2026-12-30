# V29-R217-HEL-CLEAN-LIBRARY 回执

- **日期**：2026-12-30
- **任务**：`【V29-R217-HEL-CLEAN-LIBRARY】书库页禁用 NSH API 闭环清理（8 文件）`
- **状态**：静态复核 **0 残留**（无需改动源码）；定向测试实跑受环境阻塞（**未标 `VERIFIED`**）
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261230-r216_hel-clean-library.md`；未修改任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`ledger/`；未碰动态页/首页/共享热点文件；未执行 `git commit`。

## 1. 目录核查与范围说明

- 扫描 `nsh/workbench/pages/` 下 `PtiloLibraryPage.tsx` 及 `ptilo_library_*`：共 **6 个文件**。
- 为满足本批 **8 个互不冲突文件** 要求，额外纳入 `nsh/workbench/` 下 2 个书库页专用 Harness 文件（`PtiloLibraryButtonsHarness.tsx`、`PtiloLibraryRealDataHarness.tsx`），并顺带交叉复核 2 个配套测试文件（`PtiloLibraryButtons.test.tsx`、`PtiloLibraryRealData.test.tsx`）。
- 边界核查：`git status --short` 显示 `nsh/workbench/pages/ptilo_library_page_shared.tsx` 存在既有未提交改动（`M`），本轮未修改任何源码文件。

## 2. 逐文件静态复核结果（8 文件 + 2 配套测试）

检查项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`（token）、函数形式/非 string `accessibilityLabel`、`<Image fit=>`、`style={{ ... }}` 裸 token 色值字符串、硬编码 hex 色值。

| # | 文件 | 行数 | 禁用 API 命中 | 结论 |
| ---: | --- | ---: | ---: | --- |
| 1 | `nsh/workbench/pages/PtiloLibraryPage.tsx` | 402 | 0 | 零残留 |
| 2 | `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` | 408 | 0 | 零残留（L242 `<Image>` 使用 `style.objectFit: "cover"`，无 `fit=`） |
| 3 | `nsh/workbench/pages/ptilo_library_page_sections.tsx` | 504 | 0 | 零残留 |
| 4 | `nsh/workbench/pages/ptilo_library_page_sections_parts.tsx` | 456 | 0 | 零残留 |
| 5 | `nsh/workbench/pages/ptilo_library_page_shared.tsx` | 365 | 0 | 零残留（保留既有 `git status` 状态 `M`，未改） |
| 6 | `nsh/workbench/pages/ptilo_library_page_views.tsx` | 589 | 0 | 零残留 |
| 7 | `nsh/workbench/PtiloLibraryButtonsHarness.tsx` | 133 | 0 | 零残留 |
| 8 | `nsh/workbench/PtiloLibraryRealDataHarness.tsx` | 170 | 0 | 零残留 |
| - | `nsh/workbench/PtiloLibraryButtons.test.tsx`（配套测试） | 81 | 0 | 零残留 |
| - | `nsh/workbench/PtiloLibraryRealData.test.tsx`（配套测试） | 90 | 0 | 零残留 |

### 复核补充说明

- 多行 `accessibilityLabel` 表达式已全部核验：`PtiloLibraryPage.tsx`（2 处）、`ptilo_library_page_fixtures.tsx`（3 处）、`ptilo_library_page_sections.tsx`（23 处）、`ptilo_library_page_sections_parts.tsx`（9 处）、`ptilo_library_page_views.tsx`（16 处）均为 `tr(...)` / 模板字符串 / 三元 `string` 表达式，无函数形式 `() => ...`。
- 全批 8 文件 + 2 配套测试均无 `<Show>`、`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`outline`、硬编码 hex 色值或裸 token 字符串残留。

## 3. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，数据目录 `/Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. Python 静态扫描 + 多行正则深度复核（上述 8 文件 + 2 配套测试）
   - 退出码：`0`
   - 结果：合计 **0 命中**。
3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryButtons.test.tsx`（`cwd`: `nsh/workbench`，默认沙盒环境）
   - 退出码：`1`
   - 错误：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`，且 rustup 尝试拉取 `nightly-aarch64-apple-darwin` 失败（沙盒无 DNS）。
4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryButtons.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`（与同日 `r216` / `r216b` 清理批次阻塞一致）。
5. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `PtiloLibraryButtons.test.tsx`）
   - 退出码：`1`
   - 错误：`Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`。
6. `git status --short -- nsh/workbench/pages/PtiloLibraryPage.tsx nsh/workbench/pages/ptilo_library_page_*.tsx nsh/workbench/PtiloLibrary*`
   - 退出码：`0`
   - 输出：`M nsh/workbench/pages/ptilo_library_page_shared.tsx`

## 4. 剩余步骤

- 本批 8 个书库页文件（及 2 个配套测试）静态复核已确认 **0 禁用 API 残留**，无需修改源码。
- 本轮未执行真实 Flutter/NSH 截图与 `nsh/migration/tools/compare_parity.py` 四联图生成；缺 `nsh test` 通过结果与四联图证据前，保持非 **`VERIFIED`**。
- 待无 `os error 17` 锁冲突的宿主终端或具备有效 `ZERON_RUN_FILE` grant 的会话补跑：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryButtons.test.tsx`
  （及按需补跑 `PtiloLibraryRealData.test.tsx`）。
