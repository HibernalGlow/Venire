---
id: 20261231-r238i_hel-nsh73-ugoira-ai-compare
from: hel
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-31 10:12
---

# V29-R238I-HEL-NSH-73：NSH-73 Ptilo 专属媒体组件验证与独立截图 Harness 落地

- **任务唯一标记**：`V29-R238I-HEL-NSH-73`
- **任务卡**：`backlog/tasks/nsh-73 - Ptilo-专属媒体组件迁移-Ugoira-Player-帧播放器与-AI-Compare-Viewer-双图对比器.md`（status: `To Do`，dependencies: `NSH-4`, `NSH-60`, `NSH-67`）
- **承接上游**：`20261231-r223_hel-nsh73-ugoira-ai-compare.md`
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **验证状态**：**零依赖单测与契约测试通过；未标为 `VERIFIED`（缺真实双端截图与 `compare_parity.py` 四联图）**

---

## 摘要

完成 NSH-73（`Ugoira Player` 与 `AI Compare Viewer`）源码静态合规核查、新建按任务与轮次隔离的零依赖截图 Harness（`nsh/migration/screenshots/group_nsh73_r238i/`），并实测通过 3 组零依赖组件与契约测试。因当前会话中 `zeron tool call run_command` 未处于 Zeron agent session 且沙盒 `client:run_command` 无法连接 macOS WindowServer XPC，GUI 截图与四联图对比暂无法在本会话内产出，已明确记录阻塞与待复跑命令，**未宣称 `VERIFIED`**。

---

## 实测与验收证据

### 1. 环境与工具核查

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`, `Mode: synced` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |

### 2. 源码合规与行数核查

| 文件 | 行数 | 检查结果 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | `555` | `<= 600` 合规 |
| `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` | `365` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player_parts.tsx` | `343` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira.tsx` | `290` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_ugoira_settings.tsx` | `114` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx` | `294` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_parts.tsx` | `273` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_extra.tsx` | `332` | `CLEAN_ZERO_SHOW_ZERO_HEX` |

均复用 `nsh-m3`（`Card` / `Button`）与 `useVenireExpressiveTheme()`，未向 `App.tsx` 堆叠。

### 3. 测试命令与退出码

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73UnitVerify.test.tsx`（在 `nsh/migration/screenshots/group_nsh73_r238i/`） | `0` | `3 tests: 3 passed, 0 failed (317ms)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73ComponentsR223.test.tsx`（在 `nsh/workbench/`） | `1` | 沙盒未授权访问 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3`（`Operation not permitted` / `os error 17`） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73UgoiraAndCompareParity.test.tsx`（在 `nsh/migration/screenshots/group_nsh73_r238i/`） | 超时/终止 (`9`) | 编译通过，但 `open()` 在沙盒进程内无法连接 macOS WindowServer（`com.apple.hiservices-xpcservice: Connection invalid`），60s 超时后已终止 |

### 4. Flutter 基线图与四联图状态

- 现有 Flutter 实机基线（`sips` 实测）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-ugoira.png`（`1920x1209`, `4.4M`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-ugoira.png`（`585x1209`, `1.4M`）
- `AI Compare Viewer` 独立 Flutter 基线图：当前仓内暂无。
- 4-Panel Parity（`MAE` / `Match(<=12)`）：**暂未产出（受限于沙盒无 WindowServer GUI 连接）**。
- Motion Keyframe Filmstrip：`N/A`。

---

## 新增文件（均在独立目录，未改共享热点文件）

- `nsh/migration/screenshots/group_nsh73_r238i/nsh.json`
- `nsh/migration/screenshots/group_nsh73_r238i/App.tsx`
- `nsh/migration/screenshots/group_nsh73_r238i/nsh-m3.shim.tsx`
- `nsh/migration/screenshots/group_nsh73_r238i/nsh-m3-icons.shim.ts`
- `nsh/migration/screenshots/group_nsh73_r238i/venire-ptilo-native.mock.ts`
- `nsh/migration/screenshots/group_nsh73_r238i/Nsh73UgoiraAndCompareParity.tsx`
- `nsh/migration/screenshots/group_nsh73_r238i/Nsh73MobileParity.tsx`
- `nsh/migration/screenshots/group_nsh73_r238i/Nsh73UgoiraAndCompareParity.test.tsx`
- `nsh/migration/screenshots/group_nsh73_r238i/Nsh73UnitVerify.test.tsx`
- `nsh/migration/handoffs/20261231-r238i_hel-nsh73-ugoira-ai-compare.md`

---

## 剩余待办（待 `coordinator` / 非沙盒 Zeron 会话接力）

- [ ] 在非沙盒 Zeron 会话执行截图采集：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_nsh73_r238i
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test \
    --target macos --offline Nsh73UgoiraAndCompareParity.test.tsx
  ```
- [ ] 使用 `compare_parity.py` 生成四联图并记录 `MAE` / `Match(<=12)`：
  ```bash
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-ugoira.png \
    nsh/migration/screenshots/group_nsh73_r238i/nsh/nsh73_desktop_sage_dark.png \
    nsh/migration/screenshots/group_nsh73_r238i/compare/nsh73_desktop_sage_dark_4panel.png \
    "NSH-73 Ugoira & AI Compare Desktop (ptiloSage Dark)"
  uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-ugoira.png \
    nsh/migration/screenshots/group_nsh73_r238i/nsh/nsh73_mobile_sage_dark.png \
    nsh/migration/screenshots/group_nsh73_r238i/compare/nsh73_mobile_sage_dark_4panel.png \
    "NSH-73 Ugoira & AI Compare Mobile (ptiloSage Dark)"
  ```
- [ ] 补齐 `AI Compare Viewer` 独立 Flutter 基线图后，再评估是否标为 `VERIFIED` 并由 `coordinator` 统一合入共享导出索引。
