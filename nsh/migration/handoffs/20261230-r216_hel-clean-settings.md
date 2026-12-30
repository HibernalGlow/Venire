# R216-HEL-CLEAN-SETTINGS 回执

- **任务 ID**：`V29-R216-HEL-CLEAN-SETTINGS`（设置页禁用 NSH API 闭环清理，8 文件）
- **日期**：2026-12-30
- **状态**：静态复核 **0 残留**（无需改动源码）；定向测试实跑受环境阻塞（**未标 `VERIFIED`**）
- **改动文件**：仅本回执 `nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`；未修改任何源码文件、动态页/首页/共享热点文件、`vendor/`、`.nsh/`；未执行 `git commit`。
- **与并行工作隔离**：`git status --short` 显示 `PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有未提交改动（`M`），本轮未覆盖。

## 1. 范围与逐文件静态复核结果（8 文件）

`nsh/workbench/pages/` 下设置页相关文件共 6 个，补充 `nsh/workbench/` 下 2 个设置预览/harness 文件，合计 8 个互不冲突文件。检查项包括：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、非 string `accessibilityLabel`（函数形式 `() =>`）、`<Image fit=>` 以及 `style={{ ... }}` 内裸 token 色值字符串。

| # | 文件 | 行数 | 禁用 API 命中数 | 说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 554 | 0 | L375 为多行正则误报（`<FreyaWidgetBoard ... titleFor={id => ...}>`），非 JSX `id=` 属性；`containerColor`/`contentColor` 均为 `nsh-m3` 合法 `ColorRole` prop |
| 2 | `nsh/workbench/pages/ptilo_settings_board.ts` | 28 | 0 | 全量零命中 |
| 3 | `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | 168 | 0 | `accent`/`cardBg` 为 `resolveAccent`/`resolveSectionBg` 的元数据映射键，非 CSS `style` 裸色值 |
| 4 | `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` | 415 | 0 | 2 处 `accessibilityLabel` 均为模板字符串（`string`）；`<Badge>`/`<M3Card>` 的 `containerColor`/`contentColor` 为 `nsh-m3` `ColorRole` prop |
| 5 | `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` | 491 | 0 | 10 处 `accessibilityLabel` 均为字符串字面量、纯字符串三元、模板字符串或 `a11yToggleLabel(...): string` |
| 6 | `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 177 | 0 | 全量零命中 |
| 7 | `nsh/workbench/SettingsStagePreviewShowcase.tsx` | 410 | 0 | 全量零命中 |
| 8 | `nsh/workbench/WidgetSettingsHarness.tsx` | 35 | 0 | 全量零命中 |

附加备注（未修改，超出本批页面范围）：
- `nsh/packages/venire-ui/src/components/settings/` 中 `errorContainer`/`onErrorContainer`/`outline` 均为 `settings_tokens.ts` 定义的 `SettingsScheme` 已解析十六进制字段（与 `20261230-r212b_hel-SETTINGS-A.md` 结论一致）。

## 2. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，数据目录 `/Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. Python 静态扫描（上述 8 文件）
   - 退出码：`0`
   - 结果：真实禁用 API 残留 **0**（1 处跨行正则误报已在 L375 人工核实为 `titleFor={id => ...}`）。
3. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetSettings.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
5. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `ptilo_settings_board.test.ts`）
   - 退出码：`1`
   - 错误：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-.../run): No such file or directory (os error 2)`。

## 3. 剩余步骤与交接

- 本批 8 个设置页相关文件已确认无禁用 NSH API 残留，无需代码改动。
- 如需补齐 `VERIFIED` 测试证据，请在无 `os error 17` 锁冲突的宿主直连终端或具有有效 `ZERON_RUN_FILE` grant 的会话执行：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`

## 4. R217 复核补充（`V29-R217-HEL-CLEAN-SETTINGS`，2026-12-30）

