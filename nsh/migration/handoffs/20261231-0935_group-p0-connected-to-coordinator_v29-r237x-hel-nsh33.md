---
id: 20261231-0935_group-p0-connected-to-coordinator_v29-r237x-hel-nsh33
from: group-p0-connected
to: coordinator
task: NSH-33
marker: V29-R237X-HEL-NSH-33
type: verification-and-handoff
status: partial
created: 2026-12-31 09:35
---

# V29-R237X-HEL-NSH-33 Handoff — NSH-33 Connected Group

## 1. 任务与现状核对

- **任务卡**: `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`（`ordinal: 33000`, `dependencies: []`, `status: In Progress`）
- **前序交接**: `nsh/migration/handoffs/20261231-0432_group-p0-connected-to-coordinator_v29-r227-hel-nsh33.md`
- **组件实现核对（写域内，零共享热点修改）**:
  - `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`：水平模式与 `PtiloConnectedPillGroup` 100% 委托 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` + `<ButtonGroupItem>`；保留 `single / leading / middle / trailing` 拓扑与四圆角解析、纵向 `direction="vertical"` 回退（含尾部溢出触发按钮）、`equalWidth`、`maxVisibleItems` 与 `availableWidth` 窄屏降级。
  - `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`：已含 `displayMode={props.compact ? "iconOnly" : "expanded"}` 修复（对应 R3 移动四联图中 `图下信息 / 叠层标题 / 纯净画框` 折两行差异），使用 `VENIRE_EXPRESSIVE_SURFACES` 动态主题 Token，无硬编码色值、无 `numberOfLines`、无内联 `<svg>`。
  - `nsh/migration/screenshots/group_p0_connected/ConnectedScene.tsx`：覆盖 `tonal / filled / outlined / vertical / single` 与 `ConnectedSettingsToolbar`，接入动态主题 Token。

## 2. 本轮新增隔离产物（不覆盖历史目录）

- `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.r237.test.tsx`（由 `ConnectedGroup.r227.test.tsx` 复制隔离，输出路径指向 `r237/`）
- `nsh/migration/screenshots/group_p0_connected/r237/`（空目录，等待非沙箱终端写入实图）
- `nsh/migration/handoffs/20261231-0935_group-p0-connected-to-coordinator_v29-r237x-hel-nsh33.md`（本文件，append-only）

## 3. 实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline --headless ConnectedGroup.r237.test.tsx` | `1` | `error File exists (os error 17)`（同时 `ls -ld /Users/glow/.nsh /Users/glow/.cargo /Users/glow/.rustup` 返回 `Operation not permitted`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `2` | 沙箱无 DNS 访问 `https://pypi.org/simple/pillow/`；`/opt/homebrew/bin/python3` 缺 `PIL`（`ModuleNotFoundError: No module named 'PIL'`） |
| `git status --short nsh/packages/venire-ui/src/components/chrome nsh/migration/screenshots/group_p0_connected` | `0` | 仅新增 `?? nsh/migration/screenshots/group_p0_connected/ConnectedGroup.r237.test.tsx` |

## 4. 既有基线原图与四联图（历史实证，非本轮重采）

- **桌面 R3**:
  - Flutter 原图: `nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_desktop.png`
  - NSH 原图: `nsh/migration/screenshots/group_p0_connected/r3/nsh_connected_desktop.png`
  - 四联图: `nsh/migration/screenshots/group_p0_connected/r3/parity_connected_desktop_4panel.png`（`MAE=4.33`, `Match(<=12)=95.8%`）
- **移动 R3**:
  - Flutter 原图: `nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_mobile.png`
  - NSH 原图: `nsh/migration/screenshots/group_p0_connected/r3/nsh_connected_mobile.png`
  - 四联图: `nsh/migration/screenshots/group_p0_connected/r3/parity_connected_mobile_4panel.png`（`MAE=21.06`, `Match(<=12)=68.3%`；目检确认主要差异来自修复前移动端 `PtiloConnectedPillGroup` 折两行，以及标题 `Connected Button Group · Filled / Outlined` 换行位置微差）

## 5. 状态判定与剩余步骤（严禁标为 VERIFIED）

- **当前判定**: **`PARTIAL` / `In Progress`**（缺少本轮修复 `displayMode="iconOnly"` 后的真实 NSH 桌面 `1920×1209` / 移动 `585×1209` 截图及对应 `r237` 四联图 MAE/Match 实测值）。
- **需在非受限终端 / 正常 Zeron 会话执行的剩余命令**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_connected
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline --headless ConnectedGroup.r237.test.tsx

  cd /Users/glow/Base/Code/Freya/Venire
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_desktop.png \
    nsh/migration/screenshots/group_p0_connected/r237/nsh_connected_desktop.png \
    nsh/migration/screenshots/group_p0_connected/r237/parity_connected_desktop_4panel.png \
    "NSH-33 Connected Group Desktop R237"
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_mobile.png \
    nsh/migration/screenshots/group_p0_connected/r237/nsh_connected_mobile.png \
    nsh/migration/screenshots/group_p0_connected/r237/parity_connected_mobile_4panel.png \
    "NSH-33 Connected Group Mobile R237"
  ```
- **边界声明**: 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未重启应用或修改系统设置，未执行 `git commit`。
