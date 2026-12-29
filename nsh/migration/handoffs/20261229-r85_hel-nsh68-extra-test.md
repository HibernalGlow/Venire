---
id: 20261229-r85_hel-nsh68-extra-test
from: helium-r85
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 07:40
---

## 摘要

新增纯单测 `nsh/workbench/Nsh68MotionTokensGuard.test.ts`（仅使用 `nsh/test` 的 `expect`/`test`，零 `node:*` 导入，只读引用现有 `expressive_motion.tsx` 及 `nsh/packages/venire-ui/src/` 下卡片/本地榜单运动模块），锁定 7 个临界阻尼零超调弹簧、分析曲线单调性与 `[0, 1]` 钳位、6 个 `nsh-m3@0.3.3` `MotionToken` 映射、4 档能力与设置解析、12 个语义角色在 `off`/系统减动效下的 instant snap 及 `reduced` 档位无空间变换/无 stagger/<=150ms 不变量。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已读取 `AGENTS.md`、`.agents/skills/flutter-to-nsh-migration/SKILL.md` 及 `backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`；零修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `nsh/workbench/App.tsx`。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：N/A（纯单测守护文件）
- Motion Keyframe Filmstrip（路径或 `N/A`）：N/A
- 测试命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`（`synced`, `Data dir: /Users/glow/.zeron`）。
  - `ls -la /Users/glow/.nsh/bin/nsh` → `Operation not permitted`（沙箱拦截 `~/.nsh`，未执行 `nsh test` / `nsh check`）。
  - 静态自检：`Nsh68MotionTokensGuard.test.ts` 零 `node:*` 导入，仅 `import { expect, test } from "nsh/test"`；未直接导入 `VenireSidebar.tsx` 以避免 `--target unit` 下潜在 `nsh-i18n`/UI JSX 依赖。
  - 待宿主复跑：`nsh test --target unit nsh/workbench/Nsh68MotionTokensGuard.test.ts`（或纳入 workbench 单测批跑）。

## 涉及改动文件

- `nsh/workbench/Nsh68MotionTokensGuard.test.ts`（新增，纯单测）
- `nsh/migration/handoffs/20261229-r85_hel-nsh68-extra-test.md`（本文件，append-only）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 请宿主环境复跑 `nsh test --target unit nsh/workbench/Nsh68MotionTokensGuard.test.ts` 并在通过后回填实测输出至 NSH-68 任务卡。
- [ ] 未执行 `git commit`，未写 `done_queue.jsonl`。
