# V28-BIG-NSH42-BACK-EDGE-R35 Handoff

- **Task**: `NSH-42` Predictive Back 边界与快速连按防抖测试扩充（R35）
- **Date**: 2026-12-28
- **Status**: `PARTIAL`（测试代码与静态校验完成；当前沙盒 `which nsh` 缺失，未执行 `nsh check`/`nsh test`）
- **Boundaries Respected**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 修改文件

1. `nsh/workbench/PredictiveBackShowcase.test.tsx`（共 347 行，7 条测试；新增 4 条 R35 边界用例）
   - `Rapid consecutive app.back() burst is idempotent at root with optional debounce (NSH-42 R35)`：验证 5 层满栈连按 10 次 `resolvePredictiveBackStep` 按序收敛并幂等停留在根态（第 6–10 次均为 `yield_to_system:false`，无下溢/越界），以及 `120ms` 冷却窗口防抖吞掉快速双击（避免关闭详情后误退 Tab/应用）。
   - `Nested overlay close order and mid-sequence re-entry preserve lower layers (NSH-42 R35)`：验证 `searchOverlayOpen -> switcherOpen -> activeDetailId -> settingsSubPage -> return_recommend -> yield_to_system` 五层顺序，以及中途重开 `searchOverlayOpen` 后优先消费新弹层且不丢失下层 `activeDetailId`。
   - `Empty detail string vs null handling during back navigation (NSH-42 R35)`：明确 `activeDetailId: ""`（非 `null` 空串）会被 `state.activeDetailId !== null` 视为打开状态并消费一次 `close_detail` 清空至 `null`，此后返回直接落到 `return_recommend`/`yield_to_system`。
   - `Rotation and narrow/wide viewport changes preserve back order consistency (NSH-42 R35)`：验证在 `portrait-mobile (390x844)`、`landscape-mobile (844x390)`、`ultra-narrow (320x568)`、`desktop (1280x800)` 四个视口预设下返回序列完全一致。

2. `nsh/workbench/Nsh42ShellContract.test.tsx`（共 373 行，8 条测试；新增 2 条 R35 壳层契约用例）
   - `Shell contract: rapid back burst, debounce & empty detail guard (NSH-42 R35)`：结合 `normalizeShellNavId("wulfperl", false) === "recommend"` 校验 8 连按收敛、空串 `activeDetailId: ""` 保护及 `120ms` 双击防抖不连弹详情与 Tab。
   - `Shell contract: orientation & narrow/wide resize keeps back stack & safeArea valid (NSH-42 R35)`：在 `portrait (390, safeBottom=24)`、`landscape (844, safeBottom=16)`、`ultra-narrow (320, safeBottom=0)`、`desktop (1280, safeBottom=0)` 下同时断言 `resolveMobileDockBottomOffset` / `resolveMobileBottomPadding`（`32/108`, `24/100`, `12/84`, `12/84`）与 4 级返回顺序不变。

## 2. 静态校验结果（`exit 0`）

- `nsh/workbench/PredictiveBackShowcase.tsx`: `lines=181, tests=0, brace_diff=0, paren_diff=0, code_hex=0`
- `nsh/workbench/PredictiveBackShowcase.test.tsx`: `lines=347, tests=7, brace_diff=0, paren_diff=-2, code_hex=0`（`paren_diff=-2` 来自注释 `// 1)`、`// 2)`）
- `nsh/workbench/Nsh42ShellContract.test.tsx`: `lines=373, tests=8, brace_diff=0, paren_diff=-4, code_hex=14`（`paren_diff=-4` 来自既有 R30 注释 `// 1)`..`// 4)`；`code_hex=14` 来自既有 R29 主题种子断言字面量）

## 3. 阻塞项与建议验证命令

- 当前环境 `which nsh` 返回 `nsh_not_on_path`，未伪造测试通过结果。
- 请在本地安装 `nsh` 的环境执行：

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline PredictiveBackShowcase.test.tsx Nsh42ShellContract.test.tsx
```

## 4. 顺带记录的契约提示（供 `App.tsx` 合入时注意）

- `resolvePredictiveBackStep` 当前将 `activeDetailId: ""` 视为非空打开状态并执行一次 `close_detail`；建议 `App.tsx` 在写入或传递前将空字符串归一化为 `null`，避免无可见详情时吞掉一次返回键。
- 推荐在 Android 根 `on_back_press` 接入 `120ms` 防抖窗口（本轮已在两份测试文件中以契约形式固化）。
