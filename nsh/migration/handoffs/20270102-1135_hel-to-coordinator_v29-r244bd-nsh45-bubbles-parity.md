# Handoff: [V29-R244BD-HEL-IMP-NSH45] 工作区气泡 `dismissing` 视觉契约对齐与批量关闭契约测试补齐

- **Task ID**: `V29-R244BD-HEL-IMP-NSH45` (`NSH-45`)
- **From**: `hel`
- **To**: `coordinator`
- **Timestamp (UTC)**: `2027-01-02T11:35:41Z`
- **Status**: `PARTIAL`（多文件代码改动、边界校验与既有基线四联图已实跑；受沙箱无法访问 `nsh 0.12.0`/`cargo`、Zeron IPC 未监听及磁盘仅剩 `3.2Gi`（100%）影响，本轮新增 Rust/NSH 单测尚未编译执行，且既有基线四联图未达 `95%` 门禁，严禁标为 `VERIFIED`）

## 1. 本轮实际代码改动（零共享热点冲突）

1. **`nsh/packages/venire-ui/src/components/bubbles/BubbleDrag.tsx`**（`136` → `154` 行）
   - 对齐 `venire.DESIGN:359-375` `components.workspace_bubble` 规范：
     - `dismissing` 态从原先 `scale: 0.6, opacity: 0` 修正为 `scale: 0.9, opacity: 0.72, borderRadius: 16` 并补充 `elevation: 8` / 阴影属性（`shadowColor: theme().colors.shadow`, `shadowOpacity: 0.24`, `shadowRadius: 12`, `shadowOffset: { width: 0, height: 4 }`）。
     - 其余 `resting`/`dragging` 保持 `borderRadius: 999`、`scale: 1.08`、`opacity: 0.96`，`hot`（`overDropZone`）保持 `scale: 0.9`、`opacity: 0.72`。
     - 过渡属性补充 `border-radius`（`transform, opacity, border-radius`）。
   - 静态检查 `grep -nE "class=\{\(\)=>|\{\(\)=>"` 返回 `none`（无双层包裹 JSX 信号）。
2. **`nsh/workbench/BubblesFacadeContract.test.ts`**（`38` → `73` 行）
   - 新增原生 Crux `BubblesFacade` 契约测试：`native facade supports batch dismiss and wakeup message consumption`，覆盖 `dismissWorkspacesBefore`、`dismissWorkspacesAfter`、`dismissOtherWorkspaces`、`consumeWakeupMessage`、`dismissWorkspaces` 与清空后 `barState === "collapsed"` 断言。
3. **`nsh/workbench/src/appBubblesController.test.ts`**（`96` → `127` 行）
   - 新增薄投影控制器单测：`controller exposes batch dismiss and wakeup message consumption`，覆盖 `dismissBefore`、`dismissAfter`、`dismissOther`、`dismissDormant`、`consumeWakeupMessage`、`lastWakeupMessage`、`dismissWorkspaces` 与清空后 `barState() === "collapsed"`。

> 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 2. 本轮实跑命令、退出码与四联图实测

- **磁盘实测 (`df -h /Users/glow`)**：
  ```
  /dev/disk3s5   460Gi   427Gi   3.2Gi   100%    7.4M   34M   18%   /System/Volumes/Data
  ```
  严格遵守红线：未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 或其他大目录。
- **核心边界校验**：
  - `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` → 退出码 **`0`**
  - 输出：`PASS: NSH-43 boundary contract verified across 16 core/ crates`
- **行数核查**：
  - `nsh/workbench/App.tsx`：**`854` 行**（超出 `AGENTS.md` `<= 600` 行约束，待 `coordinator` 统筹拆分）
  - `nsh/workbench/src/appBubblesController.ts`：`227` 行
  - `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage.tsx`：`959` 行
- **Flutter 兼容层核查**：
  - `core/venire_bubbles_core/Cargo.toml` 仍声明 `crate-type = ["rlib"]`（无 `cdylib`），供 `coordinator` 确认 FRB wrapper crate 的动态库导出路径。
- **四联对照图（独立目录 `nsh/migration/screenshots/parity_r244bd_nsh45/`）**：
  - Dark：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png nsh/migration/screenshots/parity_r244bd_nsh45/bubbles_dark_4panel.png "NSH-45 Bubbles Dark (r244bd)"` → 退出码 **`0`**
    - 实测：**`MAE=8.79, Match(<=12)=93.0%`**（`< 95.0%` 门禁）
  - Light：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_light.png nsh/migration/screenshots/parity_r244bd_nsh45/bubbles_light_4panel.png "NSH-45 Bubbles Light (r244bd)"` → 退出码 **`0`**
    - 实测：**`MAE=59.87, Match(<=12)=0.7%`**（既有浅色裁剪基线亮度/主题错配，`< 95.0%` 门禁）

## 3. 明确阻塞项与待执行命令

- **沙箱阻断（实测）**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`。
  - `/Users/glow/.nsh/bin/nsh` → `Operation not permitted`。
  - `cargo` → `command not found`（沙箱内未暴露 `~/.cargo/bin`）。
- **磁盘释放且在可访问完整工具链的非沙箱宿主终端执行**：
  ```bash
  export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
  cargo test --manifest-path core/venire_bubbles_core/Cargo.toml
  cargo test --manifest-path core/venire_state_core/Cargo.toml
  cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml
  /Users/glow/.local/bin/nsh test --target macos --offline nsh/workbench/BubblesFacadeContract.test.ts
  /Users/glow/.local/bin/nsh test --target macos --offline nsh/workbench/src/appBubblesController.test.ts
  ```
- **后续视觉核验**：重采桌面/移动端、深色/浅色同时间真实 Flutter vs NSH 截图，复跑 `compare_parity.py` 达成 `Match(<=12) >= 95%` 后再标记 `VERIFIED`。
