# V29-R137-HEL-NSH70A-VERIFY — NSH-70 / NSH-70A 核销前总控最终确认要点

- **Task ID**: `V29-R137-HEL-NSH70A-VERIFY`
- **Date**: 2026-12-30（本地核对时间 2026-12-29）
- **Mode**: 极简只读核对 + 确认清单输出（未使用 `run_command`）
- **Sources**:
  - `nsh/migration/handoffs/20261230-r125_hel-nsh70a-closeout.md`
  - `nsh/workbench/Nsh70AReaderOriginalContract.test.ts`

---

## 核销前最后需总控确认的 3 条要点

1. **确认 `NSH-70` 承接子卡 AC 编号映射与废止条目边界**：
   `r125` 为极简只读草稿，尚未读取 `NSH-83 / NSH-84 / NSH-85 / NSH-87` 各卡全文。核销落盘前，需总控核对并补齐原 `NSH-70` 保留条目（Description #1 分级高清解码与 `crisp` 锐化边界、Description #3 桌面与 Android 端纹理边缘防串色验证、Description #4 AVIF/JXL 走 `dav1d`+`jxl-rs-mt` 且不移植 `libmpv` 的边界，以及对应 AC #1/#3/#4）在 `NSH-83..87` 中的具体子卡号与 AC 编号，并确认原 Description #2 与 AC #2（多层 `<Image>` 主画面、禁止 `<Canvas>` 承载主图）已随「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」路线正式废止。

2. **确认 `NSH-70A` 4 条契约测试继续保留且与 `nsh-gpu` 视口语义一致**：
   `nsh/workbench/Nsh70AReaderOriginalContract.test.ts` 的 4 条用例均为纯函数/枚举契约测试（依赖 `rossi_pixel_layout` 与 `rossi_reader_contract`）：
   - `originalPoints` 正解码像素按正 pixel ratio 换算为逻辑点（`1200/1→1200`、`2400/2→1200`、`1080/3→360`、`900/1.5→600`、`1/2→0.5`）
   - `originalPoints` 对缺失或非正输入（`undefined`、`0`、负数、`NaN`）返回 `undefined`
   - `ROSSI_ZOOM_DEFAULT === 1.0`（位于 `[ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX]` 之间），且 `clampRossiZoom` 对 `NaN` / `±Infinity` 回退为 `ROSSI_ZOOM_DEFAULT`
   - `RossiReaderFitMode` 包含 `original` 与 `contain`、`fit_width`、`fit_height` 共 4 个模式
   需总控确认这 4 条用例随既有套件保留作为 TSX 侧回归基线（不删除），且其缩放与逻辑点语义与新 `nsh-gpu` 视口契约对齐。

3. **确认 `NSH-70` 任务卡状态回写与宿主机门禁/提交流程**：
   确认无遗漏后，由总控拍板将 `backlog/tasks/nsh-70 - ...md` 状态更新为 `Superseded` / `Done (Merged into NSH-83..87)` 并粘贴 `r125` 第 4 节的核销说明草稿；同时确认 `r125` 引用的宿主机既有基线（`CHECK_RC=0, ok=True, errors=0, warnings=0`、`SiteSwitchCoordinator.test.ts` 7/7、合计 35/35 套件 210/210 PASS）是否直接作为核销依据，还是需宿主机 AGY 补跑测试后再执行提交与队列登记。

---

## 约束核对

- 仅使用 `connect_folders` / `view_file` / `write_to_file`，**未调用 `run_command`**。
- **未修改** `App.tsx`（保持 448 行 <= 600）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`backlog/tasks/`。
- **未写入** `done_queue.jsonl`，**未执行** `git commit` / 测试 / 构建（交由宿主机 AGY 兜底）。
