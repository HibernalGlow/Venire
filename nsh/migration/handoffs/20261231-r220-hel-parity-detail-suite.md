# Handoff: `V29-R220-HEL-PARITY-DETAIL-SUITE` — 详情页明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-31`
- **Task**: `【V29-R220-HEL-PARITY-DETAIL-SUITE】详情页明暗双主题桌面/移动 4-Panel 对照套件`
- **Group Dir**: `nsh/migration/screenshots/group_detail_shell_real/`
- **Status**: `BLOCKED`（缺 `1920×1209` / `585×1209` 四组同尺寸真实 NSH 原图及浅色桌面/移动 Flutter 详情页基线，且沙盒阻止 `nsh-macos-host` 连接 XPC/WindowServer；**严禁标为 `VERIFIED`**）
- **Boundary**: 仅修改 `nsh/migration/screenshots/group_detail_shell_real/nsh-m3-icons.shim.ts`（补齐 1 行缺失导出 `CHAT`）并新增本回执；未修改源码、`vendor/`、`flutter/`、`backlog/`、`.nsh/`、共享热点文件或既有四联图；未执行 `git add/commit/push`。

## 1. 任务卡核对

- **`NSH-67`**（`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`）
  - `title`: `详情页动态颜色全量接入与全功能闭环修复（消除乱色与空壳功能）`
  - `status`: `To Do` | `priority`: `high` | `dependencies`: `["NSH-53", "NSH-37"]`
- **`NSH-4`**（`backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`）
  - `title`: `[Group F] PtiloImageDetailPage 像素对齐至 >=95%`
  - `status`: `In Progress` | `ordinal`: `4000` | `milestone`: `m-0` | `assignee`: `@group-f` | `dependencies`: `[]`
- **承接交接**: `20261230-r216c_hel-parity-detail-suite.md`（R216C）。

## 2. 目录关联、Zeron CLI 与工具链核查

- **已关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅供官方 CLI 使用，未翻阅或输出私密数据）。
- **命令与退出码**:
  1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`
     - `Data dir: /Users/glow/.zeron` | `Mode: synced` | `Engine: running (pid 695)` | `IPC: not listening on 127.0.0.1:27654`
  2. `echo '{"command":"pwd","cwd":"/Users/glow/Base/Code/Freya/Venire"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code=1`
     - `stderr`: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
  3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code=0`
     - `stdout`: `nsh 0.11.1 (9b9260c)`（`uv` 路径 `/opt/homebrew/bin/uv` → `uv/0.13.15`）

## 3. 真实 NSH 截图采集命令、Shim 修复与退出码

- **首次运行（修复前）**:
  - 命令（`cwd`: `nsh/migration/screenshots/group_detail_shell_real`，`RequiresNetworkAccess: true`）：
    ```bash
    CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
      /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx
    ```
  - 退出码：`1`（`247ms`）
  - 错误：`open("./DetailShellRealParity.tsx"): [MISSING_EXPORT] "CHAT" is not exported by "nsh-m3-icons.shim.ts".`（来源 `PtiloImageDetailPageParts.tsx:4:112`）
- **截图组 shim 修复（未碰源码）**:
  - 在 `nsh/migration/screenshots/group_detail_shell_real/nsh-m3-icons.shim.ts` 中新增 `export const CHAT = "comment";`。
- **二次运行（修复后）**:
  - 命令：同上。
  - 退出码：`1`（`1m 0s`）
  - 失败日志：
    ```text
    ✗ DetailShellRealParity.test.tsx › DesktopDetailSidebarHost real parity (dockedLeft & floatingCenter, Dark & Light) (1m 0s)
        open("./DetailShellRealParity.tsx"): the host did not connect in 60 s:
        2026-12-31 01:50:28.434 nsh-macos-host[61338:23748239] IORegisterForSystemPower failed
        2026-12-31 01:50:28.745 nsh-macos-host[61338:23748239] Error received in message reply handler: Connection invalid
        2026-12-31 01:50:28.745 nsh-macos-host[61338:23748251] Connection Invalid error for service com.apple.hiservices-xpcservice.
    error 1 test: 0 passed, 1 failed (1m 0s)
    ```

## 4. Flutter 基线与组内资产精确尺寸及极性核验

- **核验命令**: `/opt/homebrew/bin/uv run --offline --no-project --with pillow python ...` → `exit_code=0`

| 类别 | 文件名 | 尺寸 | `mean_rgb` | 极性 | 备注 |
| --- | --- | --- | ---: | --- | --- |
| FL 桌面暗色 | `flutter_latest/ptilo/desktop/detail-dockedRight.png` | `1920×1209` | `47.2` (`R=47.4 G=50.0 B=44.3`) | Dark | 右停靠基线就绪 |
| FL 桌面暗色 | `flutter_latest/ptilo/desktop/detail-dockedLeft.png` | `1920×1209` | `43.9` (`R=48.0 G=44.3 B=39.5`) | Dark | 左停靠基线就绪 |
| FL 桌面暗色 | `flutter_latest/ptilo/desktop/detail-center.png` | `1920×1209` | `36.4` (`R=39.5 G=37.3 B=32.3`) | Dark | 居中基线就绪 |
| FL 移动暗色 | `flutter_latest/ptilo/mobile/detail-comments.png` | `585×1209` | `31.8` (`R=32.1 G=35.0 B=28.3`) | Dark | 就绪 |
| FL 移动暗色 | `flutter_latest/ptilo/mobile/detail-ranking.png` | `585×1209` | `42.3` (`R=45.5 G=44.1 B=37.4`) | Dark | 就绪 |
| FL 桌面浅色 | 缺失（`desktop/` 下 12 张 `detail-*.png` 均为暗色） | 预期 `1920×1209` | — | Light | 缺失 |
| FL 移动浅色 | 缺失（`mobile/` 下 2 张 `detail-*.png` 均为暗色） | 预期 `585×1209` | — | Light | 缺失 |
| FL 历史宽屏暗色 | `flutter_latest/ptilo_detail_real_wide_dark.png` | `1800×1360` | `37.2` (`R=32.4 G=39.0 B=40.2`) | Dark | 仅作历史对照，不可混比 `1920×1209` |
| FL 历史移动暗色 | `flutter_latest/ptilo_detail_energy_dark.png` | `780×1654` | `42.2` (`R=39.9 G=45.6 B=41.1`) | Dark | 仅作历史对照，不可混比 `585×1209` |
| FL 历史移动浅色 | `flutter_latest/ptilo_detail_energy_light.png` | `780×1654` | `187.0` (`R=184.4 G=190.2 B=186.3`) | Light | 仅作历史对照，不可混比 `585×1209` |
| 组内旧 NSH 暗色 | `group_detail_shell_real/nsh/detail_host_dark.png` | `2560×1600` | `24.6` (`R=24.8 G=28.7 B=20.4`) | Dark | 旧尺寸，不可混比 |
| 组内旧 NSH 浅色 | `group_detail_shell_real/nsh/detail_host_light.png` | `2560×1600` | `227.8` (`R=231.3 G=232.6 B=219.5`) | Light | 旧尺寸，不可混比 |

## 5. 四组对照套件矩阵汇总（严格禁止跨尺寸/跨主题混比）

| 组别 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 1. 浅色桌面 (`1920×1209`) | 缺失 | 未产出 | 未生成 | N/A | N/A | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | 缺失 | 未产出 | 未生成 | N/A | N/A | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/detail-dockedRight.png` (`1920×1209`) | 未产出 | 未生成 | N/A | N/A | `BLOCKED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/detail-comments.png` / `detail-ranking.png` (`585×1209`) | 未产出 | 未生成 | N/A | N/A | `BLOCKED` |

