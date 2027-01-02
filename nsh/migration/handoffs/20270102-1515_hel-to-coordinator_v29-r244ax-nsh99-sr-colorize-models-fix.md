---
id: 20270102-1515_hel-to-coordinator_v29-r244ax-nsh99-sr-colorize-models-fix
from: hel
to: coordinator
task: NSH-99
type: handoff
status: open
created: 2027-01-02 15:15
---

## 摘要

延续 `R244N`（`20270102-1456_hel-to-coordinator_v29-r244n-nsh99-sr-colorize-impl.md`），基于目视核验 `nsh99_desktop_dark_1920x1209.png` 实测发现的 **Core ML 模型行裁切缺陷**（`Real-ESRGAN 4×` 被截断在 `328px` 弹层右侧边缘），完成两文件布局修复并补写本轮独立交接。因 `/System/Volumes/Data` 仅剩 **`4.0Gi`（`100%`）** 且沙箱拦截 `/Users/glow/.local/bin/nsh` 与 `paseo` CLI，本轮未强跑重型 Cargo 编译，亦未重采新截图；保持 `PARTIAL` / 未标 `VERIFIED`。

## 本轮实际改动文件

- `nsh/packages/reader-kit/src/rossi/RossiUpscaleModels.tsx`：
  - 将 `Core ML` 与 `ONNX` 由平铺兄弟节点改为纵向分组（`flex-col gap-[6px]`），两组标题独立成行，且各组 `ButtonGroup` 分别包裹在独立的 `<Scroll horizontal>` 内，修复 `Core ML` 第三项 `Real-ESRGAN 4×` 被裁切在 `ONNX` 前或弹层右侧边缘的问题。
- `nsh/packages/reader-kit/src/rossi/RossiUpscalePopover.tsx`：
  - 移除第 510 行外层包裹 `<RossiUpscaleModels />` 的单层横向 `<Scroll horizontal><View class="flex-row ...">`，交由 `RossiUpscaleModels` 内部管理纵向分组与各自的横向滚动。

## 实测环境、命令与阻塞证据

| 检查项 | 命令 / 结果 | 退出码 / 状态 |
|---|---|---|
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`, `IPC: listening on 127.0.0.1:27654` | `0` |
| **磁盘空间告警** | `df -h /Users/glow` → `/dev/disk3s5` `460Gi` 总量 / `423Gi` 已用 / **`4.0Gi` 可用（`100%`）** | `0` |
| Paseo CLI | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` → `Operation not permitted` | `0`（stderr 拒绝） |
| `nsh 0.12.0` | `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`（沙箱内不可执行） | `0`（stderr 拒绝） |
| `nsh 0.11.1` 回退测试 | `build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh99UpscaleColorizeParity.test.tsx` → 沙箱内持续挂起（无 WindowServer），已终止 | `9`（terminated） |

## 基线与既有证据（未伪造本轮新数值）

- 目视核验的既有截图：`nsh/migration/screenshots/r244n_nsh99_sr_colorize/nsh/nsh99_desktop_dark_1920x1209.png`（`1920×1209`，`R244N` 产出，正是据此发现并修复 `Core ML` 行裁切问题）。
- 既有跨状态四联图：`nsh/migration/screenshots/r244n_nsh99_sr_colorize/compare/nsh99_dark_vs_light_compare_4panel.png`（`R244N` 实测 `MAE=13.38, Match(<=12)=90.2%`，属深色激活态 vs 浅色原图对比态；尚无同尺寸同状态的 Flutter 原版 `ReaderUpscaleDetailPopover` 基线 PNG）。

## 未验证项与后续步骤

1. **先释放磁盘空间**（当前 `/System/Volumes/Data` 仅余 `4.0Gi` / `100%`），避免 Cargo 构建触发 `no space left on device`。
2. 在具备 WindowServer 与 `nsh 0.12.0` 的非沙盒终端（如 Paseo）重跑 `nsh/migration/screenshots/r244n_nsh99_sr_colorize/Nsh99UpscaleColorizeParity.test.tsx`，核验修复后 `Core ML` 三个按钮（`waifu2x 2×`、`Real-CUGAN 2×`、`Real-ESRGAN 4×`）清晰无裁切。
3. 修复既有无关编译错误后补跑完整回归：`core/venire_state_core/src/domain/bubbles/tests.rs:436`（E0515）与 `nsh/workbench/ext/venire-state-nshm/src/mobile_adapt.rs:80,90,96`（E0308）。
4. 补接 `venire-reader` 与 `core/venire_model_runtime::colorization` 实模推理、`mlc.*` 持久化键及 `EnhancementQueueState` 桥接，并采集同尺寸同状态 Flutter 原版 `ReaderUpscaleDetailPopover` 基线 PNG 产出 1:1 四联图（`Match(<=12) >= 95%`）后再标 `VERIFIED`。

唯一标记：`V29-R244AX-HEL-IMP-NSH99`
