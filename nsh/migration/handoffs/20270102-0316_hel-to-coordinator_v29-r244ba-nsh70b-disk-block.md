# Handoff: [V29-R244BA-HEL-IMP-NSH70B] 磁盘耗尽（116Mi 可用）停机汇报与现状核查

- **Task Card**: `backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` (`priority: high`, `dependencies: [NSH-36, NSH-69]`)
- **From**: `hel`
- **To**: `coordinator`
- **Marker**: `[V29-R244BA-HEL-IMP-NSH70B]`
- **Date**: `2027-01-02T03:16:00-08:00`
- **Status**: **BLOCKED / NOT VERIFIED**（本机可用磁盘仅剩 **`116Mi` / `100%` 占用**，远低于告警阈值；遵循【磁盘告警】铁律，不删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 等大目录，不强行触发 Cargo 编译与新增截图写入，避免 `no space left on device`）

## 1. `df -h` 实测原始输出

```text
Filesystem                                                                                       Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s1s1                                                                                  460Gi    13Gi   116Mi   100%    487k  1.2M   29%   /
devfs                                                                                           312Ki   312Ki     0Bi   100%    1.1k     0  100%   /dev
/dev/disk3s6                                                                                    460Gi   7.0Gi   116Mi    99%       7  1.2M    0%   /System/Volumes/VM
/dev/disk3s2                                                                                    460Gi   9.0Gi   116Mi    99%    1.1k  1.2M    0%   /System/Volumes/Preboot
/dev/disk3s4                                                                                    460Gi    84Mi   116Mi    42%     132  1.2M    0%   /System/Volumes/Update
/dev/disk1s2                                                                                    500Mi   6.0Mi   477Mi     2%       1  4.9M    0%   /System/Volumes/xarts
/dev/disk1s1                                                                                    500Mi   6.0Mi   477Mi     2%      40  4.9M    0%   /System/Volumes/iSCPreboot
/dev/disk1s3                                                                                    500Mi   3.3Mi   477Mi     1%     101  4.9M    0%   /System/Volumes/Hardware
/dev/disk3s5                                                                                    460Gi   427Gi   116Mi   100%    7.4M  1.2M   86%   /System/Volumes/Data
map auto_home                                                                                     0Bi     0Bi     0Bi   100%       0     0     -   /System/Volumes/Data/home
/dev/disk3s3                                                                                    460Gi   460Gi   116Mi   100%      68  1.2M    0%   /Volumes/Recovery
/dev/disk7s1                                                                                    3.1Gi   3.0Gi   105Mi    97%     574  1.1M    0%   /private/var/run/com.apple.security.cryptexd/mnt/com.apple.MobileAsset.MetalToolchain-v27.3.47.0.ZYzaXy
devices -- file:///Users/glow/Library/Containers/com.apple.CoreDevice.CoreDeviceService/Data/   1.0Ti   1.7Gi   1.0Ti     1%       0  9.2E    0%   /Users/glow/Library/Developer/CoreDevice/DeviceFS
/dev/disk10s2                                                                                   765Mi   765Mi     0Bi   100%    1.5k  4.3G    0%   /Volumes/QuarkCloudDrive
```

## 2. Zeron 状态

- `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`, `IPC: not listening on 127.0.0.1:27654`, `Mode: synced`。

## 3. 本轮零写入核查结果（基于现有磁盘状态）

1. **Crux 状态切片**：`core/venire_state_core/src/domain/native_primitives.rs`（`920` 行）已包含 6 个单测：
   - `zoom_double_tap_and_clamp_monotonic_revision` (line 714)
   - `sticky_headers_and_viewability_prefetch` (line 749)
   - `pull_refresh_cooldown_and_inflight_lock` (line 779)
   - `drag_drop_validation_and_commit_reorder` (line 824)
   - `dock_layout_undo_redo_and_multimonitor_clamp` (line 852)
   - `base_primitives_toast_color_and_link_guard` (line 889)
   - 已在 `core/venire_state_core/src/domain/mod.rs:63` 导出，但**尚未**注册进共享热点 `core/venire_state_core/src/app.rs`。
2. **原生拖放组件**：`nsh/packages/venire-ui/src/core/ptilo_native_drag.tsx` 已完整接入原生 `dragValue` / `canDrop` / `onDragEnter` / `onDragOver` / `onDragLeave` / `onDrop`（悬停反馈保留本地 `signal`，仅在 `onDrop` 时回调业务提交）。
3. **现有截图与四联图产物（`nsh/migration/screenshots/nsh70_r244n/`，未覆盖、未重跑）**：
   - `native_primitives_desktop.png` (110K)
   - `native_primitives_mobile.png` (82K)
   - `detail_bubble_desktop_1920x1209.png` (61K)
   - `detail_bubble_mobile_585x1209.png` (32K)
   - `parity_detail_desktop_4panel.png` (5.4M; 沿用 R244N 记录 `MAE=26.20, Match(<=12)=26.1%`)
   - `parity_detail_mobile_4panel.png` (193K; 沿用 R244N 记录 `MAE=15.69, Match(<=12)=88.0%`)

## 4. `DockArea` 与 Rossi `plat` 语义对照表（AC #2）

| 能力 | NSH 原生 `DockArea` / `ResizablePanelGroup` | 需保留在 Rust Core (`core/venire_state_core`) 的语义 |
| --- | --- | --- |
| 基础分栏与拖动分割线 | 面板宽度/高度比例拖动、视觉预览（UI 线程即时反馈） | 手势结束时提交最终比例并校验最小/最大尺寸 |
| 标签组与基础停靠 | 停靠区域高亮、Tab 切换、基础拖拽停靠 | 跨窗口/多显示器边界 clamp（`dock_layout_undo_redo_and_multimonitor_clamp`） |
| 布局历史与撤销/重做 | 无内置事务撤销栈 | 命令栈 Undo/Redo、不可变 `revision` 快照持久化 |
| 高级命令与工作区序列化 | 仅提供当前视图容器 | Rossi `plat` 命令路由、布局模板导入/导出与同步校验 |

## 5. 剩余阻塞与恢复后待办步骤

1. **首要阻塞**：释放磁盘空间（当前 `/` 与 `/System/Volumes/Data` 仅余 **`116Mi`**），严禁在本会话内擅自删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`。
2. **共享热点**：由 `coordinator` 在 `core/venire_state_core/src/app.rs` 的 `compose!` 中接入 `domain::native_primitives`。
3. **无关编译阻塞**：修复 `core/venire_state_core/src/domain/bubbles/tests.rs:436:9` 的 `E0515`，随后在空间充足后重跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline native_primitives`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NativePrimitivesHarness.test.tsx`
   - 整页同尺寸/同主题/同状态四联对比（目标 `>=95%`）。
4. 未执行 `git commit`，未改动任何源码或共享热点文件。
