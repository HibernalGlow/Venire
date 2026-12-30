# V29-R143-HEL-NSH70A-CHECKLIST — `NSH-70A` / `NSH-70` 可直接执行收尾核对表

- **Task ID**: `V29-R143-HEL-NSH70A-CHECKLIST`
- **Date**: 2026-12-30（本地规划时间 2026-12-29）
- **Mode**: 只读规划（仅使用 `connect_folders` / `view_file` / `write_to_file`，严禁 `run_command` / `grep_search`）
- **Sources**:
  - `nsh/migration/handoffs/20261230-r137_hel-nsh70a-verify.md`
  - `nsh/migration/handoffs/20261230-r125_hel-nsh70a-closeout.md`
  - `nsh/workbench/Nsh70AReaderOriginalContract.test.ts`
  - `AGENTS.md`

> 注：本轮未执行任何测试、构建或提交；下表中的宿主机验证命令均供 **宿主机 AGY** 直接复制执行兜底。

---

## 1. 验收条款 × 最小宿主机验证命令 × 缺失证据对照表

| 验收条款 / `r137` 要点 | 处置边界 | 最小宿主机验证命令（AGY 执行） | 当前状态与缺失截图 / 测试证据 |
| --- | --- | --- | --- |
| **`r137` 要点 1 / 原 `NSH-70` Desc #1 & AC #1**（分级高清解码 `full_picture`/`update_detail`/`WHOLE_MAX` 8K/`resize::cut`/`detail_busy`/`detail_again` + `viewer/crisp.rs` 锐化边界） | 并入 `NSH-83..87`（原卡不再单独验收） | `ls backlog/tasks/nsh-8[3457]*.md` 后逐卡核对具体 AC 编号 | **缺具体映射证据**：`r125` 与 `r137` 均未读取 `NSH-83/84/85/87` 全文，待总控补齐子卡号与 AC 编号 |
| **`r137` 要点 1 / 原 `NSH-70` Desc #2 & AC #2**（多层 `<Image>` 主画面、禁止 `<Canvas>` 承载主图） | **已废止 / 被新路线替代**（Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏） | `cat backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`（核对路线决策引用） | **无需截图**：仅需总控确认废止说明无歧义后随核销文本落盘 |
| **`r137` 要点 1 / 原 `NSH-70` Desc #3 & AC #3**（桌面 + Android 纹理图集边缘防串色，`200%–400%` 缩放无卡顿与色边） | 并入 `NSH-83..87` 跟踪 | 在 `NSH-83..87` 对应子卡下执行桌面与 Android `nsh-gpu` 视口截图/实测回归（原 `NSH-70` 不再单验） | **缺真实截图证据**：本仓库当前交接记录中无桌面端与 Android 端 `200%–400%` 缩放边缘防串色实测截图（按 `AGENTS.md` 未过截图前不得标为 `VERIFIED`） |
| **`r137` 要点 1 / 原 `NSH-70` Desc #4**（AVIF/JXL 走 `wulfperl` 的 `dav1d` + `jxl-rs-mt`；不移植 `libmpv`，保持 `Unsupported`） | 并入 `NSH-83..87`（边界约束延续） | 核对 `NSH-83..87` 卡面是否保留「禁引 `libmpv`」边界条款 | **缺子卡条款回执**：待总控核对并入子卡 AC 编号 |
| **`r137` 要点 2 / `NSH-70A` 4 条契约测试**（`originalPoints` 正值换算、非法/非正输入返回 `undefined`、`ROSSI_ZOOM_DEFAULT === 1.0` 及 `clampRossiZoom` 非有限回退、`RossiReaderFitMode` 含 4 模式） | **保留**作为 TSX 侧 Rossi 缩放与适配模式回归基线（不删除） | 在 `nsh/workbench` 目录执行：<br>`nsh test Nsh70AReaderOriginalContract.test.ts` | **待宿主机确认是否重跑**：`r125` 仅引用既有基线（35/35 套件 210/210 PASS），**本轮未实跑**该单测输出日志 |
| **`r137` 要点 3 / 原 `NSH-70` AC #4**（`nsh check --offline` 零报错与配套测试通过） | 以宿主机门禁与新卡测试为准 | 在 `nsh/workbench` 目录执行：<br>`nsh check --offline` | **缺本轮新鲜回执**：`r125` 引用历史 `CHECK_RC=0, ok=True, errors=0, warnings=0`，需总控拍板是否直接沿用或由 AGY 补跑 |
| **`r137` 要点 3 / `NSH-70` 卡状态回写**（置为 `Superseded` / `Done (Merged into NSH-83..87)`） | 由总控拍板后手工回写 `backlog/tasks/` | 回写前先确认 `git status --short` 仅含预期变更（不碰热点文件） | **待总控拍板**：`r125` 第 4 节核销说明草稿尚未落盘 |

