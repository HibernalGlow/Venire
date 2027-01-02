---
task_id: NSH-72
dispatch_id: V29-R244J-HEL-IMP-NSH72
from: hel-nsh72
to: coordinator
tier: Helium
date: 2027-01-02
mode: implementation-plus-handoff
status: PARTIAL (CODE_AND_UNITTESTS_LANDED; SANDBOX_BLOCKS_PASEO_AND_RUSTUP_AND_NSH012; NO_FLUTTER_ROSSI_BASELINE; NOT_VERIFIED)
touches_shared_files: false
touches_vendor: false
git_commit: false
---

# NSH-72 Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（V29-R244J）

> **边界声明**：本轮仅修改 5 个 NSH-72 所属源文件并新增本独立交接文件，**未修改** `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 或历史交接文件；未执行 `git commit`；未触碰 Telegram 对话及远程浏览器 / Quill 会话。

## 1. 本轮核查结论（修正 r243p 误报）

- `core/venire_state_core/src/domain/mod.rs:39` 的 `pub mod rossi_reader_engine;` 对应**目录模块** `core/venire_state_core/src/domain/rossi_reader_engine/`（磁盘实际存在，`r243p` 仅排查了 `.rs` 文件）。
- 磁盘空间：`df -h / /Users/glow` → `/System/Volumes/Data` 可用 **20Gi**（96%）。
- Zeron CLI：`/Users/glow/.local/zeron-cli/zeron status` 退出码 `0`（`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`）。

## 2. 本轮实际落地代码改动（5 个文件）

1. **`nsh/workbench/ext/venire-reader/src/reader_core.rs`**（关闭 G3/G4 核心缺口）
   - 新增框架无关手势仲裁锁枚举 `ReaderGestureMode`（`Idle | Pan | Pinch | Loupe | Radial`），实现 `parse()` 与互斥转换规则 `can_transition_to()`（`Loupe`/`Radial` 锁定 `Pan`/`Pinch`；`Pan` 与 `Pinch` 须先回 `Idle`）。
   - `ReaderViewModel` 新增轻量字段 `gesture_mode: ReaderGestureMode`（`#[serde(default)]`，零像素/瞬态指针坐标）。
   - `ReaderEvent` 新增 `SetGestureMode { mode: String }`；`ReaderCore` 新增 `set_gesture_mode()` 与无分配元数据窗口函数 `prefetch_window(around_page, ahead, behind)`。
   - `ReaderFacadeCommand` 新增轻量控制/诊断命令：`CacheStats`、`TrimMemory`、`Prefetch { around_page, ahead, behind }`。
   - 补齐 2 个针对性 Rust 单元测试：
     - `gesture_mode_arbitration_is_mutually_exclusive_and_idempotent`
     - `prefetch_window_clamps_to_page_count_without_allocating_bytes`
2. **`nsh/workbench/ext/venire-reader/src/lib.rs`**
   - 引入 `ReaderGestureMode`，新增薄桥接方法 `Reader::set_gesture_mode(mode: String) -> String`。
   - `Reader::dispatch` 接入 `ReaderEvent::SetGestureMode`。
   - `Reader::execute` 接入 `CacheStats`、`TrimMemory`、`Prefetch` 三个轻量元数据/计数回执（零 RGBA/归档字节流）。
3. **`nsh/packages/reader-kit/src/rossi/rossi_operation_binding.ts`**（关闭 G5 命中桥接缺口）
   - 新增 `RadialHitResult` 与薄封装 `hitTestRadialSlot(bridge, configJson, dx, dy)`，严格委托 Rust `wulfperl::operation_binding::radial::slot_at`，TS 侧零极坐标重复数学。
4. **`nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx`**
   - 新增 `onHitTest` prop 与 `activeHit` 信号；指针在 360px 轮盘舞台移动/离开时委托 Rust 命中测试，并通过 `nsh-m3` `Card`（`variant="outlined"`, `containerColor="primaryContainer"`）高亮命中扇区。
5. **`nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`**
   - 引入 `hitTestRadialSlot` 并向 `<RossiRadialMenuOverlay>` 传递 `onHitTest`。

## 3. 实测验证状态与具体阻塞路径（未伪造 VERIFIED）

本轮会话内仅获得 3 个关联目录（`Venire`、`.local/zeron-cli`、`.zeron`），以下执行路径受沙盒边界拦截：

| 命令 / 步骤 | 退出码 / 状态 | 具体错误 / 阻塞原因 |
| --- | --- | --- |
| `cargo test --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib` | `1` | 沙盒 `$HOME` 指向 `/Users/glow/.gemini/users/user1`，`RUSTUP_HOME=/Users/glow/.rustup` 报 `os error 17` / 无权限读取用户 rustup 工具链。 |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo workspace create ...` | `126` | `Access denied by sandbox: /Users/glow/.local/paseo-cli/node_modules/.bin` 未在本会话关联目录中（`Operation not permitted`）。 |
| `build/nsh/nsh-latest/bin/nsh --version` | `0` | 返回 `nsh 0.11.1 (9b9260c)`；`nsh-m3` 要求 `0.12.0`；`/Users/glow/.nsh/bin/nsh` 报 `Operation not permitted`。 |
| `zeron status` | `0` | `Engine: running (pid 69143)`，但 `IPC: not listening on 127.0.0.1:27654`。 |
| Flutter Rossi 基线截图与四联图 | 缺失 | `nsh/migration/screenshots/flutter_latest/rossi/` 为空目录（`count: 0`），无真实 Flutter Rossi Reader 基线 PNG 可用于 `compare_parity.py`。 |

## 4. 解除阻塞后的直接复跑命令

```bash
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target

cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib
cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib

(cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh72RossiMagnifier.test.ts)
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  <flutter_rossi_png> <nsh_rossi_png> <out_4panel_png> "NSH-72 Rossi Reader"
```
