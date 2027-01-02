---
id: 20270102-1525_hel-to-coordinator_v29-r244ba-nsh74-disk-blocked
from: hel
to: coordinator
task: NSH-74
type: handoff
status: open
created: 2027-01-02 15:25
---

## 摘要

本轮（`[V29-R244BA-HEL-IMP-NSH74]`）启动核查时实测 `/System/Volumes/Data` **仅余 `116Mi` 可用空间（`100%` 占用）**，远低于安全构建阈值（任务提示时为 `~1.5Gi`，且严禁删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 等大目录）。按磁盘告警要求停止执行新的 Cargo 编译、`venire-media-nshm` 原生构建及截图采样，未删除任何大目录、未修改代码、未伪造截图/MAE 或 `VERIFIED`。

## 实测环境与磁盘告警

| 检查项 | 命令与实测结果 | 退出码 |
|---|---|---|
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`，`IPC: listening on 127.0.0.1:27654` | `0` |
| **磁盘空间（严重告警）** | `df -h /Users/glow` → `/dev/disk3s5   460Gi   427Gi   116Mi   100%    7.4M  1.2M   86%   /System/Volumes/Data` | `0` |

## 盘点确认（`R244K` 既有成果在盘）

- `backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`：`status: To Do`，已含双栈定稿（`core/venire_media_core` + `gpui-mpv` Surface + Nexus MIT/LGPL Shader 预设）与 AC#0–#4（AC#0 `[x]`，AC#1–#4 `[ ]`）。
- `core/venire_media_core/src/`：已包含 `shaders.rs`（7498 B，10 档 MIT/LGPL 预设、排除 GPLv3 `FSRCNNX`、`for_battery_or_mobile()`、`validate_shader_paths()` 与 2 条单测）、`contracts.rs`、`mpv_commands.rs`、`mpv_ffi.rs`、`engine.rs`、`lib.rs`、`probe.rs`、`software.rs`。
- `nsh/packages/venire-ui/src/components/media/`：共 22 个 TS/TSX 文件（含 `media_player_mpv_ops.ts`、`media_player_mpv_transport_parity.ts`、`media_player_controls_contract.ts` 等）。
- 最近交接：`nsh/migration/handoffs/20270101-2240_hel-to-coordinator_v29-r244k-nsh74-core-shaders-headers.md`（记录 `core/venire_media_core` 单测 `9 passed; 0 failed`，退出码 `0`）。

## 未验证项与恢复后步骤

1. **先由用户/协调者释放 `/System/Volumes/Data` 磁盘空间**（当前仅 `116Mi` 可用；未触碰 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`）。
2. 在释放空间后的非沙盒终端（如 Paseo）补跑 `nsh/workbench/ext/venire-reader` 的 `playback::tests` 回归。
3. 新建 `nsh/workbench/ext/venire-media-nshm/` 接入 `gpui-mpv`（桌面 GPUI/Native `CAOpenGLLayer` + 透明层 + `.occlude()`）并预留移动端 `ANativeWindow` / `CAEAGLLayer` 接缝；由 `coordinator` 注册共享热点文件。
4. 补齐桌面/移动端真实 Flutter `VideoControlOverlay` 基线截图，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并验证 `Match(<=12) >= 95%` 后再标 `VERIFIED`。

唯一标记：`V29-R244BA-HEL-IMP-NSH74`
