# [V29-R238D-HEL-NSH-1] NSH-1 Group A VenireSidebar 真实基线复核与阻断交接

- **任务唯一标记**: `V29-R238D-HEL-NSH-1`
- **任务卡**: `NSH-1` — `[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收`
- **ordinal / 依赖 / 认领**: `ordinal: 1000` / `dependencies: []` / `@group-a`
- **状态**: **`PARTIAL / BLOCKED`**（禁止标 `VERIFIED`；缺最新 NSH 测试/重采及 4 态 Expressive 与同尺寸 `1920×1209`/`585×1209` 真实基线对比）
- **日期**: `2026-12-31`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **本轮修改范围**: 仅新增本独立交接文件及隔离对比产物目录 `nsh/migration/screenshots/v29_r238d_hel_nsh1/compare/`；未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`）、其他组目录、系统设置或运行中应用。

---

## 1. 源码与卫生审计（`AGENTS.md` 规范核查）

- `nsh/workbench/App.tsx`: **555 行**（满足 `<= 600` 行红线）
- `nsh/workbench/SidebarShowcase.tsx`: **182 行**
- `nsh/workbench/SidebarShowcase.test.tsx`: **362 行**
- `nsh/packages/venire-ui/src/components/sidebar/` 全部 **12** 个文件：均 `<= 1000` 行，**`numberOfLines = 0`**、**`<svg>/<Svg> = 0`**、**`hex = 0`**（语义色已收敛至 `sidebar_theme.ts` 与 `nsh-m3@0.3.3`）。

| 文件 | 行数 | nol | svg | hex |
| --- | ---: | ---: | ---: | ---: |
| `VenireNavigationMark.tsx` | 137 | 0 | 0 | 0 |
| `VenireSidebar.tsx` | 317 | 0 | 0 | 0 |
| `VenireSidebarFooterRow.tsx` | 81 | 0 | 0 | 0 |
| `VenireSidebarGroupHeader.tsx` | 52 | 0 | 0 | 0 |
| `VenireSidebarNavItem.tsx` | 271 | 0 | 0 | 0 |
| `VenireSidebarWorkspaceHeader.tsx` | 156 | 0 | 0 | 0 |
| `VenireSidebarWorkspaceQuickStrip.tsx` | 138 | 0 | 0 | 0 |
| `VenireWorkspaceEmblem.tsx` | 66 | 0 | 0 | 0 |
| `navigation_workspace_models.tsx` | 305 | 0 | 0 | 0 |
| `navigation_workspace_parity.tsx` | 488 | 0 | 0 | 0 |
| `navigation_workspace_widget.tsx` | 256 | 0 | 0 | 0 |
| `sidebar_theme.ts` | 174 | 0 | 0 | 0 |

---

## 2. 命令执行记录与退出码

| 命令 | 退出码 | 摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`** |
| `echo '{"command":"echo ZERON_OK && pwd"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline SidebarShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙箱屏蔽 `/Users/glow/.cargo/bin`、`/Users/glow/.local/bin`、`/Users/glow/.nsh/bin`：`Operation not permitted`） |
| 独立目录 `compare_parity.py` 批量 8 态对比 | `0` | 输出至 `nsh/migration/screenshots/v29_r238d_hel_nsh1/compare/` |
| 独立目录 5 帧动效胶片合成与统计 | `0` | 输出至 `nsh/migration/screenshots/v29_r238d_hel_nsh1/compare/venire_sidebar_motion_filmstrip.png` |

---

## 3. 截图尺寸核对与 4-Panel 对比实测（隔离目录）

### 3.1 整页实机尺寸核对
- 真实 Flutter 桌面整页：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`（`1920×1209`, RGBA）
- 真实 Flutter 移动整页：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209`, RGBA）
- 既有 NSH 装配图尺寸不匹配：`assembled_demo_desktop_dark.png`（`2360×1520`）、`assembled_demo_mobile_dark.png`（`780×1548`），不可直接作为同尺寸验收图。

### 3.2 既有 8 态组件截图 4-Panel（`nsh/migration/screenshots/v29_r238d_hel_nsh1/compare/`）

| 状态 | 尺寸 | MAE | Match(`<=12px`) | 输出文件 |
| --- | --- | ---: | ---: | --- |
| Expanded Bare Dark | `220×800` | `7.20` | `90.2%` | `venire_sidebar_energy_dark_4panel.png` |
| Expanded Bare Light | `220×800` | `6.77` | `92.5%` | `venire_sidebar_energy_light_4panel.png` |
| Expanded Shapes+Overlap Dark | `220×800` | `9.03` | `88.0%` | `venire_sidebar_shapes_dark_4panel.png` |
| Expanded Shapes+Overlap Light | `220×800` | `7.21` | `90.5%` | `venire_sidebar_shapes_light_4panel.png` |
| Collapsed Bare Dark | `64×800` | `5.40` | `90.3%` | `venire_sidebar_collapsed_bare_dark_4panel.png` |
| Collapsed Bare Light | `64×800` | `5.16` | `93.5%` | `venire_sidebar_collapsed_bare_light_4panel.png` |
| Collapsed Shapes+Overlap Dark | `64×800` | `10.47` | `82.9%` | `venire_sidebar_collapsed_shapes_dark_4panel.png` |
| Collapsed Shapes+Overlap Light | `64×800` | `6.76` | `86.5%` | `venire_sidebar_collapsed_shapes_light_4panel.png` |
| Expressive (`calm_m3e`) 4 态 | `220×800` / `64×800` | — | — | 缺失 Flutter 基线（`flutter=False, nsh=True`） |

### 3.3 既有 5 帧动效胶片（`venire_sidebar_motion_filmstrip.png`）
- **Avg MAE**: `5.23` | **Avg Match(`<=12px`)**: `90.8%`
- 分帧：`t000`: MAE `1.56` / `97.0%`；`t060`: MAE `4.10` / `89.9%`；`t120`: MAE `6.59` / `87.2%`；`t200`: MAE `6.94` / `90.1%`；`t300`: MAE `6.97` / `90.0%`。

---

## 4. 阻塞根因与剩余步骤

1. **Zeron IPC 未监听与会话变量缺失**：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，且当前无 `ZERON_RUN_FILE` / `ZERON_MCP_URL`。
2. **沙箱权限限制**：`client:run_command` 无法访问 `/Users/glow/.cargo/bin`（`Operation not permitted`），导致 `nsh test --target macos --offline SidebarShowcase.test.tsx` 报 `error run cargo metadata: No such file or directory (os error 2)`。
3. **待宿主/Zeron 有效会话执行**：
   1. 以 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 实跑 `SidebarShowcase.test.tsx` 并重采最新 NSH 12 态 + 5 帧动效原图。
   2. 补采 Expressive (`calm_m3e`) 4 态真实 Flutter 基线，以及同尺寸 `1920×1209` / `585×1209` 桌面/移动端真实对照图。
   3. 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 复测四联图，全部达到 `Match(<=12px) >= 95%` 后再由 coordinator 标记 `VERIFIED`。
