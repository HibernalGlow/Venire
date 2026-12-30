# R219D-HEL-CLEAN-EXPRESSIVE 回执

- **任务 ID**：`V29-R219D-HEL-CLEAN-EXPRESSIVE`（Expressive 与 Chrome 组件禁用 NSH API 清理，6–8 文件）
- **日期**：2026-12-31
- **状态**：8 个互不冲突文件静态复核 **0 真实禁用 NSH API 残留**（无需修改源码）；定向测试实跑受环境阻塞，**未标 `VERIFIED`**
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261231-r219d-hel-clean-expressive.md`；未修改任何源码、`vendor/` 或共享热点文件；未执行 `git commit`。
- **并行改动保护**：`git status -s nsh/packages/venire-ui/src/components/expressive nsh/packages/venire-ui/src/components/chrome` 返回空，两个目录均无未提交改动，未触碰 `detail/`、`widget_board/`、`dialogs/`。

## 1. 8 个互不冲突文件静态复核结果

扫描项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、非 string `accessibilityLabel`（函数形式 `() =>`）、`<Image fit=>`、`style={{ ... }}` 内裸色值 token 字符串。

| # | 文件 | 行数 | 真实禁用 API 命中 | 复核说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx` | 360 | 0 | L227 `colors().outline` 读取自 `VenireResolvedColors.outline`；L341 `<Divider color={isAmoledDark() ? "outline" : "outlineVariant"}>` 为 `nsh-m3` `ColorRole` prop；L244/258/321 `accessibilityLabel` 均为 `string` |
| 2 | `nsh/packages/venire-ui/src/components/expressive/VenireShapedWidgets.tsx` | 341 | 0 | L72 `case "errorContainer": return c.error;` 为 `nsh-m3` `ColorRole` 联合类型到 `VenireResolvedColors.error` 的映射，非读取不存在属性；L99/115/160 `accessibilityLabel` 为 `string \| undefined` |
| 3 | `nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx` | 407 | 0 | L168 `c.outline` 读取自 `VenireResolvedColors.outline`；L347/349 `p.outline` 为组件内 `palette()` 返回字段；L368 `resolvedAccessibilityLabel()` 返回 `string \| undefined` |
| 4 | `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` | 573 | 0 | L352 `"m3-outline": pick("outline", fb.borderHex)` 为 `VenireResolvedColors` 静态回退 CSS 变量表定义 |
| 5 | `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx` | 245 | 0 | L156/227 `palette().outline` 读取自 `chrome_tokens.ts` 的 `resolveChromePalette()`；L173 `a11yLabel()` 返回 `string` |
| 6 | `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx` | 509 | 0 | 全量零命中（`accessibilityLabel={a11yLabel}` 为 `string`） |
| 7 | `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx` | 395 | 0 | 全量零命中（`actionA11yLabel()`、`searchA11yLabel()` 返回 `string`） |
| 8 | `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx` | 489 | 0 | 全量零命中（`opt.label` 及模板字符串均为 `string`） |

## 2. 目录全量扫描补充说明

对 `expressive/`（26 个文件）与 `chrome/`（18 个文件）全量扫描结果：
- `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `accessibilityRole` / JSX `id=` / `<Image fit=>` / `accessibilityLabel={() => ...}` / CSS `style` 裸色值 token 字符串：**0 命中**。
- 其余文件的正则匹配项均为 `VenireResolvedColors` / `ChromePalette` 字段访问、`ColorRole` prop 或返回 `string` 的 `accessibilityLabel` 表达式。

## 3. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，`Data dir: /Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. `git status -s nsh/packages/venire-ui/src/components/expressive nsh/packages/venire-ui/src/components/chrome`
   - 退出码：`0`（无未提交变更）。
3. Python 全量静态扫描（`expressive/`、`chrome/` 及上述 8 个目标文件）
   - 退出码：`0`
   - 结果：真实禁用 NSH API 残留 **0**。
4. `export HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"; CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
5. 指定独立 `TMPDIR=/tmp/nsh-r219d` 重试同一命令
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`。
6. `echo '{"command":"echo ok"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。

## 4. 剩余步骤

- 本批 8 个文件（及 `expressive/`、`chrome/` 两个目录）已确认 **0 真实禁用 NSH API 残留**，无源码修改。
- 截图对比（`compare_parity.py`）未执行：本轮为禁用 API 清理核查任务且定向 `nsh test` 受环境阻塞。
- 补齐 `VERIFIED` 证据需在宿主直连终端或具备有效 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx
  ```
  并将退出码 `0` 输出回填后再标 `VERIFIED`。
