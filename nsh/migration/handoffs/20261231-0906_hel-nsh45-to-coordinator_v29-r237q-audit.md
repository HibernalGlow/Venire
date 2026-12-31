# 【V29-R237Q-HEL-NSH-45】`NSH-45` 核对、标题错配说明与增量实跑验证

- **Task Marker**: `[V29-R237Q-HEL-NSH-45]`
- **From**: `worker (r237q-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL`（**不得标为 `VERIFIED`**：存在派单标题与任务卡错配，当前终端沙箱缺失 `/Users/glow/.cargo/bin/cargo` 导致 `cargo test` 与 `nsh test` 阻塞，且四联图 `Match(<=12)=93.0% < 95%`）
- **Constraints Check**:
  - 仅新增本独立 handoff 与独立四联图 `nsh/migration/screenshots/parity_r237q_nsh45/bubbles_dark_4panel.png`。
  - 未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`）。
  - 未修改业务源码、未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。

## 1. 任务卡与派单标题核对（发现错配）

- **派单标题**：`NSH-45（加载性能基准与启动优化）`
- **实际 `NSH-45` 任务卡**：`backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（`status: To Do`，`priority: medium`，`dependencies: NSH-43, NSH-44`）
  - 实际范围：将工作区气泡状态机收敛至 `core/venire_bubbles_core`，由 `BubblesFacade`（`venire-bubbles-nshm`）驱动 NSH UI 并兼容 `flutter/packages/venire_workspace_bubbles`。
  - 最近已有交接：`nsh/migration/handoffs/20261231-r227_hel-nsh45-bubbles-verify.md`（状态 `PARTIAL`）。
- **加载性能基准实际对应任务卡**：`backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`status: To Do`，`priority: high`，`dependencies: NSH-61`）
  - 最近已有交接：`nsh/migration/handoffs/20261231-r227_hel-nsh64-hd-bench.md`（状态 `PARTIAL`，独立基准产物 `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`）。
- `backlog/tasks/` 下检索 `启动优化` 返回 0 匹配。请 `coordinator` 确认后续 `R237Q` 续派是指向 `NSH-45`（工作区气泡）还是 `NSH-64`（加载性能基准）。

## 2. 本轮实跑命令、退出码与产物

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `wc -l nsh/workbench/App.tsx` | `0` | `555` 行（满足 `<= 600` 行约束） |
| `grep -rn "venire_bubbles_core" flutter/packages/venire_workspace_bubbles \| wc -l` | `0` | `14` 处兼容引用保持完整 |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png nsh/migration/screenshots/parity_r237q_nsh45/bubbles_dark_4panel.png "NSH-45 Bubbles Dark (r237q)"` | `0` | **`MAE=8.79`**, **`Match(<=12)=93.0%`**（低于 `95.0%` 门禁） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.cargo/bin/cargo test --manifest-path core/venire_bubbles_core/Cargo.toml` | `127` | `/bin/sh: /Users/glow/.cargo/bin/cargo: No such file or directory`（终端沙箱不可见 `cargo`） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.cargo/bin/cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` | `127` | `/bin/sh: /Users/glow/.cargo/bin/cargo: No such file or directory` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesFacadeContract.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

### 四联图证据路径
- **Flutter 原图**：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png`
- **NSH 原图**：`nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png`
- **本轮四联图**：`nsh/migration/screenshots/parity_r237q_nsh45/bubbles_dark_4panel.png`（基于既有桌面深色裁剪基线，`MAE=8.79`，`Match(<=12)=93.0%`）
- **差异说明**：未达 `95.0%` 门禁，且仍缺同时间桌面亮色与移动端双端真实运行态截图。

## 3. 阻塞项与剩余步骤

1. **确认卡号与范围**：由 `coordinator` 明确本线继续推进 `NSH-45`（工作区气泡后端化迁移）还是改派 `NSH-64`（超高清图与大压缩包加载速度基准对比测试）。
2. **宿主环境复跑 Rust / NSH 测试**（需暴露 `cargo` 并统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
   - `cargo test --manifest-path core/venire_bubbles_core/Cargo.toml`
   - `cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`
   - `nsh test --target macos --offline BubblesFacadeContract.test.ts`（同步核对第 832 行 `trimUnderMemoryPressure` 断言）
   - `nsh test --target macos --offline BubblesShowcase.test.tsx`（同步核对第 419 行 `energyDark.primary` 与 `calmDark.primary` 同值 `#F2F3F5` 问题，并在允许启动 dev server 的宿主环境重跑 3 项 UI 用例）
3. **NSH-45 切流与截图门禁**：待 `coordinator` 评估在 `nsh/workbench/nsh.json` 注册 `venire-bubbles-nshm` 并完成 `appBubblesController.ts` 切流后，补齐桌面/移动端、亮色/暗色同时间真实 Flutter vs NSH 四联图并达成 `Match(<=12) >= 95%`。
