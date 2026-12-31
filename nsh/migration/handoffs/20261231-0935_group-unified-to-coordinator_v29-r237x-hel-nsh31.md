---
id: 20261231-0935_group-unified-to-coordinator_v29-r237x-hel-nsh31
from: group-unified
to: coordinator
task: NSH-31
type: handoff
status: open
created: 2026-12-31 09:35
---

# [V29-R237X-HEL-NSH-31] NSH-31 Unified UI 适配核对与基准截图验收回执

- **状态**: `PARTIAL` / `BLOCKED`（**不得标为 `VERIFIED`**）
- **任务卡**: `backlog/tasks/nsh-31 - 多站点适配-Unified-UI-适配与基准截图验收.md`（`ordinal: 31000`，依赖 `NSH-13`、`NSH-14`，当前 `In Progress`）
- **写域边界**: 仅新增本 handoff 文件与 `nsh/migration/screenshots/group_unified/compare/r237x_proxy_*.png` 隔离四联对比图；未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 环境与工具执行实测（`glow-air`）

- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。`zeron mcp servers` 在非 Zeron Agent 会话下报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。
- **Cargo/Rustup/NSH 环境变量说明**: `client:run_command` 默认 `HOME=/Users/glow/.gemini/users/user1`，须显式指定 `PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH"`、`HOME=/Users/glow`、`CARGO_HOME=/Users/glow/.cargo`、`RUSTUP_HOME=/Users/glow/.rustup`、`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
- **`nsh check --offline`**: `exit_code=1`（`nsh-m3 0.3.3 ships no API record`；离线状态下无法下载 `@typescript/typescript-darwin-arm64-7.0.2.tgz`，`warn skipped the type check`）。
- **`nsh build --offline`**: `exit_code=0`（`✓ Built the Rust crate nsh-m3 (3.3s)`，`✓ Built App.tsx into .nsh/out (25.2 KB js, 90.5 KB bytecode, 4 assets, 114ms)`）。
- **`nsh test --target macos --offline UnifiedRealParity.test.tsx`**: 两次启动均在 `Building the Rust crate nsh-m3…` 阶段长时间挂起无进展，已主动终止（`exit_code=9`）避免残留进程。未产出新的 R26 实拍 PNG。

## 2. 静态规范扫描与新发现缺陷

| 文件 | 行数 | `hex` | `numberOfLines` | `<svg>` | `accessibilityLabel` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `App.tsx` | 2 | 0 | 0 | 0 | 0 |
| `UnifiedComponents.tsx` | 391 | 0 | 0 | 0 | 19 |
| `UnifiedRealParity.tsx` | 348 | 0 | 0 | 0 | 15 |
| `unified_data.ts` | 194 | 0 | 0 | 0 | 12 |
| `UnifiedRealParity.test.tsx` | 79 | 0 | 0 | 0 | 0 |

- **新确认的浅色切换失效根因**: `UnifiedRealParity.tsx` 中 `toggle-theme` 仅更新本地 `isDark` signal，但实查 `nsh-m3@0.3.3` 的 `src/theme/provider.rs`，`ThemeProvider` 的 `render` 回调直接读取系统 `dark()`（`if dark() { &palette.dark } else { &palette.light }`），不接受外部 `isDark` prop；因此测试脚本触发 `toggle-theme` 不会实际切到浅色主题。

## 3. 基线核对与四联对比图（NON-ISO 代理）

- **真实 Flutter 基线缺口**: `nsh/migration/screenshots/flutter_latest/unified/` 仍不存在（`No such file or directory`）；仓库仅存在 `nsh/migration/screenshots/flutter_latest/ptilo_search_energy_dark_unified.png`（搜索条局部图），缺完整 Unified 桌面（`1920×1209`）与移动（`585×1209`）真源基线。
- **本轮隔离产出（`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`，均 `exit_code=0`）**:

| 对比图（`nsh/migration/screenshots/group_unified/compare/`） | 参考图（NON-ISO） | NSH 图（R1 留档） | MAE | Match(`<=12`) |
| --- | --- | --- | ---: | ---: |
| `r237x_proxy_unified_desktop_dark_latest_vs_hub0.png` | `flutter_latest/ptilo/desktop/hub-0.png` | `group_unified/nsh/unified_desktop_dark_latest.png` | `69.09` | `25.8%` |
| `r237x_proxy_unified_mobile_dark_latest_vs_hub0.png` | `flutter_latest/ptilo/mobile/hub-0.png` | `group_unified/nsh/unified_mobile_dark_latest.png` | `68.33` | `25.7%` |
| `r237x_proxy_unified_desktop_dark_latest_vs_search_strip.png` | `flutter_latest/ptilo_search_energy_dark_unified.png` | `group_unified/nsh/unified_desktop_dark_latest.png` | `46.58` | `3.9%` |

> 上述四联图均基于 NON-ISO 代理基线（`hub-0.png` 与局部搜索条），仅作差异定位留档，**不代表真实同构还原度**。R1 移动实拍目视确认底部浮条遮挡卡片与底部导航左右截断问题仍需待 R26 新实拍复核。

## 4. 阻塞与剩余步骤

- [ ] 排查 `nsh test --target macos --offline` 在 `Building the Rust crate nsh-m3…` 阶段挂起原因（或待共享构建锁释放后），复跑 `UnifiedRealParity.test.tsx` 产出 6 张 R26 实拍 PNG 并目视确认移动端 `NavigationBar` 是否消除裁切。
- [ ] 修复 `UnifiedRealParity.tsx` 测试浅色切换方式（`ThemeProvider` 跟随系统 `dark()`，需在测试 `open()` 或 `nsh-m3` 主题覆盖中显式驱动浅色色板）。
- [ ] 采集真实 Unified Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/`，再重跑 `compare_parity.py` 并冲刺 `Match(<=12) >= 95%`。
