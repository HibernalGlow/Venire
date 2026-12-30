---
id: 20261230-r215h_hel-nsh42-safe-area
from: hel
to: coordinator
task: NSH-42
type: blocker
status: open
created: 2026-12-30 07:03
---

## 摘要

已完成 `NSH-42` 安全区定向测试 `Nsh42SafeArea.test.tsx` 的目录核查、任务卡与前序交接核对、禁用 NSH API 逐文件静态复核（**零残留，0 命中**），并在 `glow-air` 实跑 `nsh test --target macos --offline Nsh42SafeArea.test.tsx`。因并行进程持有 `.nsh/rust/.describe.lock`，测试命令在 30s 探测内持续阻塞于 `waiting for another nsh using .nsh/rust/.describe.lock`，未能进入测试执行与断言验证阶段。本轮未修改任何 `.test.tsx`、产品源码、`vendor/`、`.nsh/` 或共享热点文件，未提交，**未标为 `VERIFIED`**。

## 路径与范围核对

- 任务卡：`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
  - 状态：`In Progress` | 优先级：`high` | 依赖：`NSH-32`、`NSH-41`
  - AC 状态：AC #2 已勾选（源码与单测就绪，宿主机实跑待补）；AC #1、#3、#4、#5 未勾选。
- 范围核查：
  - `nsh/workbench/pages/` 下匹配 `Nsh42*` 的文件：**0 个**。
  - 实际目标测试文件位于 **`nsh/workbench/Nsh42SafeArea.test.tsx`**（323 行，8 个 `test()` 定义）。
  - 同目录可见 `Nsh42ShellContract.test.tsx`、`Nsh42EdgeCases.test.ts`，不在本批 `SAFE-AREA` 范围内，未改动。
- 前序交接核对：已查阅 `nsh/migration/handoffs/20261230-r215_hel-nsh42-tests.md`（同为 `.nsh/rust/.describe.lock` 阻塞）。

## 禁用 NSH API 静态复核（`nsh/workbench/Nsh42SafeArea.test.tsx`）

| 检查项 | 命中数 |
|---|---:|
| `<Each>` | 0 |
| `<If>` | 0 |
| `<Pressable>` | 0 |
| `<ScrollView>` | 0 |
| `accessibilityRole` | 0 |
| `errorContainer` | 0 |
| `onErrorContainer` | 0 |
| `outline` | 0 |
| `id=` | 0 |
| `accessibilityLabel` | 0 |
| `<Image fit=>` | 0 |
| **合计** | **0** |

## 环境与命令实跑记录

- 节点：`glow-air`
- Zeron CLI：`/Users/glow/.local/zeron-cli/zeron status` → **`exit 0`**
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- NSH 版本：`nsh --version` → **`exit 0`**（`nsh 0.11.1 (9b9260c)`）
- `ps aux` 探测：沙箱禁止执行 `/bin/ps`（`/bin/sh: /bin/ps: Operation not permitted`），未强行绕过。
- `.nsh/rust/.describe.lock` 只读元数据：
  - `-rw-r--r--@ 1 glow  staff  0 Dec 27 18:56 /Users/glow/Base/Code/Freya/Venire/nsh/workbench/.nsh/rust/.describe.lock`
- 测试执行记录（工作目录：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench`）：
  1. 初次未关联 `.nsh`/`.rustup`/`.cargo`/`/Volumes/BOX/rossi-target`：
     - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh42SafeArea.test.tsx`
     - 退出码：**`1`**
     - 错误：`error File exists (os error 17)`
  2. 关联上述 4 个目录后（30s 超时探测）：
     - 命令：同上（经 Python `subprocess.run(..., timeout=30)` 执行）
     - 退出码：**`TIMEOUT_30S`**（包装脚本正常返回 `exit 0`）
     - stderr：`→ waiting for another nsh using .nsh/rust/.describe.lock`

## 视觉对比与边界声明

- 本任务为 `.test.tsx` 定向测试执行与断言复核，无 UI 截图改动，未执行 `compare_parity.py` 四联图对比。
- 未改动 `Nsh42SafeArea.test.tsx`、动态页/首页/共享热点文件、`vendor/`、`.nsh/`；未执行 `git commit`。
- 因缺失真实测试通过输出，**未将 NSH-42 或 AC #4 标为 `VERIFIED`**。

## 剩余步骤（待 `.describe.lock` 释放后执行）

1. 在宿主机确认无并行 `nsh` 进程持有 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/.nsh/rust/.describe.lock`（必要时由协调者确认后清理陈旧锁）。
2. 重跑定向测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh42SafeArea.test.tsx
   ```
3. 若出现断言失败，仅做 `Nsh42SafeArea.test.tsx` 最小修复并重跑，回传真实退出码与通过用例数（8 项）。
