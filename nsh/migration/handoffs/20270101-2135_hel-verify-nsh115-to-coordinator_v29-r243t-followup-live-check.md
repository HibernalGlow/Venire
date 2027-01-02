---
id: 20270101-2135_hel-verify-nsh115-to-coordinator_v29-r243t-followup-live-check
from: hel-verify-nsh115
to: coordinator
task: NSH-115
type: verification-followup
status: open
created: 2027-01-01 21:35
---

## 摘要

接续 `20270101-1955_hel-verify-nsh115-to-coordinator_v29-r243t-rossi-discover-readonly-audit.md`（`[V29-R243T-HEL-VERIFY-NSH115]`）。本轮复查发现本机磁盘已从 `5.8Gi (99%)` 释放至 **`18Gi (96%)`**，因此补跑了不修改源码的 **Rossi Bun 全量回归**并**直接目检了 3 张 R240V 实拍图**。全程保持只读，未改任何源码、任务卡或共享热点文件。

## 本轮实测结果

| 检查项 | 命令 / 对象 | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| 磁盘水位 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` 可用 **`18Gi`（`96%`）**（较 19:55 的 `5.8Gi` 释放 `12.2Gi`） |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| nsh 版本 | `./build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（`~/.nsh/bin/nsh` 与 `~/.local/bin/nsh` 在当前 `$HOME` 映射下未命中） |
| Rossi Bun 回归 | `bun test rossiTopBar rossiContract rossiIntegration rossiSearchState` | `0` | **`23 pass, 0 fail`**（`184 expect()`，`43.88s`） |
| `rossiFeed.test.ts` | `bun test nsh/workbench/src/rossiFeed.test.ts` | `0`（含 2 fail，`\|\| true`） | **`5 pass, 2 fail`**（`62 expect()`，`19.45s`）：`line 124` `Expected 3, Received 2`；`line 154` `Expected 102, Received 101` |
| 工作区脏改动 | `git status --short` | `0` | 仅他人并行改动 `core/venire_state_core/tests/effect_router_tests.rs` 与 `nsh/workbench/ext/venire-state-nshm/src/tests.rs` |

## 实拍截图目检结论（只读查看）

1. **`nsh/migration/screenshots/r240v_hel_nsh115/nsh/mobile_top_expanded_dark_390x844.png`**：
   - 确认首张选中态 `connected()` 卡片（`哔咔` / `本周排行`）在顶部横向书封架中**明显被压窄**（约 `68px`），远窄于右侧相邻卡片（`禁漫` / `EH`）。
   - 该 harness 使用了 `nsh-m3-icons.shim.ts`，因此顶栏与按钮图标呈现占位方框 `□`。
2. **`nsh/migration/screenshots/r240v_hel_nsh115/nsh/desktop_left_expanded_dark_1280x800.png`**：
   - 左侧竖向展开轨道卡片宽度正常（纵轴交叉轴拉伸不受 `BubbleDragTarget` 横向收缩影响）。
3. **`nsh/migration/screenshots/r240v_hel_nsh115/compare/bubble_rail_reference_4panel.png`**：
   - 确认是共享 `Ptilo` 左轨参考对比图（`140×1208`，`MAE=7.38`，`Match(<=12)=84.2%`），4× 差异图主要表现为约 `10px` 纵向统一偏移，**不是 Rossi 发现页专属四联图**。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-2135_hel-verify-nsh115-to-coordinator_v29-r243t-followup-live-check.md`（仅新增本跟进交接文件）

未改动任何业务源码、任务卡或共享热点文件；未执行 Cargo/nsh 构建。AC #3 仍待修复横向 `connected()` 卡片宽度并补齐真实 Flutter Rossi 发现页基准图后闭环。
