# V29-R145-HEL-NSH70A-EVIDENCE — 桌面/移动采图规格与 `compare_parity.py` 执行命令表

- **Task ID**: `V29-R145-HEL-NSH70A-EVIDENCE`
- **Date**: 2026-12-30（本地规划时间 2026-12-29）
- **Mode**: 只读规划（仅使用 `connect_folders` / `view_file` / `write_to_file`，严禁 `run_command` / `grep_search` / `list_dir`）
- **Source**: `nsh/migration/handoffs/20261230-r143_hel-nsh70a-checklist.md`

> 注：本轮未执行任何测试、构建、采图或提交；以下规格与命令表均供 **宿主机 AGY** 兜底执行。由于本轮禁用 `run_command` / `list_dir`，且 `nsh/migration/scripts/compare_parity.py` 与 `nsh/migration/compare_parity.py` 均未命中，**实际脚本路径与 CLI 参数以宿主机 `find` / `--help` 实测为准**。

---

## 1. 桌面 `1920x1209` / 移动 `585x1209` 采图规格表

依据 `r143` 检查清单，`NSH-70` 原主画面多层 `<Image>` 路径（Desc #2 / AC #2）已随 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 废止，无需采图；**纹理图集边缘防串色与 `200%–400%` 缩放证据（Desc #3 / AC #3）归口 `NSH-83..87` 子卡验收**，以下为对应双端采图规格：

| 端别 | 视口尺寸（px） | 缩放采样档位 | 核心检查点（源自 `r143`） | 建议文件命名 |
| --- | --- | --- | --- | --- |
| **桌面端** | `1920x1209` | `100%`（基线） / `200%` / `400%` | Rust `nsh-gpu` 视口 + TSX Rossi 顶栏/底栏；纹理图集边缘无串色/色边、高倍率无卡顿、`dav1d` / `jxl-rs-mt` 解码正常（无 `libmpv`） | `nsh70a_desktop_1920x1209_{baseline,nsh}_{100,200,400}.png` |
| **移动端** | `585x1209` | `100%`（基线） / `200%` / `400%` | Android `nsh-gpu` 视口 + 顶栏/底栏安全区；纹理图集边缘无串色/色边、`200%–400%` 缩放无掉帧/撕裂、4 种 `RossiReaderFitMode` 可见状态一致 | `nsh70a_mobile_585x1209_{baseline,nsh}_{100,200,400}.png` |

**采图边界备注**：
- 未取得真实桌面与 Android `200%–400%` 缩放截图前，按 `AGENTS.md` 规定对应条目不得标为 `VERIFIED`。
- `NSH-70A` 纯契约测试（`originalPoints` 正值与非法输入、`ROSSI_ZOOM_DEFAULT === 1.0`、`clampRossiZoom` 非有限回退、4 个 `RossiReaderFitMode`）为 TSX 回归基线，无需额外截图。

---

## 2. `compare_parity.py` 执行命令表（宿主机 AGY 兜底）

| 步骤 | 目的 | 宿主机执行命令模板 | 验收标准 / 备注 |
| --- | --- | --- | --- |
| **1. 定位脚本与参数** | 确认仓库内 `compare_parity.py` 真实路径与参数名 | `cd /Users/glow/Base/Code/Freya/Venire && SCRIPT=$(find . -maxdepth 5 -name compare_parity.py | head -n 1) && echo "$SCRIPT" && python3 "$SCRIPT" --help` | 输出真实路径与 CLI 参数；避免盲填未核实 flag |
| **2. 桌面 `1920x1209` 对比** | 对比桌面基线图与当前 `nsh-gpu` 视口图（以 `200%` / `400%` 为主） | `python3 "$SCRIPT" <desktop_baseline_1920x1209.png> <desktop_nsh_1920x1209.png> <out_desktop_4panel.png>` *(按第 1 步 `--help` 补齐真实参数名)* | 生成 4-panel 像素对比图；确认边缘无串色且无异常差异块 |
| **3. 移动 `585x1209` 对比** | 对比移动基线图与当前 Android 实测图（以 `200%` / `400%` 为主） | `python3 "$SCRIPT" <mobile_baseline_585x1209.png> <mobile_nsh_585x1209.png> <out_mobile_4panel.png>` *(按第 1 步 `--help` 补齐真实参数名)* | 生成 4-panel 像素对比图；确认安全区与图集边缘无串色 |
| **4. 静态门禁刷新** | 沿用 `r143` 核对项刷新 `nsh check` | `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline` | `CHECK_RC=0`，`errors=0`，`warnings=0` |
| **5. `NSH-70A` 契约单测** | 最小范围复跑 4 条纯契约测试 | `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test Nsh70AReaderOriginalContract.test.ts` | 4/4 用例 PASS（语义与 `nsh-gpu` 契约一致） |
| **6. 提交前范围核对** | 确认未误碰禁止修改文件 | `cd /Users/glow/Base/Code/Freya/Venire && git status --short` | 仅含预期交接/证据变更，不触及热点文件与 `vendor/` |

---

## 3. 约束核对（`AGENTS.md`）

| 约束项 | 本轮状态 |
| --- | --- |
| 工具白名单（禁 `run_command` / `grep_search` / `list_dir`） | **已遵守**（仅用 `connect_folders` / `view_file` / `write_to_file`） |
| `nsh/workbench/App.tsx`（448 行 <= 600） | **未修改** |
| `vendor/` 子模块 | **未修改** |
| 共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`） | **未修改** |
| `done_queue.jsonl` / `backlog/tasks/` / `git commit` | **未写入 / 未修改 / 未执行**（交由宿主机 AGY 兜底） |
