# V29-R244N-HEL-IMP-NSH69 — NSH-69 轻重任务分类器与多文件闭环交接

- **唯一标记**：`V29-R244N-HEL-IMP-NSH69`
- **任务卡片**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`（依赖 `NSH-60` 仍为 `To Do`；另存在同号 `nsh-m3` 升级卡）
- **状态结论**：**`CODE LANDED / NOT VERIFIED (PENDING BUILD LOCK & NSH 0.12.0 ALIGNMENT)`**
  - 本轮已在纯 Rust 核心切片、`venire-wulfperl-native`、TS 桥接/控制器与单测中完成**轻重任务分级（Light/Heavy）与真实 `byte_size` 传递闭环**（消除原先 `thumb_cache_plan_viewport` 硬编码 `JobClass::Light` 与 `byte_size = 0` 的 P0 缺口）。
  - 严禁伪造测试绿灯或截图：`cargo test --offline` 在专用 Paseo 终端 `nsh69-r244n` 中被共享 `nsh/workbench/target` 构建锁阻塞（`Blocking waiting for file lock on build directory`），`nsh test` 受既有工具链版本不匹配（`nsh 0.11.1` vs `nsh-core 0.12.0`）阻塞，按铁律**未标为 `VERIFIED`**。

## 1. 本轮实际代码变更（6 个文件，零共享热点冲突）

1. **`core/venire_state_core/src/domain/thumb_budget.rs`**
   - 新增 `HEAVY_FILE_THRESHOLD_BYTES: u64 = 8 << 20`、`ThumbJobClass`（`Light` / `Heavy`）与纯函数 `classify_thumb_job(path: &str, byte_size: u64) -> ThumbJobClass`（按扩展名与 8 MiB 阈值区分 JPEG 快速解码与 PNG/TIFF/AVIF/JXL/WebP/HEIC/HEIF/GIF/PSD/PDF/CBZ/CBR/CB7/CBT/ZIP/RAR/7z/TAR 重任务）。
   - 新增单测 `classifies_light_and_heavy_jobs_by_extension_and_size`。
2. **`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/scheduler.rs`**
   - 新增 `HEAVY_FILE_THRESHOLD_BYTES: u64 = 8 << 20` 与 `classify_job_class(path: &str, byte_size: u64) -> JobClass`（与 `thumb_budget.rs` 策略一致，零额外依赖）。
   - 新增单测 `classifies_light_and_heavy_jobs`。
3. **`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`**
   - 重导出 `HEAVY_FILE_THRESHOLD_BYTES` 与 `classify_job_class`。
4. **`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`**
   - 保留既有 7 参 `thumb_cache_plan_viewport` 100% 向后兼容。
   - 新增桥接方法 `thumb_cache_plan_entries(side, first, last, total, cols, page_rows, dir, paths, byte_sizes)` 与可测纯逻辑 `plan_entries_json(...)`：逐项调用 `classify_job_class` 并传入真实 `byte_size`，JSON 快照额外返回 `lightCount` 与 `heavyCount`。
   - 新增单测 `plan_entries_classifies_light_and_heavy_tiles`。
5. **`nsh/workbench/src/wulfperlThumbCache.ts`**
   - 扩展 `ThumbViewportPlanSnapshot`（可选 `lightCount?`、`heavyCount?`）与 `ThumbCacheBridgeLike.thumbCachePlanEntries?`。
   - 导出 `planThumbViewportEntries(...)`（含缺失导出时的安全降级）。
6. **`nsh/workbench/src/wulfperlThumbCacheController.ts`** & **`nsh/workbench/WulfperlThumbCacheController.test.ts`**
   - 扩展 `WulfperlThumbViewportInput`（可选 `paths?`、`byteSizes?`）与 `WulfperlThumbCacheAdapter.planViewportEntries?`；当传入 `paths` 且适配器支持 `planViewportEntries` 时自动走分级调度通道。
   - 新增用例 `planViewport routes through planViewportEntries when paths are provided`。

## 2. 实测环境与验证状态

| 检查项 | 执行方式 / 命令 | 退出码 / 状态 | 实测结果 |
| --- | --- | --- | --- |
| 磁盘可用空间 | `df -h / /Users/glow /Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` | `0` | `/System/Volumes/Data`：**13Gi 可用（97%）** |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `nsh` 工具链版本 | `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（与 `venire-wulfperl-native/Cargo.toml` 的 `nsh-core = "0.12.0"` 不匹配） |
| 沙盒 Cargo 测试 | `client:run_command` | `1` | 沙盒 `/Users/glow/.rustup` 不可写/不可同步（`File exists (os error 17)` / DNS 不可达） |
| Paseo Cargo 测试 | 专用工作区 **`NSH-69 V29-R244N Thumb Scheduler`** / 终端 **`nsh69-r244n`**：`CARGO_TARGET_DIR=... cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib thumb_budget` 与 `nsh/workbench/ext/venire-wulfperl-native/Cargo.toml -- --nocapture` | **运行中/被锁阻塞** | `Blocking waiting for file lock on build directory`（共享 `nsh/workbench/target` 存在并行构建进程持锁，未强杀其他任务进程） |
| `nsh test` 控制器单测 | `WulfperlThumbCacheController.test.ts` | **未通过** | 受 `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) 与 `nsh-core` (`0.12.0`) 版本不匹配阻塞 |
| 截图与四联图对照 | `compare_parity.py` | **未采样** | 本轮受构建锁与 `nsh 0.12.0` 工具链阻塞，未产出新截图 / 四联图 / `MAE / Match(<=12)` |

## 3. 边界核查与后续解锁步骤

- **边界核查**：未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/`；未触碰 Telegram / 远程浏览器 / Quill；未执行 `git commit`；未强杀其他并行 Cargo 进程。
- **解锁后待执行验证**：
  1. 待 `nsh/workbench/target` 文件锁释放后，在 Paseo 终端 `nsh69-r244n` 重跑上述两条 `cargo test --offline` 命令，确认新增 3 条 Rust 单测及既有 14+3 条单测全部通过。
  2. 对齐 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0` 并补齐 `libonnxruntime` / `ORT_LIB_PATH` 后，运行 `WulfperlThumbCacheController.test.ts`（9 个用例）。
  3. 后续子任务继续在 `thumb_pool` 落地真实 `light`/`heavy` 后台 Worker 线程与 `render_page` 缓存旁路，并在图库 `<List>` 接线完成后用 `compare_parity.py` 采样桌面/移动端四联图并记录 `MAE / Match(<=12)`。