- **状态**：8 文件静态复核再次确认 **0 禁用 NSH API 残留**（未改动源码、未提交）；定向测试仍受环境阻塞，**未标 `VERIFIED`**。
- **既有改动保护**：`git status --short` 确认 `WidgetSettingsHarness.tsx`、`PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有 `M` 状态，本轮均未修改或覆盖。
- **本轮实跑命令与结果**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
  2. Python 静态扫描上述 8 文件 → exit `0`，真实禁用 API 残留 **0**（`accessibilityLabel` 表达式均为 `string` / 模板字符串 / `a11yToggleLabel(...): string`；裸 token 命中均为 `nsh-m3` `ColorRole` prop 或 `ptilo_settings_page_shared.tsx` 元数据映射键）。
  3. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts 2>&1 | tail -n 30`（`cwd`: `nsh/workbench`）→ `error File exists (os error 17)`。
  4. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → exit `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **剩余步骤**：请在无 `os error 17` 的宿主直连终端或具备有效 `ZERON_RUN_FILE` grant 的会话中运行 `ptilo_settings_board.test.ts` 并回填退出码 `0` 证据后再标记 `VERIFIED`。

## 5. R217D 复核补充（`V29-R217D-HEL-CLEAN-SETTINGS`，2026-12-30）

- **状态**：8 文件静态复核再次确认 **0 禁用 NSH API 残留**（无需改动源码，未提交）；定向测试仍受环境阻塞，**未标 `VERIFIED`**。
- **既有改动保护**：`git status --short` 确认 `PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有 `M` 状态，本轮均未修改或覆盖。
- **本轮实跑命令与结果**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`）。
  2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）。
  3. Python 深度静态扫描上述 8 文件 → exit `0`，真实禁用 API 残留 **0**：
     - `PtiloSettingsPage.tsx`（561 行）：0 残留，18 处 `accessibilityLabel` 均为 `string` / 模板字符串 / 纯字符串三元，4 处裸 token 为 `nsh-m3` `ColorRole` prop。
     - `ptilo_settings_board.ts`（28 行）：0 残留。
     - `ptilo_settings_page_shared.tsx`（170 行）：0 残留，元数据字段 `accent`/`cardBg` 经 `resolveAccent`/`resolveSectionBg` 解析。
     - `ptilo_settings_page_visuals.tsx`（415 行）：0 残留，2 处 `accessibilityLabel` 均为模板字符串，7 处裸 token 为 `nsh-m3` `ColorRole` prop。
     - `ptilo_settings_page_visuals_parts.tsx`（479 行）：0 残留，9 处 `accessibilityLabel` 均为 `string` / 模板字符串 / `a11yToggleLabel(...): string`，8 处裸 token 为 `nsh-m3` `ColorRole` prop。
     - `rossi/RossiSettingsPanels.tsx`（177 行）：0 残留。
     - `SettingsStagePreviewShowcase.tsx`（410 行）：0 残留，1 处 `accessibilityLabel` 为模板字符串，14 处裸 token 为 `nsh-m3` `ColorRole` prop。
     - `WidgetSettingsHarness.tsx`（39 行）：0 残留。
  4. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（`ptilo_settings_board.test.ts`）→ exit `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
  5. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）→ exit `1`，`error File exists (os error 17)`。
- **剩余步骤**：请在无 `os error 17` 的宿主直连终端或具备有效 `ZERON_RUN_FILE` grant 的会话中运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts` 并回填退出码 `0` 证据后，再标记 `VERIFIED`。

## 6. R217G 复核补充（`V29-R217G-HEL-CLEAN-SETTINGS`，2026-12-30）

- **状态**：8 文件静态复核再次确认 **0 禁用 NSH API 残留**（无需改动源码，未提交）；定向测试仍受环境阻塞，**未标 `VERIFIED`**。
- **既有改动保护**：`git status --short` 确认 `PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有 `M` 状态，本轮均未修改或覆盖，未触碰动态页/首页/共享热点文件。
- **本轮实跑命令与结果**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Data dir: /Users/glow/.zeron`，`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`）。
  2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）。
  3. Python 深度静态扫描上述 8 文件 → exit `0`，真实禁用 API 残留 **0**：
     - `PtiloSettingsPage.tsx`（561 行）：0 残留，19 处 `accessibilityLabel`（0 non-string），`style` 裸 token 0（6 处为 `nsh-m3` `ColorRole` prop）。
     - `ptilo_settings_board.ts`（28 行）：0 残留。
     - `ptilo_settings_page_shared.tsx`（170 行）：0 残留，`style` 裸 token 0（51 处为元数据映射键 `accent`/`cardBg`）。
     - `ptilo_settings_page_visuals.tsx`（423 行）：0 残留，2 处 `accessibilityLabel`（0 non-string），`style` 裸 token 0（13 处为 `nsh-m3` `ColorRole` prop）。
     - `ptilo_settings_page_visuals_parts.tsx`（499 行）：0 残留，9 处 `accessibilityLabel`（0 non-string），`style` 裸 token 0（18 处为 `nsh-m3` `ColorRole` prop）。
     - `rossi/RossiSettingsPanels.tsx`（177 行）：0 残留。
     - `SettingsStagePreviewShowcase.tsx`（410 行）：0 残留，1 处 `accessibilityLabel`（0 non-string），`style` 裸 token 0（14 处为 `nsh-m3` `ColorRole` prop）。
     - `WidgetSettingsHarness.tsx`（39 行）：0 残留。
  4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts 2>&1 | tail -n 30`（`cwd`: `nsh/workbench`）→ `error File exists (os error 17)`（注：因管道接 `tail`，shell 返回 `0`，实际 `nsh test` 报错阻塞）。
  5. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `ptilo_settings_board.test.ts`）→ exit `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **剩余步骤**：请在无 `os error 17` 的宿主直连终端或具备有效 `ZERON_RUN_FILE` grant 的会话中运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts` 并回填退出码 `0` 证据后，再标记 `VERIFIED`。

## 7. R217J 复核补充（`V29-R217J-HEL-CLEAN-SETTINGS`，2026-12-30）

