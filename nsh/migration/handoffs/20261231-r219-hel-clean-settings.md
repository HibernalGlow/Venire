# R219-HEL-CLEAN-SETTINGS 回执

- **任务 ID**：`V29-R219-HEL-CLEAN-SETTINGS`（设置页禁用 NSH API 闭环清理，8 文件）
- **日期**：2026-12-31
- **状态**：8 文件静态复核 **0 真实残留**（无需修改源码）；定向测试实跑受环境阻塞，**未标 `VERIFIED`**
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261231-r219-hel-clean-settings.md`；未修改任何源码文件、动态页/首页/共享热点文件、`vendor/` 或 `.nsh/`；未执行 `git commit`。
- **并行改动保护**：`git status --short` 显示以下 5 个文件存在既有未提交改动（`M`），本轮均未修改或覆盖：`PtiloSettingsPage.tsx`、`ptilo_settings_page_shared.tsx`、`ptilo_settings_page_visuals.tsx`、`ptilo_settings_page_visuals_parts.tsx`、`WidgetSettingsHarness.tsx`。

## 1. 8 个互不冲突文件静态复核结果

检查项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、非 string `accessibilityLabel`（函数形式 `() =>`）、`<Image fit=>`、`style={{ ... }}` 内裸色值 token 字符串。

| # | 文件 | 行数 | 禁用 API 命中 | 说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 561 | 0 | L382 跨行正则命中实为 `<FreyaWidgetBoard ... titleFor={id => SECTION_BY_ID[id as PtiloSettingSectionId]?.title ?? id}>` lambda 参数，非 JSX `id=`；18 处 `accessibilityLabel` 均为 `string` / 模板字符串 / 纯字符串三元；6 处 token 字符串均为 `nsh-m3` `ColorRole` prop |
| 2 | `nsh/workbench/pages/ptilo_settings_board.ts` | 28 | 0 | 全量零命中 |
| 3 | `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | 170 | 0 | 51 处 token 字符串均为分区元数据键或 `resolveAccent`/`resolveSectionBg` 映射比较分支，非 CSS `style` 裸色值 |
| 4 | `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` | 426 | 0 | 2 处 `accessibilityLabel` 均为模板字符串；13 处 token 字符串均为 `nsh-m3` `ColorRole` prop |
| 5 | `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` | 512 | 0 | 8 处 `accessibilityLabel` 均为 `string` / 模板字符串 / `a11yToggleLabel(...): string`；`containerColor`/`contentColor` 为 `nsh-m3` `ColorRole` prop |
| 6 | `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 177 | 0 | 全量零命中 |
| 7 | `nsh/workbench/SettingsStagePreviewShowcase.tsx` | 410 | 0 | 1 处 `accessibilityLabel` 为模板字符串 |
| 8 | `nsh/workbench/WidgetSettingsHarness.tsx` | 4 | 0 | 全量零命中 |

## 2. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，`Data dir: /Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`
   - 退出码：`0`
   - 输出：`nsh 0.11.1 (9b9260c)`。
3. Python 静态扫描上述 8 文件
   - 退出码：`0`
   - 结果：真实禁用 API 残留 **0**。
4. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`，未显式加 `PATH`）
   - 退出码：`1`
   - 错误：`error run cargo metadata: No such file or directory (os error 2)`。
5. `export HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"; CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
6. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（执行 `ptilo_settings_board.test.ts`）
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。
7. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsStagePreviewShowcase.test.tsx`（`cwd`: `nsh/workbench`，未显式加 `PATH`）
   - 退出码：`1`
   - 错误：`error run cargo metadata: No such file or directory (os error 2)`。

## 3. 剩余步骤与交接

- 本批 8 个设置页相关文件已确认 **0 真实禁用 NSH API 残留**，未产生源码变更。
- 截图对比（`compare_parity.py`）未执行：本轮为纯禁用 API 清理核查任务且定向 `nsh test` 受环境阻塞。
- 如需补齐 `VERIFIED` 证据，请在无 `os error 17` 的宿主直连终端或具备有效 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts
  ```
  并将退出码 `0` 输出与对应截图/四联图路径（若卡面要求）回填后再标 `VERIFIED`。
