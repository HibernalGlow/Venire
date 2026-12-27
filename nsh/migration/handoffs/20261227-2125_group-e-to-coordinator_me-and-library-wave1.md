---
id: 20261227-2125_group-e-to-coordinator_me-and-library-wave1
from: group-e
to: coordinator
task: NSH-9
type: handoff
status: open
created: 2026-12-27 21:25
---

## 摘要

Group E（`library` & `me`）已完成第一波独立适配器改造与离线无头行为测试（12/12 通过）：覆盖 `MeTinyBadge` 兼容入口复用、收藏分段、下载摘要、全部 9 个 Me 小组件（含 `MeFrequentSettingsWidget`），以及 4 个 `library/` 核心视图适配器（关注快捷筛选条、稍后再看分拣列表、本地留存头部、浏览历史列表）。因沙箱禁止调用 `/Users/glow/.local/zeron-cli/zeron` 及绑定本地 dev server 端口，macOS 无头截图待在 Zeron 非沙箱终端补跑，任务保持 `PARTIAL` / `In Progress`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：严格对齐 `vendor/ptilo/flutter/lib/features/me/` 与 `library/` 源回调签名、`flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 真机基线及 `ptilo_sage` 令牌（规避原版 `MeAppearanceWidget` 底部 8px 溢出）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：**受阻（0/4）** — 沙箱内 `./capture.sh` 报 `cannot start a dev server: Operation not permitted (os error 1)`，待 Zeron CLI 执行补齐。
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`（本轮聚焦无头行为、空态与回调参数）。
- 测试命令与结果：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh build --offline
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline
  ```
  结果：`0 type errors`，构建成功，`12 / 12 passed, 0 failed`（`BaselineAudit.test.tsx` 2/2、`LaneE.test.tsx` 7/7、`LibraryAdapters.test.tsx` 3/3）。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`
- `nsh/packages/venire-ui/src/components/me/PtiloDownloadActiveStrip.tsx`
- `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgets.tsx`
- `nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`
- `nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx`
- `nsh/migration/ptilo_ast/lanes/E/{nsh.json,tsconfig.json,theme.json,App.tsx,LaneE.test.tsx,LibraryApp.tsx,LibraryAdapters.test.tsx,capture_runner.tsx,capture.sh,HANDOFF.md}`
- `backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在允许 Zeron CLI 的本地终端运行 `nsh/migration/ptilo_ast/lanes/E/capture.sh` 补采 4 张 macOS 无头截图并核对 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png`。
- [ ] 待 Group E 完成剩余 `library/` 视图适配器后，由 `coordinator` 统一合入 `nsh/packages/venire-ui/src/index.ts` 与 `nsh/migration/ledger/`（本组未触碰共享热点文件、`.gen.tsx`、宿主或图片详情调用链）。