- **状态**：8 文件静态复核再次确认 **0 禁用 NSH API 残留**（无需改动源码，未提交）；定向测试仍受环境阻塞，**未标 `VERIFIED`**。
- **既有改动保护**：`git status --short` 确认 `WidgetSettingsHarness.tsx`、`PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有 `M` 状态，本轮均未修改或覆盖，未触碰动态页/首页/共享热点文件。
- **本轮实跑命令与结果**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Data dir: /Users/glow/.zeron`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
  2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）。
  3. Python 深度静态扫描 8 个目标文件 → exit `0`，真实禁用 API 残留 **0**：
     - `pages/PtiloSettingsPage.tsx`（561 行）：0 残留，5 处动态 `accessibilityLabel`（L183/L187 模板字符串、L352 纯字符串三元、L466/L474 `tr(...)` 字符串），`style` 裸 token 0。
     - `pages/ptilo_settings_board.ts`（28 行）：0 残留。
     - `pages/ptilo_settings_page_shared.tsx`（170 行）：0 残留，`accent`/`cardBg` 均为元数据映射键。
     - `pages/ptilo_settings_page_visuals.tsx`（423 行）：0 残留。
     - `pages/ptilo_settings_page_visuals_parts.tsx`（512 行）：0 残留，4 处动态 `accessibilityLabel`（L40/L54 `a11yToggleLabel(...): string`、L298 字符串拼接、L333 纯字符串三元），`style` 裸 token 0。
     - `pages/rossi/RossiSettingsPanels.tsx`（177 行）：0 残留。
     - `SettingsStagePreviewShowcase.tsx`（410 行）：0 残留。
     - `WidgetSettingsHarness.tsx`（40 行）：0 残留。
  4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）→ exit `1`，`error File exists (os error 17)`。
  5. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `ptilo_settings_board.test.ts`）→ exit `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **剩余步骤**：请在无 `os error 17` 的宿主直连终端或具备有效 `ZERON_RUN_FILE` grant 的会话中运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts` 并回填退出码 `0` 证据后再标记 `VERIFIED`。

## 7. R218 复核补充（`V29-R218-HEL-CLEAN-SETTINGS`，2026-12-31）

- **状态**：8 个互不冲突设置页文件静态复核再次确认 **0 禁用 NSH API 残留**（无需改动源码，未提交）；两组定向测试均受 `os error 17` 阻塞，**未标 `VERIFIED`**。
- **既有改动保护**：`git status --short` 确认 `PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx` 存在既有未提交改动（`M`），本轮均未修改或覆盖，未触碰动态页/首页/共享热点文件。
- **逐文件静态复核结果（8 文件，`TOTAL_RAW_HITS=0`）**：
  - `nsh/workbench/pages/PtiloSettingsPage.tsx`（561 行）：`a11yLabel=19`（均为 `string` / 模板字符串 / 纯字符串三元），禁用 API **0 残留**
  - `nsh/workbench/pages/ptilo_settings_board.ts`（28 行）：`a11yLabel=0`，禁用 API **0 残留**
  - `nsh/workbench/pages/ptilo_settings_page_shared.tsx`（170 行）：`a11yLabel=0`，禁用 API **0 残留**
  - `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`（426 行）：`a11yLabel=2`，禁用 API **0 残留**
  - `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx`（512 行）：`a11yLabel=8`，禁用 API **0 残留**
  - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`（177 行）：`a11yLabel=0`，禁用 API **0 残留**
  - `nsh/workbench/SettingsStagePreviewShowcase.tsx`（410 行）：`a11yLabel=1`，禁用 API **0 残留**
  - `nsh/workbench/WidgetSettingsHarness.tsx`（4 行）：`a11yLabel=0`，禁用 API **0 残留**
- **本轮实跑命令与退出码**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`）。
  2. Python 静态扫描（上述 8 文件）→ exit `0`，`TOTAL_RAW_HITS=0`。
  3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）。
  4. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）→ exit `1`，`error File exists (os error 17)`。
  5. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsStagePreviewShowcase.test.tsx`（`cwd`: `nsh/workbench`）→ exit `1`，`error File exists (os error 17)`。
- **补充观察（未改，超出本批页面范围）**：
  - `nsh/packages/venire-ui/src/components/settings/` 中 `errorContainer`/`onErrorContainer`/`outline` 集中在 `RossiOperationBindingEditor.tsx`、`PtiloCardsSettingControls.tsx`、`PtiloDirectTestLeaves.tsx`、`PtiloSettingsBoundLeaves.tsx`、`ptilo_cards_setting_controls.tsx`，字段源自 `settings_tokens.ts` 定义的 `SettingsScheme` 十六进制字段。
- **剩余步骤**：请在无 `os error 17` 锁冲突的宿主直连终端或具备有效 `ZERON_RUN_FILE` grant 的会话中运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（及 `SettingsStagePreviewShowcase.test.tsx`），取得退出码 `0` 证据后再标记 `VERIFIED`。