> 前序同尺寸历史参考（非本轮 `1920×1209`/`585×1209` 产物，沿用 `20261230-r216c_hel-parity-detail-suite.md`）：宽屏暗色 `1800×1360` `MAE=13.58 / Match=48.4%`、移动 Energy Dark `780×1654` `MAE=5.76 / Match=93.9%`、移动 Energy Light `780×1654` `MAE=5.25 / Match=96.0%`。

## 6. 动态颜色与右停靠侧栏 (`dockedRight`) 只读核查

- **硬编码色值扫描**（`nsh/packages/venire-ui/src/components/detail/`，排除 `detail_tokens.ts`、`.test.*`、`.gen.*`、`.nsh/types/`）：
  - 仅剩 **1 处**硬编码 hex：`bento_detail_media_parity.tsx:438 -> color: "#FFFFFF",`。其余手写组件已通过 `useVenireExpressiveTheme()` / token 接入。
- **Shim 令牌检查**（`group_detail_shell_real/nsh-m3.shim.tsx`）：
  - `grep tertiaryContainer` 返回 **0 命中**（后续若新增组件引用 `tertiaryContainer` 需在 shim 补齐）。
- **右停靠侧栏 (`dockedRight`) 支持**：
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 已完整支持 `dockedRight`（`borderLeftWidth: mode === "dockedRight" ? 1 : 0`、`flexDirection: mode === "dockedLeft" ? "row" : "row-reverse"`、拖拽手柄符号翻转及窄屏自适应策略）。
  - 但当前组内 `DetailShellRealParity.tsx` 仍仅在 `dockedLeft` 与 `floatingCenter` 之间切换，尚未包含 `dockedRight` 与 `1920×1209` / `585×1209` 双端测试视口。

## 7. Top 5 差异说明

因当前沙盒受 macOS XPC/WindowServer 限制未产出 `1920×1209` 与 `585×1209` 四组真实 NSH 原图，且缺少浅色桌面/移动 Flutter 详情页基线，本轮未运行 `compare_parity.py`，无新的像素级 Top 5 差异数据。

## 8. 阻塞原因与解阻步骤

1. **阻塞原因**:
   - `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，`zeron tool call run_command --stdin` 缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL`（`exit_code=1`）。
   - 沙盒 `nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`（60s 超时，`exit_code=1`）。
   - `flutter_latest/ptilo/{desktop,mobile}/` 缺少浅色桌面 `1920×1209` 与浅色移动 `585×1209` 真实 Flutter 详情页基线。
2. **解阻步骤（在具备 macOS GUI WindowServer 的宿主机终端或 Zeron Agent 会话执行）**:
   - 补采浅色桌面 `1920×1209` 与浅色移动 `585×1209` 真实 Flutter 基线。
   - 在 `group_detail_shell_real/` 新增独立 R220 harness（含 `dockedRight`、`1920×1209` 桌面与 `585×1209` 移动明暗 4 态），执行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_detail_shell_real
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
       /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx
     ```
   - 产出 4 张同尺寸原图后，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成四联图并回填 MAE、`Match(<=12)` 与 Top 5 差异。
