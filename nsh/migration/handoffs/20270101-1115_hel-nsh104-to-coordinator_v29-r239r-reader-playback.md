---
task_id: NSH-104
run_tag: "[V29-R239R-HEL-NSH-104]"
from: hel-nsh104
to: coordinator
type: implementation-and-verification
date: 2027-01-01
status: IN_PROGRESS_PARTIAL_UNVERIFIED
---

# [V29-R239R-HEL-NSH-104] Reader 统一视频与 Ugoira 播放层及双向进度同步

## 一、任务卡与现有结构核对

- **任务卡**: `backlog/tasks/nsh-104 - Reader统一视频与Ugoira播放层及双向进度同步-含GPUI兼容.md`
  - **Title**: `Reader 原生播放面、混排续读和宿主验收`
  - **ordinal / milestone / dependencies / status**: `104000` / `m-2` / `NSH-74`, `NSH-100`, `NSH-102` / `In Progress`
- **决策依据**: `backlog/decisions/ptilo-native-media-handoff.md`
- **核心链路核对**:
  - `core/venire_state_core/src/playback.rs`: 租约状态机（`Playback`: `owner`、`update`、`Open`/`Transfer`/`Suspend`/`Close`），Reader 优先于详情，同源交接仅转移表面，不同源先关旧实例，最后租约撤销立即暂停。
  - `nsh/workbench/ext/venire-reader/src/playback.rs`: 独立 worker 线程串行驱动 `SoftwarePlayer`（libmpv），维护 32 条 LRU 续读记录及 500 ms 悬停销毁定时器。
  - `nsh/workbench/ext/venire-reader/src/appkit_media.rs`: 普通 macOS 宿主注册 `dev.venire/media` 表面消费 `playback::frame`。
  - `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx` & `VenireUnifiedMediaSurface.tsx`: 薄适配层，只持 `ticket` 观察投影与派发控制命令，不创建第二套播放时钟。
  - `nsh/workbench/src/PtiloReaderHost.tsx`: 混排按页码分流 `RossiNativeReader` 与 `VenireUnifiedMediaSurface`，离页/关闭自动 `mediaDetach`，章节读取与书签沿用原 Reader。
  - `nsh/workbench/src/ptilo/readerLaunch.ts`: 统一 `ReaderLaunch`（`ptilo`、`local`、`breezeComic`）与 `mediaItems`。

## 二、本轮代码变更（独立播放层，零热点文件改动）

1. **`nsh/workbench/ext/venire-reader/src/playback.rs`**
   - 新增纯函数 `apply_command_state(state: &mut Value, cmd: &Command)`，在 `player.op(op)?` 成功后立即同步 `playing`、`currentTimeSec`、`muted`、`volume`（clamp `[0.0, 1.0]`）、`rate`（finite 且 clamp `[0.25, 4.0]`）、`repeat` 到 `self.state`。
   - 修复快速切页/离页（在 8 ms worker `tick()` 尚未触发前）调用 `save()` 写入 LRU 时丢失最新控制与进度状态的问题，保障双向进度同步无跳变。
2. **`nsh/workbench/ext/venire-reader/src/playback_tests.rs`**
   - 新增单测 `apply_command_state_syncs_before_tick_and_preserves_lru_fields`，覆盖暂停、Seek、静音、音量、倍速、循环即时同步、LRU 字段保留与越界值钳制。
3. **`core/venire_state_core/src/playback.rs`**
   - 新增单测 `mixed_media_sequence_and_chapter_switch_release_previous`，覆盖详情视频 → 打开 Reader 静态图（挂起）→ 切回视频 A（转移）→ 切静态图（挂起）→ 500 ms 内返回视频 A（转移）→ 切视频 B/换章（打开新解码器）→ 关闭 Reader（回收并 `Expire -> Close`）。

## 三、本轮自主验证命令与退出码

- **CARGO_TARGET_DIR**: `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`，`zeron tool list` 因未注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 返回退出码 `1`）。

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts`（cwd `nsh/workbench`） | `0` | **9 passed, 0 failed (376ms)** |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiReaderVideoPage.test.tsx`（cwd `nsh/workbench`） | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MediaPlayerControlsContract.test.ts` | `1` | 同上（`nsh 0.11.1` vs `nsh-core 0.12.0`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MediaPlayerMpvOps.test.ts` | `1` | 同上 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh73UgoiraContract.test.ts` | `1` | 同上 |
| `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml playback` | `1` | 沙盒受阻：默认触发 DNS 同步失败；显式传 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 返回 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback` | `1` | 同上（沙盒 rustup `os error 17`） |

## 四、边界与未覆盖项（不得标为 `VERIFIED`）

- **未触碰共享热点文件**: `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`nsh/workbench/nsh.json` 均未修改。
- **未触碰敏感会话**: 未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram 对话及远程浏览器/Quill 会话。
- **剩余需在非沙盒终端补跑的验证项**:
  1. 用 `nsh 0.12.0` 复跑 `RossiReaderVideoPage.test.tsx`、`MediaPlayerControlsContract.test.ts`、`MediaPlayerMpvOps.test.ts`、`Nsh73UgoiraContract.test.ts`。
  2. 在非沙盒终端（携带 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）运行：
     - `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml playback`
     - `cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback`
     - （可选真机媒体）携带 `VENIRE_MEDIA_TEST_FILES` 运行 `live_decoder_roundtrip --ignored`
  3. **AC #3 宿主实测与四联图**: 沙盒内无法访问 `Wulfperl/embed` 完成两个 GPUI 宿主（`image-viewport`）与 `appkit-media` 普通 macOS 宿主的同尺寸同主题同状态截图对比，也缺少移动端触控/前后台实机验证；本轮未产出 `compare_parity.py` 四联图（无 MAE / `Match(<=12)`），故 **不得标为 `VERIFIED`**。
