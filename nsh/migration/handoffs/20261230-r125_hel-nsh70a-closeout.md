# V29-R125-HEL-NSH70A-CLOSEOUT — NSH-70 / NSH-70A 并入 NSH-83..87 核销说明草稿

- **Task ID**: `V29-R125-HEL-NSH70A-CLOSEOUT`
- **Date**: 2026-12-30（本地起草时间 2026-12-29）
- **Mode**: 极简只读 + 核销草稿输出（Helium / `--neon-limited`）
- **Scope**: 仅读取 `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md` 与 `nsh/workbench/Nsh70AReaderOriginalContract.test.ts` 的测试名列表；**未修改 `backlog/tasks/`**，**未写入 `done_queue.jsonl`**，**未执行 `git commit`**。

---

## 1. 背景与路线切换依据

根据 `NSH-70` 任务卡末尾的 **2026-12-29 路线更新** 记录：

- Reader 路线已调整为 **「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」**，以 Rosier 性能为硬门槛。
- 决策文档：`backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`
- 承接任务群：`NSH-81`（总控）… `NSH-87`
- `NSH-70` 原卡状态为 `To Do`（`priority: high`，`dependencies: [NSH-61, NSH-69]`，labels：`nsh, rossi, rosier, reader, performance, p0`）。
- 原卡中与新路线冲突的条目（**纯 TSX 实现 / 多层 `<Image>` 主画面**）以新卡为准，其余内容已在路线更新说明中声明并入 `NSH-83 / NSH-84 / NSH-85 / NSH-87`。

---

## 2. `NSH-70A` 既有契约测试盘点（只读提取）

来源：`nsh/workbench/Nsh70AReaderOriginalContract.test.ts`（共 4 条 `test(...)` 用例）

| 行号 | 测试名称 | 覆盖契约 | 核销去向建议 |
| ---: | --- | --- | --- |
| 11 | `NSH-70A originalPoints converts positive decoded pixels by positive pixel ratio` | `originalPoints` 将正解码像素按正 pixel ratio 换算为逻辑点尺寸 | 保留作为 Reader `original` 模式纯函数契约回归（与 Rust `nsh-gpu` 视口坐标语义对齐时核对） |
| 19 | `NSH-70A originalPoints returns undefined for missing or non-positive inputs` | 缺失或非正输入时 `originalPoints` 返回 `undefined` | 保留作为边界输入契约回归 |
| 29 | `NSH-70A ROSSI_ZOOM_DEFAULT is 1.0 and bounds non-finite fallback` | `ROSSI_ZOOM_DEFAULT === 1.0` 且非有限值回退受控 | 保留作为 Rossi 缩放默认值契约回归 |
| 39 | `NSH-70A RossiReaderFitMode includes original alongside contain/fit_width/fit_height` | `RossiReaderFitMode` 包含 `original`、`contain`、`fit_width`、`fit_height` | 保留作为 FitMode 枚举契约回归 |

> 注：上述 4 条均为纯契约测试，在路线切换至「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」后仍可作为 TSX 侧 Rossi 顶栏/底栏状态与缩放/适配模式语义基线继续保留，无需在本次核销中删除。

---

## 3. `NSH-70` 原条目与 AC 核销对照草稿

由于本任务为极简只读范围，未读取 `NSH-83..87` 各卡全文；以下归属基于 `NSH-70` 卡内已声明的「已并入 NSH-83 / NSH-84 / NSH-85 / NSH-87」与「冲突条目以新卡为准」，**回写 `backlog/tasks/` 前需人工核对各新卡具体 AC 编号**：