---

## 2. 宿主机 AGY 可直接执行收尾清单

### A. 映射补齐（总控必做）
- [ ] 读取 `backlog/tasks/nsh-83*.md`、`nsh-84*.md`、`nsh-85*.md`、`nsh-87*.md`，补齐原 `NSH-70` 保留条目（Desc #1/#3/#4、AC #1/#3/#4）对应的**确切子卡号与 AC 编号**。
- [ ] 书面确认原 `NSH-70` Desc #2 与 AC #2（多层 `<Image>` 主画面、零 `<Canvas>` 主图路径）已随 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 正式废止。
- [ ] 确认 `NSH-70A` 的 4 条纯契约测试语义（逻辑点换算、非法输入回退、`ROSSI_ZOOM_DEFAULT === 1.0`、4 个 `RossiReaderFitMode`）与新 `nsh-gpu` 视口契约一致，且随套件长期保留不删除。

### B. 最小宿主机门禁验证（AGY 执行）
- [ ] 静态检查（若总控要求刷新 `r125` 基线）：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline
  ```
  验收标准：`CHECK_RC=0`，`errors=0`，`warnings=0`。
- [ ] `NSH-70A` 契约测试（最小单测范围）：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test Nsh70AReaderOriginalContract.test.ts
  ```
  验收标准：4/4 用例 PASS（`originalPoints` 正值与非法输入、`ROSSI_ZOOM_DEFAULT`、`RossiReaderFitMode`）。
- [ ] 若本轮需要全量回归而非沿用 `r125` 基线，再按总控指令补跑既有 `SiteSwitchCoordinator.test.ts` 与全套测试（对照历史基线 35/35 套件 210/210 PASS）。

### C. 缺失截图与真机证据（归口 `NSH-83..87`）
- [ ] 在 `NSH-83..87` 对应子卡验收前补齐 **桌面端** `nsh-gpu` 视口 `200%–400%` 缩放边缘防串色实测截图。
- [ ] 在 `NSH-83..87` 对应子卡验收前补齐 **Android 端** `nsh-gpu` 视口 `200%–400%` 缩放边缘防串色实测截图。
- [ ] 确认 `dav1d` + `jxl-rs-mt` 解码路径验证记录齐备，且无引入 `libmpv`。

### D. 核销落盘与队列收口（总控拍板后执行）
- [ ] 将 `r125` 第 4 节核销说明草稿（并补入 A 节确认的 `NSH-83..87` 具体 AC 编号）粘贴至 `backlog/tasks/nsh-70 - ...md`。
- [ ] 将 `NSH-70` 状态更新为 `Superseded` / `Done (Merged into NSH-83..87)`。
- [ ] 提交前执行最小范围核对：`git status --short`，确认未误改 `nsh/workbench/App.tsx`（保持 448 行 <= 600）、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- [ ] 由宿主机 AGY 按仓库规范执行提交与 `done_queue.jsonl` 登记。

---

## 3. 约束核对（`AGENTS.md`）

| 约束项 | 本轮状态 |
| --- | --- |
| `run_command` / `grep_search` | **未使用**（仅 `connect_folders` / `view_file` / `write_to_file`） |
| `nsh/workbench/App.tsx`（448 行 <= 600） | **未修改** |
| `vendor/` 子模块 | **未修改** |
| 共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`） | **未修改** |
| `backlog/tasks/` | **未修改**（仅产出可执行核对表） |
| `done_queue.jsonl` / `git commit` / 测试构建 | **未写入 / 未执行**（交由宿主机 AGY 兜底） |
