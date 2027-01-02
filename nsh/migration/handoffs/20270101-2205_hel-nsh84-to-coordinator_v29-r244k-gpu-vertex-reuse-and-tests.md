# NSH-84 实际代码改动与验证交接：nsh-gpu 顶点缓冲复用、裁剪/接缝边界保护与单测闭环

- **任务标记**: `[V29-R244K-HEL-IMP-NSH84]`
- **任务卡**: `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md`（状态维持 `In Progress`，未标 `VERIFIED`）
- **生成时间**: `2027-01-01T22:05:00-08:00`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **执行通道**: Zeron 状态只读确认（`IPC: not listening`），构建/单测经独立 Paseo 终端（`NSH-84 GPU Reader Facade (V29-R244K)` / `nsh84-verify`）完成。

## 1. 磁盘与环境门禁

| 检查项 | 实测结果 | 退出码 |
| :--- | :--- | :--- |
| `df -h / /Users/glow` | `/System/Volumes/Data` 可用 `21Gi`（`408Gi / 460Gi`，容量 `96%`），满足构建与单测水位 | `0` |
| `zeron status` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` | `0` |
| `nsh` CLI 版本 | `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`（与 `nsh-core = 0.12.0` 不兼容）；`/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 为 `0.12.0 (7b4d3a7)` | `0` |

## 2. 本轮实际代码改动（多文件边界收敛，未触碰共享热点）

仅修改 `nsh/workbench/ext/venire-reader/src/gpu.rs`（未触碰 `nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 或 `vendor/`）：

1. **每帧零分配顶点缓冲复用（GPU 性能红线）**
   - 在 `Gpu` 中新增 `vertex_buf: RefCell<Option<(Buffer, u64)>>` 与 `vertices: RefCell<Vec<[f32; 5]>>`。
   - `Gpu::draw` 复用 CPU 侧 `vertices` 切片与 GPU 侧 `VERTEX | COPY_DST` 持久化缓冲，按 `needed.max(4096).next_power_of_two()` 几何扩容并通过 `queue.write_buffer` 原地更新，消除连续缩放/平移/滚动/翻页期间每帧 `create_buffer_init` 的设备分配抖动。
   - 使用 `groups = Vec::with_capacity(...)` 预分配绘制批次切片。
2. **极小纹理上限与防串色接缝下溢保护**
   - `Layer::new` 中将 `pad` 约束为 `.min(limit.saturating_sub(1) / 2)`，并使用 `let stride = limit.saturating_sub(2 * pad).max(1);`，防止受限 GPU `max_texture_dimension_2d` 或极端测试值下 `limit - 2 * pad` 下溢或 `step_by(0)` panic。
3. **安全裁剪矩形 `scissor_rect` 提取与急切求值下溢修复**
   - 将 `draw()` 内裁剪计算提取为 `pub(crate) fn scissor_rect(clip: Rect, w: u32, h: u32) -> Option<(u32, u32, u32, u32)>`，显式 `.max(0.)` 限制右上边界。
   - 单元测试实测捕获并修复 `.then_some((x, y, r - x, b - y))` 急切求值在离屏裁剪矩形下触发 `attempt to subtract with overflow` 的真实 bug，改为惰性求值 `.then(|| (x, y, r - x, b - y))`。
4. **新增 4 项针对性单元测试（`gpu::tests`）**
   - `gpu::tests::layer_tiles_guard_small_limit_and_no_bleed`
   - `gpu::tests::layer_tiles_partition_with_gutter_overlap`
   - `gpu::tests::rotate_covers_all_quarter_turns`
   - `gpu::tests::scissor_rect_clamps_negative_and_oversized_clips`

## 3. 验证命令与实测结果

| 验证项 | 命令 | 退出码 | 实测结果 |
| :--- | :--- | :--- | :--- |
| 新增 GPU 单测（首次） | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --lib --locked --offline -j4 --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml gpu::tests` | `101` | 捕获真实 bug：`scissor_rect` `.then_some` 下溢（3 passed, 1 failed） |
| 新增 GPU 单测（修复后） | 同上 | `0` | **`4 passed; 0 failed`** (`0.00s`) |
| `venire-reader` 全量 Rust 单测 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --lib --locked --offline -j4 --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml` | `0` | **`74 passed; 0 failed; 9 ignored`** (`4.34s`，9 项 ignored 需本地 Real-CUGAN/RealPLKSR 模型或 headless GPU) |
| `nsh 0.12.0` Reader TS 测试 | `/Users/glow/.local/bin/nsh test --target macos --offline Nsh70AReaderOriginalContract.test.ts Nsh72RossiMagnifier.test.ts Nsh86ReaderStorage.test.ts RossiTileCropPlanner.test.ts` | 等待锁 | 见 Paseo 终端 `nsh84-verify`：`→ waiting for another nsh using .nsh/rust/.describe.lock`（并行任务持有锁） |

## 4. 四联对照图与实测 MAE / Match(<=12)

使用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出独立隔离目录 `nsh/migration/screenshots/r244k_hel_nsh84_reader/`：

| 视图 | Flutter 原图 | NSH 原图 | 四联图路径 | 退出码 | MAE | Match(<=12) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Desktop Reader Settings | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png` | `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png` | `nsh/migration/screenshots/r244k_hel_nsh84_reader/desktop_reader_4panel.png` | `0` | `22.99` | `48.2%` |
| Mobile Reader Settings | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png` | `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png` | `nsh/migration/screenshots/r244k_hel_nsh84_reader/mobile_reader_4panel.png` | `0` | `26.11` | `50.6%` |

**诚实差距说明**：上述两张四联图对比的是既有 Reader Settings 基线与 `r242a_neon_nsh83_reader` 历史 NSH 渲染图（且页面内容/布局存在明显差异，Match 仅 `48.2%` / `50.6%`），**并非** Datasets A 在真实 `venire-reader/viewport` GPU 画布下 1:1 / 200% / 400% 的同帧截图对照。

## 5. 未验证项与后续闭环路径（严禁标为 VERIFIED）

1. **G1 / G2 / G3**：仍缺数据集 A 在 macOS AppKit / Android 真机 `venire-reader/viewport` 的 1:1 / 200% / 400% 实机截图、swapchain `present` 时间戳观测及 JS 零逐帧调用 Instruments/trace 证据。
2. **`nsh 0.12.0` 整组 TS 测试**：本轮因并行任务持有 `.nsh/rust/.describe.lock` 尚待释放后重跑；同时 `build/nsh/nsh-latest/bin/nsh` 仍指向 `0.11.1`，建议总控更新软链至 `0.12.0`。
3. **Crux 单一真相源收敛**：`venire-reader` 仍通过本地 `ReaderCore` 管理阅读状态，后续需按 `v29-r243q` 建议收敛对接 `core/venire_state_core/src/domain/rossi_reader_session.rs`。
4. **文档漂移**：`nsh/migration/handoffs/nsh-84-reader-api.md` 仍停留在 `0.11.1` v1 契约（本轮按要求只追加新交接文件，未覆盖旧文件）。

---

- **任务唯一标记**: `[V29-R244K-HEL-IMP-NSH84]`
- **变更文件**: `nsh/workbench/ext/venire-reader/src/gpu.rs`
- **新增交接文件**: `nsh/migration/handoffs/20270101-2205_hel-nsh84-to-coordinator_v29-r244k-gpu-vertex-reuse-and-tests.md`
- **新增四联图**:
  - `nsh/migration/screenshots/r244k_hel_nsh84_reader/desktop_reader_4panel.png`
  - `nsh/migration/screenshots/r244k_hel_nsh84_reader/mobile_reader_4panel.png`
