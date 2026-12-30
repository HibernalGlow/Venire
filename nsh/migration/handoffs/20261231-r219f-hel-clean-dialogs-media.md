# R219F-HEL-CLEAN-DIALOGS-MEDIA 回执

- **任务 ID**：`V29-R219F-HEL-CLEAN-DIALOGS-MEDIA`（对话框与媒体组件禁用 NSH API 清理，6–8 文件）
- **日期**：2026-12-31
- **状态**：已完成 8 个互不冲突文件的禁用 NSH API 全量替换，逐文件静态扫描 **0 残留**；定向测试 `nsh test` 受宿主临时文件错误阻塞（`os error 17`），**未标 `VERIFIED`**
- **改动范围**：仅修改以下 8 个源码文件并新增本回执 `nsh/migration/handoffs/20261231-r219f-hel-clean-dialogs-media.md`；未提交（未执行 `git commit`）；未触碰 `detail/` 中既有并行改动。

## 1. 修改文件与清理明细

| # | 文件 | 替换项 | 静态扫描残留 |
| --- | --- | --- | ---: |
| 1 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_unified_collection_filter_content.tsx` | `<Each>` → `.map()`，`<If>` → 三元，`<ScrollView>` → `<Scroll>`，移除 `Each`/`If`/`ScrollView` 导入 | 0 |
| 2 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_web_challenge_dialog.tsx` | `<Each>` → `.map()`，`<If>` → 三元，移除 `Each`/`If` 导入 | 0 |
| 3 | `nsh/packages/venire-ui/src/components/dialogs/iqdb/ptilo_iqdb.tsx` | `<Each>` → `.map()`，`<Pressable>` → `<View role="button" onClick=... style={{ ..., cursor: "pointer" }}>`，`<ScrollView>` → `<Scroll>`，移除 `Each`/`Pressable`/`ScrollView` 导入 | 0 |
| 4 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_booru_and_filter_dialogs.tsx` | `<Each>` → `.map()`，移除 `Each` 导入 | 0 |
| 5 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_dock_customization_dialog.tsx` | `<Each>` → `.map()`，内层 `onPress` → `onClick` 并补充 `cursor: "pointer"`，移除 `Each` 导入 | 0 |
| 6 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_multi_priority_sort_editor.tsx` | 3 处 `<Each>` → `.map()`，移除 `Each` 导入 | 0 |
| 7 | `nsh/packages/venire-ui/src/components/dialogs/ptilo_unified_collection_filter_sheet.tsx` | `<Each>` → `.map()`，移除 `Each` 导入 | 0 |
| 8 | `nsh/packages/venire-ui/src/components/media/media_player_extra_views_overlay_parts.tsx` | 移除未使用的 `ScrollView` 导入 | 0 |

`git diff --stat -- nsh/packages/venire-ui/src/components/dialogs nsh/packages/venire-ui/src/components/media`：`8 files changed, 143 insertions(+), 165 deletions(-)`。

## 2. 验证命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`，`Data dir: /Users/glow/.zeron`，`IPC: not listening on 127.0.0.1:27654`。
2. 逐文件静态扫描（覆盖 `<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`id=`、`errorContainer`、`onErrorContainer`、`outline`、`fit=`、函数形式 `accessibilityLabel`、裸色值 token 字符串）
   - 退出码：`0`
   - 结果：`TOTAL HITS: 0`（8/8 文件零残留）。
3. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DockCustomizerShowcase.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`（与 `20261231-r219d-hel-clean-expressive.md` 同类环境阻塞）。
4. `echo '{"command":"echo ok"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。

## 3. 剩余步骤

- 截图对比（`compare_parity.py`）未执行：本轮为禁用 API 清理任务且定向 `nsh test` 受环境阻塞。
- 待宿主直连终端或具备有效 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话中补跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DockCustomizerShowcase.test.tsx
  ```
  并将退出码 `0` 结果回填后再标 `VERIFIED`。
