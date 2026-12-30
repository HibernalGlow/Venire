# V29-R192-HEL-FIX-LIVE-UI 回执

- **任务**：【P0 清零活入口 TS 错误·5处】基于 `/tmp/nsh_check_r187.json`（总 errors=84）核查并修复 3 个目标文件共 5 处 TS 错误。
- **状态**：代码侧 5/5 已清零；当前沙箱对 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`，未能在本地沙箱直接重跑 `nsh check --json`（待外层/Zeron 运行复核）。

## 明细（对比 `/tmp/nsh_check_r187.json`）

1. `nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx`（1 处 · **本轮修复**）
   - 原错：L498 `TS2488 Type 'Signal<VenireTitleBarStyle>' must have a '[Symbol.iterator]()' method...`
   - 修复：L498 改为 `const currentStyle = signal<VenireTitleBarStyle>(props.style);`，并将 L575、L581 的 `setCurrentStyle(...)` 改为 `currentStyle.set(...)`。
2. `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx`（1 处 · **磁盘已清零**）
   - 原错：L811 `TS2322 Property 'secureTextEntry' does not exist on type 'InputProps'.`
   - 核对：磁盘 L811 已为 `masked={!visible()}`，全文无 `secureTextEntry`。
3. `nsh/workbench/pages/ptilo_me_page_sections.tsx`（3 处 · **工作区已清零**）
   - 原错：L65 / L153 / L174 `TS2322 Type '() => string' is not assignable to type 'string'.`
   - 核对：工作区已有未提交改动，L65（`"返回"`）、L153（三元 `string`）、L174（三元 `string`）均已改为纯 `string`。

## 约束与验证

- 行数核查：未超 `AGENTS.md` 单文件 1000 行上限。
- 边界守卫：未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`。
- 待复核命令（需可访问 `/Users/glow/.nsh/bin/nsh` 的终端执行）：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh check --json > /tmp/nsh_check_r192.json`
