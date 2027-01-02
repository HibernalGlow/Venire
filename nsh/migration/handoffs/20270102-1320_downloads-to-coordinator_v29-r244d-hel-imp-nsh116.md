---
id: 20270102-1320_downloads-to-coordinator_v29-r244d-hel-imp-nsh116
from: downloads-r244d
to: coordinator
task: NSH-116
tag: V29-R244D-HEL-IMP-NSH116
type: handoff
status: open
created: 2027-01-02 13:20
---

# [V29-R244D-HEL-IMP-NSH116] 下载中心与作品详情下载：Core 调度/节流下沉与隔离截图闭环

- **任务标记**：`V29-R244D-HEL-IMP-NSH116`
- **任务卡**：`backlog/tasks/nsh-116 - 下载中心与作品详情下载.md`（status: `In Progress`，依赖 `[NSH-48, NSH-96, NSH-112]`）
- **当前结论**：**PARTIAL（核心代码改动 + 单测 + 独立零依赖截图 + 四联图实测已完成；因跨平台基线缺真实封面图与外层导航栏，像素 Match 未达 95%，且未修改 `App.tsx` / `vendor/` / 共享热点文件）**
- **边界遵守**：未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未重启应用、未打开新标签、未触碰 Telegram / 远程浏览器 / Quill 会话。

## 1. 实际代码改动

### 1.1 Pure Rust Core 下载领域切片下沉
- **`core/venire_state_core/src/domain/download.rs`**
  - 新增常量：`DEFAULT_PROGRESS_THROTTLE_MS = 120`、`DEFAULT_PROGRESS_MIN_DELTA = 0.01`、`DEFAULT_MAX_CONCURRENCY = 3`。
  - 新增节流策略：`DownloadThrottlePolicy { min_interval_ms, min_delta }`（实现 `Default`、`Serialize`、`Deserialize`、`schemars::JsonSchema`）。
  - 在 `DownloadQueueState` 内部新增 `last_progress_emit_ms: BTreeMap<String, u64>`（不改变外部 ViewModel/快照序列化契约），并在 `Pause`、`Complete`、`Fail`、`Cancel`、`Retry`、`ClearFinished` 分支清理对应时间戳。
  - 下沉**任务调度**：
    - `running_count(&self) -> usize`
    - `available_slots(&self, max_concurrency: usize) -> usize`
    - `schedulable_task_ids(&self, max_concurrency: usize) -> Vec<String>`（严格 FIFO 插入顺序、受并发上限约束、跳过 paused/failed/completed/cancelled）。
  - 下沉**进度节流**：
    - `apply_progress_throttled(&mut self, task_id, progress, bytes_downloaded, total_bytes, now_ms, policy) -> Result<bool, StateError>`（首帧必过、完成态 `>= 1.0` 绕过节流、满足 `min_interval_ms` 或 `min_delta` 才更新，高频微抖动返回 `Ok(false)`）。
  - 补齐针对性单测（3 条新单测，共 12 条 `domain::download` 单测）：
    - `scheduler_respects_fifo_and_concurrency_cap`
    - `progress_throttling_suppresses_jitter_and_emits_completion`
    - `state_machine_rejects_invalid_transitions_and_computes_summary`

### 1.2 隔离零依赖截图 Harness（不覆盖既有 `group_downloads_shell_real/`）
- 新建 `nsh/migration/screenshots/group_downloads_center_r244d/`：
  - `nsh.json`（零外部依赖 alias shim，避免 `.describe.lock` 阻塞）
  - `nsh-m3.shim.tsx`（补齐 `secondaryContainer`/`onSecondaryContainer`/`errorContainer`/`onErrorContainer`、`Carousel`/`CarouselItem`/`CircularProgressIndicator`/`LoadingIndicator`）
  - `nsh-m3-icons.shim.ts`（补齐 `PtiloDownloadCenter` 所需图标导出）
  - `venire-ptilo-native.mock.ts`
  - `App.tsx`
  - `DownloadsCenterR244DParity.tsx`（直接挂载真实 `PtiloDownloadCenter` 与 `VenireExpressiveThemeProvider`，覆盖 Dark/Light 与 Desktop `1280×800` / Mobile `390×800`）
  - `DownloadsCenterR244DParity.test.tsx`

