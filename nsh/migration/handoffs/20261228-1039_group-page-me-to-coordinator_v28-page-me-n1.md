---
id: 20261228-1039_group-page-me-to-coordinator_v28-page-me-n1
from: group-page-me
to: coordinator
task: V28-PAGE-ME-N1 (related: NSH-9)
type: handoff
status: open
created: 2026-12-28 10:39
---

## 摘要

已产出独立的 `nsh/workbench/pages/PtiloMePage.tsx`（完整还原原版 Ptilo「我的（me）」页面结构并脱离 `App.tsx` 通用瀑布流网格），并在隔离目录 `nsh/migration/screenshots/group_page_me/` 完成 `nsh check --offline`（0 类型错误）与 headless 交互测试（1/1 通过）。因当前执行环境 `zeron status` 显示 IPC 未监听（`127.0.0.1:27654`）且沙箱内 `nsh-macos-host` 无法连接 WindowServer，macOS 实图截图与 4-Panel 对比待宿主桌面终端补跑，状态如实标为 `PARTIAL`。

## 实测与验收证据

- OpenSpec / DESIGN 与真源核对：
  - 对照 `vendor/ptilo/flutter/lib/features/me/`（`ptilo_me_page.dart`、`ptilo_me_account_header.dart`、`ptilo_me_content_widgets.dart`、`ptilo_me_control_widgets.dart`、`ptilo_me_downloads_widget.dart`、`ptilo_download_active_strip.dart`、`ptilo_me_widgets.dart`）及既有 `nsh/workbench/MeShowcase.tsx`。
  - 对照真机基线原图：
    - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`（1920×1209）
    - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`（585×1209）
  - 复用 `nsh/packages/venire-ui/src/components/me/*` 组件与 `FREYA_ME_PLACEMENTS`，兼容 `src/freyaSharedStore.ts`（`PtiloMeSharedStoreLike`）与 `src/ptiloBackend.ts`（`PtiloMeAccountSummaryLike` / `PtiloMeArtworkLike`），修复了 Flutter 桌面基线 `MeAppearanceWidget` 底部 8px 溢出（调整为 `customHeightDp: 118`）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：**受阻（PARTIAL）** — 未能采集 `nsh/tab-me-desktop.png` 与 `nsh/tab-me-mobile.png`，暂未生成四联图。
  - 原图基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`、`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`
  - 待生成产物：`nsh/migration/screenshots/group_page_me/nsh/tab-me-{desktop,mobile}.png`、`nsh/migration/screenshots/group_page_me/compare/tab-me-{desktop,mobile}.png`
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`（本轮聚焦独立页面结构拆解与 headless 状态交互）。
- 测试命令与结果：
  1. `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）。
  2. `nsh check --offline` → `exit 0`（`✓ No type errors in .`）。
  3. `nsh test --offline` → `exit 1`（`2 tests: 1 passed, 1 failed`；`headless interactions` **PASS** 59ms；`screenshots` 提示需 `--target macos`）。
  4. `nsh test --target macos --offline`（无网络）→ `exit 1`（`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`）。
  5. `nsh test --target macos --offline`（放开网络）→ `exit 1`（60s 超时，`nsh-macos-host`: `Connection Invalid error for service com.apple.hiservices-xpcservice.`）。
  6. `which paseo paseocli` → 无可用 Paseocli 备选。

## 涉及改动文件

- `nsh/workbench/pages/PtiloMePage.tsx`（新建，导出 `PtiloMePage` 及结构化 props 接口）
- `nsh/migration/screenshots/group_page_me/nsh.json`（新建）
- `nsh/migration/screenshots/group_page_me/tsconfig.json`（新建）
- `nsh/migration/screenshots/group_page_me/App.tsx`（新建）
- `nsh/migration/screenshots/group_page_me/MePage.test.tsx`（新建）
- `nsh/migration/handoffs/20261228-1039_group-page-me-to-coordinator_v28-page-me-n1.md`（本文件）

未修改：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在可访问 WindowServer 的本地终端执行截图与对比：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_me
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline
  uv run --no-project --with pillow python ../../tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-me.png nsh/tab-me-desktop.png \
    compare/tab-me-desktop.png "PtiloMePage Desktop 1920x1209"
  uv run --no-project --with pillow python ../../tools/compare_parity.py \
    ../flutter_latest/ptilo/mobile/tab-me.png nsh/tab-me-mobile.png \
    compare/tab-me-mobile.png "PtiloMePage Mobile 585x1209"
  ```
- [ ] 待 `coordinator` 统一将 `<PtiloMePage />` 接入 `nsh/workbench/App.tsx` 的 `tab === "me"` 分支，替代通用瀑布流渲染。
