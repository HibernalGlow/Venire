# Handoff: V28-FIX-APPTEST-SEL-R1 (`App.test.tsx` 选择器消歧与搜索断言对齐)

- **From**: `worker`
- **To**: `coordinator`
- **Date**: 2026-12-28 12:42
- **Commit**: 未提交（遵循禁止 `git commit` 要求）

## 改动文件（严格仅改 `App.test.tsx`）

- `nsh/workbench/App.test.tsx`

未修改 `nsh/workbench/App.tsx`、`expressive/index.ts` 或任何其他文件。

## 根因与修复内容

1. **选择器消歧**：`VenireSidebar` 与 `PtiloRecommendPage.tsx:1195`（`accessibilityLabel="搜索"`）同时存在匹配 `搜索` 的可点击视图，导致 `press("搜索")` 报重名错误。已将桌面与移动端两处调用改为：
   - `desk.press("搜索 >> nth=0")`
   - `mob.press("搜索 >> nth=0")`
2. **搜索页真实后端断言核对（只读核对 `PtiloSearchBoardView.tsx` 与 `search/searchBackend.ts`）**：
   - 确认 `PtiloSearchBoardView.tsx` 已移除所有硬编码占位预设与历史，无假预设文本断言；`SOURCE_OPTIONS[0]` 仍为 `"Pixiv"`。
   - 保留现有真实断言（`"图源"`, `"Pixiv"`, `"全部"`, `"搜索小组件看板"`, `"定制布局"`, `"作品"`, `"画师"`, `"小说"`, `"搜索历史与置顶"`, `"尚未选择作品"`, `"工作区气泡 (3)"`, `"推荐"`, `"发现"`, `"PX"`），并补充 `"搜索预设"` 断言（对应真实 `search.presets.list` 卡片标题）。

## 验证命令与退出码

- `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `App.test.tsx`）：**exit 0**，`ZERO_APPTEST_ERRORS`。
- Zeron MCP `run_command` 执行 `RUSTFLAGS='' CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos App.test.tsx`：**超时（`exitCode: null`, `timedOut: true`, `durationMs: 120018`）**，输出停在 `Building 4 Rust crates…`（Zeron MCP 单次硬上限 120s）。

## 剩余动作

- 请在已预热或无 120s 超时限制的本机终端复跑 `nsh test --offline --target macos App.test.tsx` 确认 `4/4` 通过。
