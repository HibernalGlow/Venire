# 20261230-r210_hel-clean-settings-bento

- **Task**: `【V29-R210-HEL-CLEAN-SETTINGS-BENTO】` P0 API 清零（settings 杂项 4 文件）
- **Status**: `DONE`（仅静态自检，按指令未跑 `cargo` / 截图测试）

## 修改文件（严格限定 4 个）
1. `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx`（944 行）
   - 清除全部 12 处 `<If>` 与 2 处 `<Each>`，改为三元条件 `{cond ? (...) : null}` 与 `.map(...)`（无 `key` prop）。
2. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputsParts.tsx`（345 行）
   - 清除全部 3 处 `<If>` 与 1 处 `<Each>`，改为三元条件与 `.map((item, i) => ...)`；`trailingIcon` 分支用 `<View>` 包裹避免 Fragment。
3. `nsh/packages/venire-ui/src/components/settings/PtiloDirectTestLeaves.tsx`（275 行）
   - 清除全部 3 处 `<If>` 与 1 处 `<Each>`，改为三元条件与 `.map((step) => ...)`；多子节点分支用 `<View>` 包裹。
4. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`（334 行）
   - 清除全部 3 处 `<If>` 与 1 处 `<Each>`，改为三元条件与 `.map((opt, idx) => ...)`；多子节点分支用 `<View>` 包裹。

## 静态自检结果
- 残留 `</?(Each|If|Pressable|ScrollView)` / `onCleanup`：`0`
- 残留 `numberOfLines` / `accessibilityRole` / `errorContainer` / `key={`：`0`
- 行数限制（`<=1000`）：944 / 345 / 275 / 334（全部通过）
- `git diff --stat`：`4 files changed, 410 insertions(+), 413 deletions(-)`
- 保护文件确认：`settings_kit.tsx` 与 `PtiloSettingsDynamicStages.tsx` 未改动（`clean (untouched)`）；未触碰 `vendor/`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 等禁碰路径。
