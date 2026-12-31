# 【V29-R237Y-HEL-NSH-45】`NSH-45` 工作区气泡后端化迁移核验与双端四联图审计

- **Task Marker**: `[V29-R237Y-HEL-NSH-45]`
- **Task**: `NSH-45`（工作区气泡后端化迁移：`venire_bubbles_core` 驱动 NSH 气泡 UI 并兼容 Flutter）
- **Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（`status: To Do`，`priority: medium`，`dependencies: NSH-43, NSH-44`）
- **From**: `worker (r237y-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL`（**不得标为 `VERIFIED`**：当前 `client:run_command` 沙箱无法运行 `cargo`/`nsh test` 且 `zeron tool call run_command` 缺少 `ZERON_RUN_FILE`/`ZERON_MCP_URL`；`venire-bubbles-nshm` 尚未注册至 `nsh/workbench/nsh.json`；`appBubblesController.ts` 尚未切流至 `BubblesFacade`；既有桌面深浅色四联图均未达 `Match(<=12) >= 95%`）
- **Constraints Check**:
  - 仅新增本独立 handoff 与独立四联图产物目录 `nsh/migration/screenshots/parity_r237y_nsh45/`。
  - 未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`、`App.tsx`）。
  - 未修改业务源码、未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。

## 1. 架构与迁移现状核对（Rust-First / Facade / Flutter 兼容）

- **纯 Rust Core**：`core/venire_bubbles_core/` 含 `model.rs`、`engine.rs`、`engine_persistence.rs`、`placement.rs`、`retention.rs`、`ffi.rs`、`lib.rs`。`verify_nsh43_core_boundaries.py` 校验通过（16 个 `core/` crate 零 FRB 污染）。
- **Thin `nshm` Facade**：`nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs` 以 `default-features = false` 链接 `venire_bubbles_core`，暴露 `BubblesFacade` 共 6 个导出：`engine_create`、`engine_dispose`、`engine_dispatch`、`engine_snapshot`、`resolve_placement`、`estimate_bytes`。
- **尚未完成的接线缺口（精确文件与行）**：
  1. `nsh/workbench/nsh.json` 已注册 `venire-novel-nshm`、`venire-state-nshm`，**尚未注册 `venire-bubbles-nshm`**。
  2. `nsh/packages/venire-ui/src/components/bubbles/types.ts:28` 定义 `BubbleBarVisualState = "collapsed" | "expanded"`，缺失 Rust 枚举值 `"stashed"`。
  3. `nsh/workbench/src/appBubblesController.ts` 仍维护平行 TS 状态与保留逻辑（`rawById`、`lastUsedAtById`、`usageById`、`computeDormantWorkspaceIds`、`resolveMobileBubblePlacement`、`bubbles.load/save/clear` RPC），尚未切流至 `BubblesFacade`。
  4. `nsh/workbench/BubblesFacadeContract.test.ts` 第 832 行仍断言 `trimUnderMemoryPressure` 不存在于返回对象上，与 `appBubblesController.ts` 已导出现状冲突。
  5. `nsh/workbench/BubblesShowcase.test.tsx` 第 419 行断言 `energyDark.primary !== calmDark.primary`，但当前两者均为 `#F2F3F5`。
- **Flutter 兼容层**：`flutter/packages/venire_workspace_bubbles` 共 14 处 `venire_bubbles_core` 引用保持完整。
- **行数门禁**：`nsh/workbench/App.tsx` 实测 `555` 行（满足 `<= 600` 行）。

## 2. 本轮实跑命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `wc -l nsh/workbench/App.tsx` | `0` | `555 nsh/workbench/App.tsx` |
| `grep -rn "venire_bubbles_core" flutter/packages/venire_workspace_bubbles \| wc -l` | `0` | `14` |
| `cargo test --manifest-path core/venire_bubbles_core/Cargo.toml`（`CARGO_TARGET_DIR=.../nsh/workbench/target`） | `0`（stderr 报错） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（未真正执行用例） |
| `cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`（同上） | `0`（stderr 报错） | 同上 `os error 17`（未真正执行用例） |
| `.../build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline VenireBubbleInlineEntryMotion.test.tsx` | `0`（stdout 报错） | `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml: error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ... bubbles_dark_4panel.png "NSH-45 Bubbles Dark (r237y)"` | `0` | **`MAE=8.79`, `Match(<=12)=93.0%`**（`< 95.0%` 门禁） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ... bubbles_light_4panel.png "NSH-45 Bubbles Light (r237y)"` | `0` | **`MAE=59.87`, `Match(<=12)=0.7%`**（`< 95.0%` 门禁，既有浅色基线与 NSH 裁剪存在严重差异） |

### 原图与四联图证据路径
- **Dark Flutter 原图**：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png`
- **Dark NSH 原图**：`nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png`
- **Dark 四联图输出**：`nsh/migration/screenshots/parity_r237y_nsh45/bubbles_dark_4panel.png`（`MAE=8.79`, `Match(<=12)=93.0%`）
- **Light Flutter 原图**：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png`
- **Light NSH 原图**：`nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_light.png`
- **Light 四联图输出**：`nsh/migration/screenshots/parity_r237y_nsh45/bubbles_light_4panel.png`（`MAE=59.87`, `Match(<=12)=0.7%`）

## 3. 阻塞项与剩余步骤（供 `coordinator` 统筹）

1. **宿主终端复跑 Rust 与 NSH 单测**（需在非沙箱宿主或暴露 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的 Zeron 会话中执行）：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`
   - `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline VenireBubbleInlineEntryMotion.test.tsx`
   - `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesFacadeContract.test.ts`
   - `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx`
2. **由 `coordinator` 评估共享配置注册与切流**：
   - 在 `nsh/workbench/nsh.json` 注册 `venire-bubbles-nshm`；
   - 补齐 `BubbleBarVisualState` 的 `"stashed"` 成员并将 `appBubblesController.ts` 切流至 `BubblesFacade`（移除 TS 侧重复 LRU/保留/位置裁决）；
   - 对齐 `BubblesFacadeContract.test.ts`（第 832 行 `trimUnderMemoryPressure`）与 `BubblesShowcase.test.tsx`（第 419 行 `#F2F3F5` 同值断言）。
3. **补齐同尺寸同主题同时间双端截图并达标**：
   - 重点排查 `sidebar_bubbles_real_light.png` vs `sidebar_bubbles_nsh_crop_light.png` 的 `MAE=59.87` / `Match=0.7%` 差异；
   - 补齐桌面/移动端、深色/浅色同时间真实 Flutter vs NSH 四联图并全部达成 `Match(<=12) >= 95%` 后再标记 `VERIFIED`。
