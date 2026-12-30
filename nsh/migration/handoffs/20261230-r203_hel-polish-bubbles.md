# V29-R203-HEL-POLISH-BUBBLES 回执

- **状态**: `BUNDLED` / `HOST_BINARY_MISSING`（零依赖打包通过；当前沙箱无 `nsh-macos-host`，待宿主机复跑出图）
- **目录**: `nsh/migration/screenshots/group_b_bubbles_real/`
- **目标截图**: `nsh/real_bubbles_popover_dark.png`（已有 2026-12-30 旧版）、`nsh/real_bubbles_popover_light.png`（待宿主机复跑产出）

## 修改明细
1. `nsh-m3.shim.tsx`
   - 补齐 `DARK_COLORS` / `LIGHT_COLORS` 缺失色阶（`outline`、`secondaryContainer`、`onSecondaryContainer`、`tertiaryContainer`、`onTertiaryContainer`）。
   - 新增 `toM3CssVars()`，让 `M3.theme()` 同时返回 camelCase 与 `m3-*` kebab-case CSS 变量，对齐 `expressive_theme.tsx` 的 `resolveVenireThemeColors`。
   - 新增导出 `setShimAppearance("dark" | "light")`，扩展 `ThemeProvider` 兼容 `appearance` / `isDark` 与 `nsh-m3` 全量 props。
   - 新增 `activeColors()` 并将 `resolveRole(role, fallback)` 改为动态查表，批量替换 34 处硬编码 `DARK_COLORS.<key>` fallback，消除 Light 模式黑底/深色回退。
2. `RealBubblesPopover.tsx`
   - 导入并在 `renderStage(dark)` 内调用 `setShimAppearance(dark ? "dark" : "light")`，确保暗/亮切换时 shim 内部色板与 `VenireExpressiveThemeProvider` 同步。
3. `RealBubblesPopover.test.tsx`
   - 将交互 3 的 `await app.press("id:create-workspace")` 修正为 `await app.press("label:新建工作空间")`（对齐 `accessibilityLabel="新建工作空间"`）。

## 验证证据
1. **打包验证**（`exit_code: 0`）：
   - 命令: `PATH="/Users/glow/.nsh/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build ./RealBubblesPopover.tsx`
   - 结果: `✓ Built RealBubblesPopover.tsx into .nsh/out (202.3 KB js, 310.6 KB bytecode, 290ms)`
2. **截图测试阻断原因**（`exit_code: 1`）：
   - `error nsh-macos-host for macos not found at /Users/glow/.nsh/bin/nsh-macos-host`（且 `/Volumes/BOX/rossi-target/debug/nsh-macos-host` 不存在，`/Users/glow/.local/bin/nsh` 受沙箱权限阻断）。

## 宿主机直接复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_b_bubbles_real
PATH="/Users/glow/.nsh/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --target macos RealBubblesPopover.test.tsx
```

## 约束合规
- `nsh.json` 保持零依赖 `resolve.alias` shim（无 `dependencies: { "nsh-m3": "0.3.3" }`）。
- 未跑 `cargo`，未碰 `nsh/workbench/target`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及其他禁止修改文件。
