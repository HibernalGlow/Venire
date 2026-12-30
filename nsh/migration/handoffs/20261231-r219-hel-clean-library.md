# 20261231-r219-hel-clean-library 回执

- **任务 ID**：`V29-R219-HEL-CLEAN-LIBRARY`（书库页禁用 NSH API 闭环清理，8 文件）
- **日期**：2026-12-31
- **状态**：`BLOCKED_TEST_ENV`（本批 8 个书库页文件静态复核 **0 真实禁用 API 残留**，未新增源码改动；定向 `nsh test --target macos --offline` 在当前沙盒环境返回 `error File exists (os error 17)`，未标为 `VERIFIED`）
- **提交状态**：未提交（仅新增本回执；未触碰动态页/首页/共享热点文件；保留既有未提交改动）

## 1. 本批 8 个互不冲突文件与静态复核结果

扫描项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`onCleanup`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`\boutline\b`、`<Image fit=>`、`numberOfLines=`、函数式 `accessibilityLabel={() => ...}`、裸 color token 字符串。

| # | 文件 | 行数 | 禁用 API 命中 | 说明 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/workbench/pages/PtiloLibraryPage.tsx` | 402 | 0 | 保留 L395 `<VenireExpressiveThemeProvider containerColor="surface">`（类型要求 `ColorRole | null`）；`outlineVariant` 通过 `theme().colors.outlineVariant` 访问；既有 `M` 改动未动 |
| 2 | `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` | 408 | 0 | 全量零残留；既有 `M` 改动未动 |
| 3 | `nsh/workbench/pages/ptilo_library_page_sections.tsx` | 504 | 0 | 全量零残留；`accessibilityLabel` 均为 `tr(...)` 字符串；既有 `M` 改动未动 |
| 4 | `nsh/workbench/pages/ptilo_library_page_sections_parts.tsx` | 457 | 0 | 全量零残留；既有 `M` 改动未动 |
| 5 | `nsh/workbench/pages/ptilo_library_page_shared.tsx` | 365 | 0 | 全量零残留；`"error"` 仅在联合类型 `LibraryLoadState` 中 |
| 6 | `nsh/workbench/pages/ptilo_library_page_views.tsx` | 590 | 0 | 全量零残留；`outlineVariant` 均通过 `theme().colors.outlineVariant` 访问；既有 `M` 改动未动 |
| 7 | `nsh/workbench/PtiloLibraryButtonsHarness.tsx` | 133 | 0 | 全量零残留 |
| 8 | `nsh/workbench/PtiloLibraryRealDataHarness.tsx` | 170 | 0 | 全量零残留 |

> 补充说明：配套测试 `PtiloLibraryButtons.test.tsx`（81 行）与 `PtiloLibraryRealData.test.tsx`（90 行）静态复扫同样为 **0 禁用 API 残留**。前序批次 `20261230-r216_hel-clean-library.md`（含 R217J/R218）已完成上述文件裸 color token 替换与清理。

## 2. 命令执行与阻塞记录

1. **目录关联**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均已关联（`NEWLY_CONNECTED`）。
2. **Zeron CLI 状态**：
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
   - 输出：`Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`。
3. **Zeron `run_command` 探测**：
   - `echo '{"command":"echo ok","cwd":"/Users/glow/Base/Code/Freya/Venire"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - `exit_code: 1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
4. **Python 静态复核脚本（8 文件）**：
   - `exit_code: 0`
   - 结果：真实禁用 API 与裸 color prop 残留 **0**（仅 `PtiloLibraryPage.tsx:395` 的 `ColorRole` prop `containerColor="surface"` 按类型约束保留）。
5. **定向测试 `PtiloLibraryRealData.test.tsx`**（cwd: `nsh/workbench`）：
   - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryRealData.test.tsx`
   - `exit_code: 1`
   - 错误：`error File exists (os error 17)`
6. **定向测试 `PtiloLibraryButtons.test.tsx`**（cwd: `nsh/workbench`）：
   - `exit_code: 1`（见终端返回）
7. **截图与四联图（`compare_parity.py`）**：
   - 本卡为禁用 NSH API 静态闭环清理任务且 `nsh test` 受 `os error 17` 阻塞，本轮未产出新原图或四联图（缺证据不标 `VERIFIED`）。

## 3. 剩余步骤

请在无 `os error 17` 的宿主直连终端（或带有效 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron 会话）中补跑定向测试并回填退出码：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryRealData.test.tsx
CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryButtons.test.tsx
```

若宿主环境存在既有 `CARGO_TARGET_DIR` 中离线依赖缺失（如前序回执记录的 `Wulfperl.git` rev `2d118cf2892e62827286b87d1dd62088c47104da`），需先在有网环境完成一次依赖预热后再以 `--offline` 复跑。确认通过后由调度者决定是否标记为 `VERIFIED`。