## 2. 实测验证命令与退出码

执行环境：通过专用可见 Paseo 工作区 `NSH-116 Downloads R244D` 的两个终端执行（因 Zeron CLI `tool call run_command` 报 `ZERON_RUN_FILE: No such file or directory`，按规则切换至 Paseo 终端实测）。

| 命令 | 退出码 | 实测结果 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: listening on 127.0.0.1:27654` |
| `df -h / /Users/glow` | `0` | 可用约 `22Gi`（`/` 37%，`/System/Volumes/Data` 95%） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::download`（改动前基线） | `0` | `9 passed; 0 failed; 0 ignored; 265 filtered out` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::download`（改动后） | `0` | **`12 passed; 0 failed; 0 ignored; 272 filtered out`（0.93s）** |
| `/opt/homebrew/bin/bun test tools/nsh/download_center.test.ts tools/nsh/download_controls.test.ts` | `0` | **`13 pass, 0 fail, 78 expect() calls`** |
| `~/.nsh/bin/nsh --version` vs `build/nsh/nsh-latest/bin/nsh --version` | `0` | `~/.nsh/bin/nsh` 为 **`nsh 0.12.0 (7b4d3a7)`**（可用）；`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`（旧版） |
| `~/.nsh/bin/nsh test --target macos --offline DownloadsCenterR244DParity.test.tsx`（在 `group_downloads_center_r244d/`） | `0` | **`1 passed, 0 failed (18.1s)`** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Desktop Dark） | `0` | **`MAE=30.05, Match(<=12)=63.0%`** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Mobile Dark） | `0` | **`MAE=46.89, Match(<=12)=46.2%`** |

## 3. 原图与四联图路径

- Flutter 基线原图：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-downloads.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-downloads.png`
- NSH 0.12.0 实拍原图（挂载真实 `PtiloDownloadCenter`）：
  - `nsh/migration/screenshots/group_downloads_center_r244d/nsh/downloads_center_dark_desktop.png`
  - `nsh/migration/screenshots/group_downloads_center_r244d/nsh/downloads_center_light_desktop.png`
  - `nsh/migration/screenshots/group_downloads_center_r244d/nsh/downloads_center_dark_mobile.png`
  - `nsh/migration/screenshots/group_downloads_center_r244d/nsh/downloads_center_light_mobile.png`
- 四联对照图（Flutter | NSH | 50% 叠图 | 4× 差异）：
  - `nsh/migration/screenshots/group_downloads_center_r244d/compare/desktop_dark_4panel.png`（`MAE=30.05, Match(<=12)=63.0%`）
  - `nsh/migration/screenshots/group_downloads_center_r244d/compare/mobile_dark_4panel.png`（`MAE=46.89, Match(<=12)=46.2%`）

## 4. 逐项差异说明与剩余项

1. **视觉差异主因（非布局崩溃）**：独立组件 harness 使用 `localImage={() => null}` 且不包含外层左侧导航栏 / 底部栏，而 Flutter 基线图包含 3 张真实作品封面与外层导航壳，因此背景与标题结构对齐，但卡片区域像素差异较大（Desktop `MAE=30.05 / Match=63.0%`，Mobile `MAE=46.89 / Match=46.2%`）。
2. **shim 图标占位**：零依赖 harness 的 `nsh-m3.shim.tsx` 对未映射图标名统一回退 `sparkle` 图标，实际运行时复用 `nsh-m3@0.3.3` 圆角图标；建议后续在整页真实宿主截图（`nsh 0.12.0` + 真实本地封面）完成 `>=95%` 验收。
3. **工具链提示**：`build/nsh/nsh-latest/bin/nsh` 仍停留在 `0.11.1`，而宿主机 `~/.nsh/bin/nsh` 已是 `0.12.0`；`nsh/workbench` 直接跑 `nsh test` 本轮因其他并行进程持有 `.describe.lock` 而未抢锁，改由隔离零依赖 harness 完成实测。
4. **状态判定**：保持 **PARTIAL**，不伪造 `VERIFIED`。
