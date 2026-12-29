---
id: 20261229-r78_hel-fix-motion-spring
from: hel-r78
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 06:53
---

## 摘要

修复 `expressive_motion.tsx` 中 `resolveBridgedM3LayoutSpring`（原第 383 行）在 `isEffectsToken && tier !== "reduced"` 分支直接调用 `M3.layoutSpring(token)` 导致的单测报错 `native module 'nsh-m3' is not available`。已改为安全 `try/catch` 调用并校验返回值：运行时原生模块可用时保留真 `M3.layoutSpring(token)` 行为，不可用时回退至 `buildVenireLayoutSpring(role, tier, systemDisableAnimations)`。未执行 `git commit`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：仅修改 `resolveBridgedM3LayoutSpring` 异常兜底，保持 12 语义角色、临界阻尼零超调及 `off` / `reducedMotion` 瞬时降级契约不变；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：`N/A`（仅单测原生模块不可用兜底修复）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`。
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/.nsh/bin/nsh test --target macos --headless workbench/Nsh68GlobalMotionSuite.test.tsx`：沙箱拦截 `/Users/glow/.nsh/bin`（`exit 126: Operation not permitted`），**待宿主复跑**。
  - `git diff -- packages/venire-ui/src/components/expressive/expressive_motion.tsx`：确认本次仅在 `resolveBridgedM3LayoutSpring` 增加 `try/catch` 与回退（文件中 `VenireTransitionStyle.transitionTimingFunction` 联合类型收敛为工作区既有未提交改动，未予覆盖）。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`
- `nsh/migration/handoffs/20261229-r78_hel-fix-motion-spring.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑：`nsh test --target macos --headless workbench/Nsh68GlobalMotionSuite.test.tsx` 确认该 1 处失败已清零。
- [ ] 本任务未写入 `done_queue.jsonl`（按要求避免额外目录审批），请 coordinator 在宿主收口时登记。
