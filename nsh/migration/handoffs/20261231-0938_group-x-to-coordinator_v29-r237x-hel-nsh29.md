# V29-R237X-HEL-NSH-29 Handoff

- **Task Tag**: `V29-R237X-HEL-NSH-29`
- **Card**: `NSH-29` (`[多站点适配] X UI 适配与 Flutter 基准截图验收`, `ordinal: 29000`, `milestone: m-1`, `dependencies: NSH-13, NSH-14`)
- **Date**: `2026-12-31`
- **From**: `@group-x`
- **To**: `coordinator`
- **Status**: `BLOCKED` / `PARTIAL`（**缺真实 Flutter 基线与宿主截图，不得宣称 `VERIFIED`**）
- **Git Commit**: 未执行 `git commit`

## Scope & Boundary Audit

- 未修改共享热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- 未修改系统设置、未重启应用、未打开新标签。
- 仅新增独立零依赖 harness 目录 `nsh/migration/screenshots/group_x_r237x/` 与本独立交接文件。

## Baseline & Source Check

- `vendor/ptilo` HEAD：`27bc6bf9c` (`2026-12-26 13:16:31 +0800`, `venire` 分支)。
- `vendor/ptilo/flutter/lib/features/x/` 最新提交：`27ea6aaae` (`2026-12-18 15:59:34 +0800`, `fix(navigation): 搜索气泡与 X 时间线保活并保留返回现场`)。
- `vendor/ptilo/flutter/lib/site_icons/x.svg`：存在（379 bytes）。
- `nsh/migration/screenshots/flutter_latest/x/`：**不存在**（`NO_X_BASELINES`），缺失桌面端 `1920×1209` 与移动端 `585×1209` 真实 Flutter App 基准截图。

## Static Audit of Existing X Adaptation

检查范围：`nsh/packages/venire-ui/src/components/x/`、`nsh/workbench/XSiteShowcase.tsx`、`nsh/workbench/XPageDataWireHarness.tsx`。

- 硬编码 Hex 色值：**0 命中**
- `numberOfLines`：**0 命中**
- `<svg`：**0 命中**
- 旧控制流/禁用 API（`Each` / `If` / `Pressable` / `ScrollView` / `onCleanup`）：**0 命中**
- 遗留 `errorContainer` / `onErrorContainer`：**16 行命中**（待后续单独收敛为 `surfaceContainerHigh` + `error` 描边/文字色）：
  - `nsh/workbench/XSiteShowcase.tsx:376`
  - `nsh/packages/venire-ui/src/components/x/ui/x_article_sheet.tsx:118`
  - `nsh/packages/venire-ui/src/components/x/ui/x_compose_sheet.tsx:151,152,288`
  - `nsh/packages/venire-ui/src/components/x/ui/x_user_profile_view.tsx:34`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_feed.tsx:644`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_video.tsx:56,57`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_sections.tsx:101,159`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:183,184,292,374`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_optimistic_like.tsx:37`

## New Isolated Harness Created

目录：`nsh/migration/screenshots/group_x_r237x/`（基于 `group_pawchive_r236` 零依赖 shim 模板，直接挂载真实 `venire-ui` X 组件）：
- `nsh.json`（alias `nsh-m3` / `nsh-m3/icons/rounded` / `venire-ptilo-native` 至本地 shim，避免 `.describe.lock` 竞争）
- `App.tsx`
- `XM3SiteHome.tsx`（挂载 `PtiloSiteGlyph`、`XPostCard`、`XDmRoomRow`、`XDmMessageRow`、`XNotificationStatePane`、`getXUiScheme`、`resolveSiteDockLayout`、`X_DEFAULT_HOME_TIMELINE_TABS`、`X_SITE_PRESET`；错误态使用 `surfaceContainerHigh` + `borderColor: scheme().error`）
- `XM3Parity.test.tsx`（桌面 `960×604` @2x → `1920×1208`，移动 `293×604` @2x → `586×1208`；覆盖 Dark / Light / Energy、搜索模式筛选、时间线标签、空态与错误态重试）
- 复制模板依赖：`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`assets/`

## Verification Commands & Exact Exit Codes

1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
   - `Engine: running (pid 695)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code: 1`
   - `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`
3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code: 0`
   - `nsh 0.11.1 (9b9260c)`
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline XSiteShowcase.test.tsx`（含 `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo`）→ `exit_code: 1`
   - `error File exists (os error 17)`（`XPageDataWire.test.tsx` 与 `nsh check --offline` 同错）
   - 注：未显式设置 `HOME=/Users/glow` 时，因沙箱默认 `$HOME=/Users/glow/.gemini/users/user1`，报错 `cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`。
5. 独立 harness `nsh/migration/screenshots/group_x_r237x/` 执行 `nsh test --target macos --offline XM3Parity.test.tsx`：
   - 沙箱默认禁回环 → `exit_code: 1`：`open("./XM3SiteHome.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
   - 开启回环后 → `nsh-macos-host` 60s 未连上并被终止（`exit_code: 9`）：
     `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`
6. `uv run --no-project --with pillow python --version` → `uv: command not found`；系统托管 `python3` 可用 Pillow `13.0.0`。
7. 四联图 `nsh/migration/tools/compare_parity.py`：未执行（缺真实 Flutter X 基线及已完成 NSH 宿主截图），无 `MAE` / `Match(<=12)` 数值。

## Remaining Steps (for Unsandboxed Runner / Coordinator)

1. 在非沙箱宿主终端（或完整 Zeron agent 会话）运行独立 harness 采集 NSH 截图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_x_r237x
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline XM3Parity.test.tsx
   ```
2. 补采 `nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 真实 Flutter App 基准截图（桌面 `1920×1209`、移动 `585×1209`）。
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"`（或 Pillow `13.0.0` `python3`）产出四联图并记录 `MAE` / `Match(<=12)`，确认 `>= 95%` 后再标为 `VERIFIED`。
4. 后续可按 `r201` 规范继续清理上述 16 处遗留 `errorContainer`/`onErrorContainer`。