| 原条目 / AC | 内容摘要 | 处置结论（草稿） | 备注 |
| --- | --- | --- | --- |
| Description #1 | 分级高清解码（`full_picture` + `update_detail` + `WHOLE_MAX` 8K + `resize::cut` + `detail_busy`/`detail_again`）与小图锐化放大（`viewer/crisp.rs`、`MOST = 64_000_000`、`stop` 取消标志）职责区分 | **并入 `NSH-83..87`**（具体子卡号待对照 `NSH-83/84/85/87` AC 确认） | 核心算法与并发合并策略延续 |
| Description #2 | `<View>` + 多层 `<Image>` 叠层主画面、禁止 `<Canvas>` 承载主图像 | **冲突废止 / 已被新路线替代** | 主画面改为 Rust `nsh-gpu` 视口；`<Canvas>` 仅保留辅助 HUD/直方图/标注定位 |
| Description #3 | GPUI Backend 纹理图集边缘防串色验证（`pad = ceil(shown / (2 * (n - 1))).max(1)` 或 2 px overscan + `overflow: hidden`） | **并入 `NSH-83..87`**（具体子卡号待确认） | 视口改为 `nsh-gpu` 后仍需在桌面与 Android 端验证边缘无色边 |
| Description #4 | AVIF/JXL 继续走 `wulfperl` 的 `dav1d` + `jxl-rs-mt`；视频不移植 `libmpv`，保持 `Unsupported` 由宿主播放器处理 | **并入 `NSH-83..87`**（边界约束延续） | 严守不引入 `libmpv` 的范围边界 |
| AC #1 | `rosier_backend`/`wulfperl` + `nshm` 分级高清解码接口与 `detail_busy`/`detail_again` 合并取消 | **转移至 `NSH-83..87` 跟踪** | 原卡不再单独验收 |
| AC #2 | 多层 `<Image>` 主画面、零 `<Canvas>` 主图路径 | **废止（由 Rust `nsh-gpu` 视口路线替代）** | — |
| AC #3 | 桌面 + Android 纹理边缘防串色实测，200%–400% 缩放无卡顿与边缘色边 | **转移至 `NSH-83..87` 跟踪** | — |
| AC #4 | `nsh check --offline` 零报错与配套 Rust/TSX 测试通过 | **以宿主机门禁与新卡测试为准** | 见下节实测记录 |
| `NSH-70A` 4 条契约测试 | `originalPoints` / `ROSSI_ZOOM_DEFAULT` / `RossiReaderFitMode` | **随既有套件保留（并入 `NSH-83..87` 回归基线）** | 4/4 用例名已如上列出 |

---

## 4. 建议直接粘贴到 `NSH-70` 任务卡的核销说明（未落盘）

> 以下文本仅供人工确认后手动更新 `backlog/tasks/nsh-70 - ...md` 使用；本任务**未改动 `backlog/tasks/`**：

```markdown
> **2026-12-30 核销说明（草稿）**：本卡已按 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 完成路线收口，不再按原「纯 TSX / 多层 `<Image>` 主画面」方案单独推进。
> - **废止/替代条目**：原 Description #2 与 AC #2（多层 `<Image>` 主画面）被「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」路线替代。
> - **并入承接条目**：原分级高清解码与 `crisp` 锐化边界、纹理防串色验证、AVIF/JXL/视频边界及对应 AC #1/#3/#4 并入 `NSH-83 / NSH-84 / NSH-85 / NSH-87`（总控 `NSH-81`）。
> - **保留契约**：`nsh/workbench/Nsh70AReaderOriginalContract.test.ts` 的 4 条 `NSH-70A` 契约测试（`originalPoints` 正值换算与非法输入回退、`ROSSI_ZOOM_DEFAULT = 1.0`、`RossiReaderFitMode` 含 `original`）保留为 TSX 侧 Rossi 缩放与适配模式回归基线。
> - **建议状态变更**：经人工核对 `NSH-83/84/85/87` 对应 AC 齐全后，将 `NSH-70` 置为 `Superseded` / `Done (Merged into NSH-83..87)`。
```

---

## 5. 验证与约束核对

- **宿主机既有实测基线（直接引用，本轮未重跑）**：
  - `CHECK_RC=0, ok=True, errors=0, warnings=0`
  - `SiteSwitchCoordinator.test.ts` 7/7 全绿（合计 **35/35 套件 210/210 PASS**）
- **本轮执行情况**：
  - 未运行 `nsh test` / `cargo build`
  - 未修改 `backlog/tasks/`
  - 未修改 `App.tsx`（保持 448 行 <= 600）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`
  - 未写入 `done_queue.jsonl`，未执行 `git commit`
- **待人工确认项**：
  1. 对照 `NSH-83` / `NSH-84` / `NSH-85` / `NSH-87` 各卡全文，补齐上表第 3 节的具体子卡编号映射。
  2. 确认无遗漏后，决定是否将 `NSH-70` 状态更新为已并入/关闭，并粘贴第 4 节核销说明。
