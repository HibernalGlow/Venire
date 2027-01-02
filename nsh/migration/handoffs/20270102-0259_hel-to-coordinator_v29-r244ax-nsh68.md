---
id: 20270102-0259_hel-to-coordinator_v29-r244ax-nsh68
from: v29-r244ax-hel-imp-nsh68
to: coordinator
task: NSH-68
type: implementation-and-disk-blocked-handoff
status: partial-blocked
created: 2027-01-02 02:59
---

# V29-R244AX-HEL-IMP-NSH68 — 全局动效系统优化（多文件闭环改动与磁盘告警回执）

- **唯一标记**：`V29-R244AX-HEL-IMP-NSH68`
- **任务卡**：`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`
  - `status`: `To Do` | `priority`: `high` | `dependencies`: `[NSH-36]`（`NSH-36` 仍为 `In Progress`）
- **验证结论**：**PARTIAL / BLOCKED（NOT VERIFIED）**
  - 已完成 `r243x` 清单中 **T1（Rust Core → `nshm` `motion_config` 透出）** 与 **T3（消除 `VenireWorkspaceSwitcherPopover` 动态 Tailwind 时长拼接）** 的真实多文件代码改动，并更新了 `reducedMotion` / 静态类单测。
  - **严格磁盘告警阻塞**：`/System/Volumes/Data` 实测可用空间从 `5.8Gi` → `5.2Gi` → **`3.8Gi`（`100%` Capacity）**，继续 Cargo / NSH 构建会触发 `no space left on device` 风险，已主动终止等待构建锁的 Cargo 进程并停止构建与截图采样，等待释放磁盘空间。
- **变更边界**：仅修改以下 5 个非共享热点文件并新增本交接文件；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`，未触碰原生 Telegram / 远程浏览器 / Quill。

## 1. 本轮实际代码改动（5 个文件）

1. **`nsh/workbench/ext/venire-state-nshm/src/motion_config.rs`**（新建）
   - 透出 `core/venire_state_core/src/domain/motion_config.rs` 的 `MotionConfigSnapshot::build(tier, system_disable_animations)` 单一真相源，支持 `requestedTier`（alias `tier`）、`legacyReducedMotion`、`systemDisableAnimations`（alias `reducedMotion`）、`fallbackTier`。
   - 含 3 个针对性 Rust 单元测试：`motion_config_bridge_returns_canonical_rich_snapshot`、`motion_config_bridge_handles_legacy_reduced_motion_and_system_clamp`、`motion_config_bridge_empty_request_defaults_to_rich`。
2. **`nsh/workbench/ext/venire-state-nshm/src/lib.rs`**
   - 注册 `mod motion_config;`。
3. **`nsh/workbench/ext/venire-state-nshm/src/facade.rs`**
   - 新增 `StateFacade::motion_config(request_json: String) -> String`，返回带 GPU 红线预算与 12 语义角色的规范 JSON 快照。
4. **`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`**
   - 新增 `staticPopoverDurationClass(durationMs)`，将 `resolveWorkspaceSwitcherPopoverClasses` 中原有的动态 Tailwind 字符串 ``duration-[${spec.durationMs}ms]`` 替换为静态类（`duration-75` / `duration-100` / `duration-150` / `duration-200` / `duration-300`），避免静态类名抽取漏掉过渡样式。
5. **`nsh/workbench/Nsh68DrawerPopoverMotion.test.tsx`**
   - 更新 `VenireWorkspaceSwitcherPopover` 断言为静态类 `transition-all duration-150` / `transition-opacity duration-75`，显式断言不含 `duration-[` 动态拼接，同时保留 `reducedMotion` / `off` / `systemDisableAnimations` 瞬间落位断言。

## 2. 磁盘告警与实测命令（原文）

```text
Filesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s5   460Gi   423Gi   3.8Gi   100%    7.4M   40M   15%   /System/Volumes/Data
```

| # | 命令 | 退出码 / 状态 | 结果摘要 |
| --- | --- | --- | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 82803)` / `IPC: listening on 127.0.0.1:27654` |
| 2 | `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | 初始 `5.8Gi`（`99%`）→ 构建前 `5.2Gi`（`99%`）→ 最新 **`3.8Gi`（`100%`）** |
| 3 | `cargo test --manifest-path core/venire_state_core/Cargo.toml motion_config --offline`（Paseo `nsh46-verify`） | 已中断（`C-c`） | `Blocking waiting for file lock on build directory`；因磁盘降至 **`3.8Gi`（`100%`）** 主动取消，避免触发 `ENOSPC` |

## 3. 既有动效产物核验（未重采）

已人工目视复核 `nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/` 下既有 filmstrip：
- `sidebar_flutter_vs_nsh_filmstrip.png`（`1368×3300`）：三列展开关键帧（收起 → 过渡 → 展开）与原版对齐。
- `r242a_keyframe_filmstrip_0_300ms.png`（`5944×628`）：`t=0/40/80/120/200/300ms` 临界阻尼无过冲轨迹及末尾 `reduced=ON` 瞬间落位状态正常。
- 本轮因磁盘 `100%` 未执行新的 `compare_parity.py` 重采，**无本轮新增 `MAE` / `Match(<=12)` 数值**，不得标为 `VERIFIED`。

## 4. 磁盘恢复后待补跑验证命令

释放内盘空间（建议可用 `>= 10Gi`）或挂载 `/Volumes/VenireBuild` 后，在宿主机 / Paseo 中执行：

```bash
cd /Users/glow/Base/Code/Freya/Venire
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
cargo test --manifest-path core/venire_state_core/Cargo.toml motion_config --offline
cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml motion_config --offline
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.local/bin/nsh test --target macos --offline Nsh68DrawerPopoverMotion.test.tsx V29R239vMotionCoreAdapter.test.ts Nsh68MotionContract.test.ts
```

后续再由 `coordinator` 决定是否在 `nsh/packages/venire-ui/src/index.ts` 补导出 `motion_core_adapter.ts`（`r243x` **T2**）及重采 `r242a` 缺失达标的 8 组四联图（`r243x` **T6**）。
