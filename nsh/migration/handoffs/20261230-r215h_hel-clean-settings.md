# R215H-HEL-CLEAN-SETTINGS 回执

- **任务 ID**：`V29-R215H-HEL-CLEAN-SETTINGS`（设置页禁用 NSH API 清零）
- **日期**：2026-12-30
- **状态**：静态复核 **0 残留**（无需改动源码）；单元测试实跑受沙箱/Zeron grant 文件阻塞（未标 `VERIFIED`）
- **改动文件**：仅本回执 `nsh/migration/handoffs/20261230-r215h_hel-clean-settings.md`；未改动源码、动态页/首页/共享热点文件、`vendor/`、`.nsh/`；未执行 `git commit`。

## 1. 范围与逐文件静态复核结果

匹配 `nsh/workbench/pages/ptilo_settings*` 共 4 个文件。检查项包括：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`errorContainer`、`onErrorContainer`、`outline`、JSX `id=`、非 string `accessibilityLabel`、`<Image fit=>`，并附加排查 `onCleanup`、`numberOfLines`。

| 文件 | 行数 | 禁用 API 命中数 | 说明 |
| --- | ---: | ---: | --- |
| `nsh/workbench/pages/ptilo_settings_board.ts` | 28 | 0 | L20 `section.id === "cards"` 为 JS 属性比较，非 JSX `id=` 属性 |
| `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | 168 | 0 | 全量零命中 |
| `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` | 419 | 0 | L191、L260 的 `accessibilityLabel` 均为模板字符串（`string`） |
| `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` | 491 | 0 | 10 处 `accessibilityLabel` 均为字符串字面量、纯字符串三元、模板字符串或 `a11yToggleLabel(...): string`（L25 定义返回类型为 `string`） |

附加只读复核（未修改）：
- `nsh/workbench/pages/PtiloSettingsPage.tsx`：0 命中
- `nsh/workbench/ptilo_settings_board.test.ts`：0 命中

静态扫描命令退出码：`0`

## 2. 命令执行与阻塞记录

1. `zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，数据目录 `/Users/glow/.zeron`（IPC 未监听 `127.0.0.1:27654`）。
2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/ptilo_settings_board.test.ts`
   - 退出码：`1`
   - 错误：沙箱默认 `$HOME` 指向 `/Users/glow/.gemini/users/user1/`，导致 `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 且触发 DNS 解析失败。
3. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
4. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `ptilo_settings_board.test.ts`）
   - 退出码：`1`
   - 错误：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-.../run): No such file or directory (os error 2)`。

## 3. 剩余步骤

- 本批 4 个 `nsh/workbench/pages/ptilo_settings*` 文件已无禁用 NSH API 残留，无需代码修改。
- 如需补充 `ptilo_settings_board.test.ts` 实跑退出码 `0` 的证据，请在具备有效 Zeron grant 文件或宿主直连终端环境执行：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`
