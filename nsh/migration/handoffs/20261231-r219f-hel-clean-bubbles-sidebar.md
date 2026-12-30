# R219F-HEL-CLEAN-BUBBLES-SIDEBAR 回执

- **任务 ID**：`V29-R219F-HEL-CLEAN-BUBBLES-SIDEBAR`（气泡与侧栏组件禁用 NSH API 清理，6–8 文件）
- **日期**：2026-12-31
- **状态**：8 个互不冲突文件静态扫描 **0 禁用 NSH API 残留**（已清理 1 处硬编码纯黑遮罩色）；定向测试实跑受环境阻塞（`os error 17`），**未标 `VERIFIED`**
- **改动范围**：
  - 源码：`nsh/packages/venire-ui/src/components/bubbles/VenireMobileWorkspaceSheet.tsx`（L84）
  - 回执：`nsh/migration/handoffs/20261231-r219f-hel-clean-bubbles-sidebar.md`
  - 未执行 `git commit`，未修改 `vendor/`、`flutter/` 或共享热点文件。
- **并行改动保护**：`git status --short nsh/packages/venire-ui/src/components/bubbles nsh/packages/venire-ui/src/components/sidebar` 显示以下 2 个文件已有并行未提交改动，本轮**未触碰**：
  - `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage.tsx`
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`

## 1. 8 个互不冲突文件静态扫描与修改结果

扫描项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`errorContainer`、`onErrorContainer`、`theme().colors.outline`、`<Image fit=>`、非 string `accessibilityLabel`（函数形式 `() =>`）、纯黑色值（`#000`/`#000000`/`rgb(0,0,0)`/`rgba(0,0,0,...)`）、`style` 内裸色值 token 字符串。

| # | 文件 | 行数 | 扫描结果 | 修改与复核说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx` | 301 | PASS (0) | 仅使用 `<View>`/`<Text>`、`accessibilityLabel` 为模板字符串 |
| 2 | `nsh/packages/venire-ui/src/components/bubbles/VenireMobileWorkspaceSheet.tsx` | 324 | PASS (0) | **已修改 L84**：遮罩背景 `"rgba(0,0,0,0.42)"` 改为 `hexWithAlpha(props.isDark() ? expressive().colors.surfaceContainerLowest : expressive().colors.onSurface, 0.42)`，与 `VenireWorkspaceSwitcherPopover.tsx` 对齐 |
| 3 | `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx` | 289 | PASS (0) | 侧栏底部气泡背景已通过 `useVenireExpressiveTheme().colors` 解析为 `scheme().surfaceContainerLow`（非纯黑）；`accessibilityLabel` 均为 `string` |
| 4 | `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar.tsx` | 256 | PASS (0) | 无禁用 API、无硬编码纯黑或 `<Image fit=>` |
| 5 | `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx` | 621 | PASS (0) | L384 `tonal().outline` 读取自 `types.ts` `WorkspaceTonalColors`；L389 `id={ws.id}` 为自定义组件 `<VenireWorkspaceEmblem>` prop；遮罩已用 `expressive().colors` |
| 6 | `nsh/packages/venire-ui/src/components/bubbles/workspaceSwitcherShared.tsx` | 364 | PASS (0) | L181/265 `tonal().outline` 为 `WorkspaceTonalColors` 字段；L185/269 `id={props.item.id}` 为自定义组件 `<VenireWorkspaceEmblem>` prop |
| 7 | `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarFooterRow.tsx` | 81 | PASS (0) | 仅使用 `<View>`/`<Text>`，`accessibilityLabel={props.label}` 为 `string` |
| 8 | `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx` | 271 | PASS (0) | `accessibilityLabel={props.label}` 为 `string`，配色全部经 `resolveSidebarPalette()` |

**汇总**：`TOTAL_REAL_HITS=0`。

## 2. 命令执行与退出码记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Data dir: /Users/glow/.zeron`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
2. `git status --short nsh/packages/venire-ui/src/components/bubbles nsh/packages/venire-ui/src/components/sidebar`
   - 退出码：`0`
   - 输出：`VenireWorkspaceSwitcherStage.tsx` 与 `VenireSidebar.tsx` 为并行未提交改动（本轮避开）。
3. Python 逐文件静态复核（本批 8 个目标文件）
   - 退出码：`0`
   - 输出：8 文件全部 `PASS`，`TOTAL_REAL_HITS=0`。
4. 定向测试（`cwd`: `/Users/glow/Base/Code/Freya/Venire/nsh/workbench`）：
   ```bash
   export HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx
   ```
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
5. 独立 `TMPDIR=/tmp/nsh-r219f` 重试同一命令：
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
6. `echo '{"command":"echo ok"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。

## 3. 剩余步骤与阻塞说明

- 本轮未执行截图采集与 `compare_parity.py` 四联图对比（受 `nsh test` 环境错误 `os error 17` 阻塞，且本批为禁用 NSH API 清理任务）。
- 补齐 `VERIFIED` 证据需在宿主直连终端或具备 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx
  ```
  并将退出码 `0` 输出与截图对比指标回填后再标 `VERIFIED`。
