# 20261230-r145_hel-nsh42-android-spec — Android `Freya` 数据目录 `FD-1/2/3` 最小单测契约

## 1. 范围与约束

- 任务：`[V29-R145-HEL-NSH42-ANDROID-SPEC]`（只读规划）
- 依据：
  - `nsh/migration/handoffs/20261230-r140_hel-nsh42-gaps.md`
  - `nsh/migration/handoffs/20261230-r136_hel-nsh42-audit.md`（第 66–160 行，实际文件共 65 行，已完整读取核对）
- 约束确认：
  - 仅使用 `view_file` / `write_to_file`；未调用 `run_command`、`grep_search`、`list_dir`。
  - 未修改 `App.tsx`（保持 448 行 `<= 600`）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
  - 测试编写、`nsh test` / `nsh check` / `cargo test` 与提交由宿主机 AGY 兜底执行。

## 2. 审计基线与缺口定位

- `r136` 已确认 `appMobileShell.test.ts`（5 用例）与 `Nsh42MobileParity.test.ts`（8 用例）覆盖了 Safe Area 清洗、IME 显隐、Dock 默认隐藏 `wulfperl` 与 5 槽位上限、以及 Predictive Back 5/8 级链与 `250ms` 防抖，但**均未覆盖 Android `Freya` 数据目录解析契约**。
- `r136` 第 3 节另列出 7 项待补真机运行时核验项（竖屏手势条、三键导航栏、横屏刘海/挖孔、IME 弹出/收起、默认 4 Tab 栏、系统 Predictive Back 手势逐层退出、沉浸态/无 inset 对比），与本契约的纯单测范围正交。
- 按 `r140` 第 2.3 节定义，将 Android `Freya` 数据目录最小单测收敛为 `FD-1`、`FD-2`、`FD-3` 三条契约。

## 3. `FD-1/2/3` 最小单测契约

| 编号 | 契约名称 | 夹具 / 输入场景 | 核心断言 | 失败判定 |
| --- | --- | --- | --- | --- |
| `FD-1` | Android 私有目录解析契约 | 注入 Android 平台上下文及合法应用私有数据根（如 `/data/user/0/<pkg>/files`） | 1. 解析结果落在应用私有数据根下的 `Freya` 子路径（`<appFilesDir>/Freya`）；<br>2. 不误指向桌面端 `~/.freya` 或文件系统根路径 `/Freya`；<br>3. 连续多次调用返回幂等、规范化路径 | 路径指向 `~/.freya`、`/Freya`、非 `Freya` 子目录，或重复调用结果不一致 |
| `FD-2` | 异常/缺失路径输入兜底 | 底层目录分别注入：`""`（空字符串）、`undefined`、尾斜杠（如 `/data/user/0/<pkg>/files/`）、含多余分隔符（如 `/data/user/0/<pkg>//files///`） | 1. 合法含尾斜杠/重复斜杠输入规范化为单一 `/` 分隔且无多余尾斜杠；<br>2. `""` / `undefined` 安全回退或明确拒绝，**绝不**拼出 `undefined/Freya`、`//Freya` 或双斜杠 `//` 路径 | 出现字面量 `undefined`、重复分隔符 `//`、或隐式落到无效相对/根路径 |
| `FD-3` | 目录创建/写入失败可观测契约 | 模拟目标 `Freya` 目录不可写、只读或无权限（`EACCES` / `EROFS` / 注入失败桩） | 1. 函数显式返回错误结果（`Result::Err` / rejected / throw）而非静默吞错；<br>2. 错误信息可识别失败原因/目标操作；<br>3. 失败后不污染或覆盖已有有效目录配置状态 | 静默返回成功/空值、吞掉异常，或失败后原配置状态被破坏 |

## 4. 落地位置与边界建议

- **若解析逻辑在 JS/TS 层**（`nsh/workbench`）：新增独立单测或挂入移动端契约测试文件，通过依赖注入 mock 平台标识、基础目录与文件系统写入接口，不访问真实宿主 `~/.freya` 或 Android 设备路径。
- **若解析逻辑在 Rust/native 层**：将 `FD-1`~`FD-3` 1:1 映射到对应 crate 的 `#[cfg(test)]` 单元测试，使用 `tempfile` / 只读权限或注入trait验证，严禁依赖外部真实路径或修改 `vendor/`。
- **不纳入本最小契约**：真实 Android 模拟器/真机权限弹窗、Scoped Storage 外部目录迁移、多用户 profile 切换与截图基线（归入 `r136` 第 3 节真机核验流程）。

## 5. 宿主机 AGY 执行建议

- 补齐 `FD-1`~`FD-3` 后按实际落地层执行对应校验：
  - TS 层：`cd nsh/workbench && nsh test <target.test.ts>` 与 `nsh check`
  - Rust 层：对应 crate 的 `cargo test`（遵守外部构建目录约束）
