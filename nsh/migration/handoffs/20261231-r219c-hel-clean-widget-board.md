# R219C-HEL-CLEAN-WIDGET-BOARD 回执

- **任务 ID**：`V29-R219C-HEL-CLEAN-WIDGET-BOARD`（小组件系统与设置 Bento 禁用 NSH API 清理，6–8 文件）
- **日期**：2026-12-31
- **状态**：8 个互不冲突文件静态复核 **0 真实禁用 NSH API 残留**（无需修改源码）；定向测试实跑受环境阻塞，**未标 `VERIFIED`**
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261231-r219c-hel-clean-widget-board.md`；未修改任何源码、`vendor/` 或共享热点文件；未执行 `git commit`。
- **并行改动保护**：`git status --short` / `git diff --name-only` 显示 `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx` 与 `VenireWidgetCardShell.tsx` 存在既有未提交改动（`M`），本轮均未修改或覆盖。
- **目录说明**：`nsh/workbench/pages/` 下无 `ptilo_widget*` 文件，对应 Bento 页面选取未修改的 `nsh/workbench/pages/ptilo_discover_page_bento.tsx`。

## 1. 8 个互不冲突文件静态复核结果

扫描项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、非 string `accessibilityLabel`（函数形式 `() =>`）、`<Image fit=>`、`style={{ ... }}` 内裸色值 token 字符串。

| # | 文件 | 行数 | 真实禁用 API 命中 | 说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetInspector.tsx` | 617 | 0 | L202 `<Shape containerColor="primaryContainer" contentColor="onPrimaryContainer">` 为 `nsh-m3` `ColorRole` prop，非 CSS `style` 裸色值 |
| 2 | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetStack.tsx` | 228 | 0 | 全量零命中 |
| 3 | `nsh/packages/venire-ui/src/components/widget_board/board_port.ts` | 32 | 0 | 全量零命中 |
| 4 | `nsh/packages/venire-ui/src/components/widget_board/board_state.ts` | 328 | 0 | 全量零命中（`id ===` 为业务字段比较，非 JSX `id=`） |
| 5 | `nsh/packages/venire-ui/src/components/widget_board/grid_layout.ts` | 492 | 0 | 全量零命中 |
| 6 | `nsh/packages/venire-ui/src/components/widget_board/settings_bento_layout.ts` | 573 | 0 | 全量零命中（`"card"` 为 `WidgetSurfaceStyle` 枚举值） |
| 7 | `nsh/packages/venire-ui/src/components/widget_board/widget_contract.ts` | 544 | 0 | 全量零命中（`"primary"`/`"card"` 等为 TS 联合类型定义） |
| 8 | `nsh/workbench/pages/ptilo_discover_page_bento.tsx` | 520 | 0 | L150 `<DiscoverIcon color="onPrimaryContainer">`、L205/L412 `<DiscoverShapeBadge containerColor="tertiary"|"secondary">` 为 `ColorRole` prop（`ptilo_discover_page_shared.tsx:227,298-299`） |

## 2. 补充扫描说明（未修改）

- `nsh/packages/venire-ui/src/components/settings/` 下存在 `RossiOperationBindingEditor.tsx`（`c().errorContainer` / `c().onErrorContainer`）、`PtiloCardsSettingControls.tsx` / `PtiloDirectTestLeaves.tsx` / `PtiloSettingsBoundLeaves.tsx` / `ptilo_cards_setting_controls.tsx`（`outline`）及 `settings_tokens.ts`（色板字段定义），属于 `settings/` 公共组件范围，未在本批改动，供后续设置清理卡评估。
- `nsh/workbench/src/WidgetTagControl.tsx`、`FreyaWidgetBoard.tsx` 均无 `<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/`errorContainer`/`onErrorContainer`/`outline`/`<Image fit=>` 残留。

## 3. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，`Data dir: /Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. Python 静态扫描（上述 8 个互不冲突文件）
   - 退出码：`0`
   - 结果：真实禁用 NSH API 残留 **0**。
3. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx`（`cwd`: `nsh/workbench`，默认 `PATH`）
   - 退出码：`1`
   - 错误：`error run cargo metadata: No such file or directory (os error 2)`。
4. `export HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"; CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
5. 指定独立 `TMPDIR=/tmp/nsh-r219c` 后重试同一命令
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
6. `echo '{"command":"echo ok"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。

## 4. 剩余步骤

- 本批 8 文件已确认 **0 真实禁用 NSH API 残留**，无源码修改。
- 截图对比（`compare_parity.py`）未执行：本轮为禁用 API 清理核查任务且定向 `nsh test` 受环境阻塞。
- 补齐 `VERIFIED` 证据需在宿主直连终端或具备有效 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx
  ```
  并将退出码 `0` 输出与对应截图/四联图路径（如卡面要求）回填后再标 `VERIFIED`。
