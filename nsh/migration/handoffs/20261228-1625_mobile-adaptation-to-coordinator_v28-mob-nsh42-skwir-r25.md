# V28-MOB-NSH42-SKWIR-R25 Handoff — NSH-42 Mobile Skwir Hiding

- **Task**: `NSH-42` (`V28-MOB-NSH42-SKWIR-R25`)
- **Date**: `2026-12-28`
- **Status**: `In Progress`（AC #1 移动 Dock 过滤已复核并补单测，待桌面默认/历史会话回退与 Android 宿主实跑闭环）

## 源码复核结论

- `nsh/workbench/src/freyaSharedStore.ts`
  - `resolveMobileDockTabs`（L591-593）：默认参数 **`includeWulfperl = false`**。
  - L630：`if (id === "wulfperl" && !includeWulfperl) return;` — 即使 `navigation.mobileDockTabOrder` 显式包含 `"wulfperl"`，当 `includeWulfperl=false` 时仍严格隐藏。
  - L641：`if (includeWulfperl && !hiddenSet.has("wulfperl") && orderedIds.length < 5)` — 仅显式开启时追加。
- 依据 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 第 1 节（平台能力裁剪），尚需在后续轮次同步核查 `resolveDesktopDestinations`（当前默认 `includeWulfperl = true`）与 `App.tsx` 的 `normalizeNavId` 历史会话回退（禁改 `App.tsx`，本轮仅记录）。

## 改动文件

1. `nsh/workbench/FreyaSharedStore.test.tsx`
   - 新增用例 `resolveMobileDockTabs hides wulfperl by default and overrides historical config when includeWulfperl=false`：
     - 1) 默认调用 `store.resolveMobileDockTabs()` 隐藏 `"wulfperl"`（结果 `["recommend", "discover", "me"]`）。
     - 2) 历史 `mobileDockTabOrder` 显式含 `"wulfperl"` 且 `includeWulfperl = false` 时仍严格过滤。
     - 3) 显式 `includeWulfperl = true` 时保留 `"wulfperl"`（供支持 Skwir 的桌面能力区分）。
2. `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
   - 状态更新为 `In Progress`，追加 `V28-MOB-NSH42-SKWIR-R25` AC #1 进展记录。

## 命令与退出码

- `python3` 补丁 `FreyaSharedStore.test.tsx` → **`exit 0`**
- `python3` 更新 `nsh-42` 任务卡 → **`exit 0`**
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`durationMs: 7010`，`✓ No type errors in .`）。

## 阻塞

- 本轮仅完成类型校验（`nsh check --offline`），未执行 `platform: "android"` 的 `nsh test --offline` 实跑断言。
- AC #1 剩余 `resolveDesktopDestinations` 默认值 / `normalizeNavId` 历史会话回退及 AC #2–#4 待后续轮次推进。
