# Handoff: `[V29-R239J-HEL-VERIFY-NSH-100]` — NSH-100 只读复核（Rossi Reader 视频页与 NSH-102 契约边界）

- **From**: `hel`
- **To**: `coordinator`
- **Date**: `2027-01-01 10:56` (PST)
- **Task**: `NSH-100` (`Rossi Reader 视频页`, status `To Do`, ordinal `100000`, milestone `m-2`, dependencies: `NSH-93`, `NSH-74`, priority `medium`)
- **Related Gate**: `NSH-102` (`媒体描述、原生解码与租约前置门禁`, status `In Progress`, ordinal `102000`, milestone `m-2`, dependencies: `NSH-74`, priority `high`)
- **Status**: `PARTIAL`（**严禁标 `VERIFIED`**，原因见第 4 节）
- **Scope**: 只读复核，未修改任何源码、任务卡或共享热点文件
- **Marker**: `[V29-R239J-HEL-VERIFY-NSH-100]`

## 1. 复核结论总览

`NSH-100` 已有独立的 M3E 控件组件与纯 TS 会话状态机（延续自 `20270102-0230_hel-to-coordinator_v29-r239a-hel-nsh100-rossi-video-page.md`），**但尚未接入 `RossiReaderView` / `nsh/packages/reader-kit/src/rossi/index.ts` / `App.tsx`，且与 `NSH-102` 已落地的单解码器租约协调器存在明确契约分叉**。目前仅可判定为**独立 UI 草稿 + 未挂载测试文件**，不得视为真实落地或 `VERIFIED`。

## 2. 真实 UI 落地与 M3E 控件审计

- **已真实实现（非占位）**：
  - `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx`（306 行）：真实复用 `nsh-m3 0.3.3` 组件（`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `CircularProgressIndicator`, `Icon`, `IconButton`, `Slider`）与 `nsh-m3/icons/rounded` 矢量图标。
  - 全部表面与文字颜色绑定 `useVenireExpressiveTheme()` 语义角色；静态审计确认：零硬编码 hex/rgb/hsl/`0xFF`/Tailwind 黑白类名、零 `numberOfLines`、零内联 `<svg>`。
  - 播放控制栏真实接线：`onTogglePlayPause`、`onSeekRelative`（`±DEFAULT_SEEK_STEP_MS`）、`onToggleMute`、`onCycleLoopMode`、倍速 `ButtonGroup`（`variant="connected"`）、`Slider`（`onValueChange` 局部草稿隔离，`onChangeEnd` 提交 seek）。
  - 缺失 `libmpv` 降级分支（`route()?.reason === "libmpv_unavailable_fallback"`）禁用播放/快进/快退/倍速/滑块，并保留上下页导航与关闭会话按钮。
- **仍为未落地 / 占位边界**：
  - **未挂载、未导出**：`RossiReaderVideoPage` 与 `rossi_video_page_contract` 仅被其自身测试文件引用；未从 `nsh/packages/reader-kit/src/rossi/index.ts` 导出，未接入 `RossiReaderView.tsx`，未接入 `nsh/workbench/App.tsx`（693 行，未改动）。
  - **视频渲染槽位仍是占位提示**：未传 `renderNativeVideoHost` 且非降级模式时，仅渲染居中的 `CircularProgressIndicator`/`Icon` 与文本 `${routeLabel()} · ${scrub().clockText}`，未挂载 `dev.venire/media`。
  - **`venire-media-nshm` 不存在**：`nsh/workbench/ext/` 实有 `venire-reader`（含 `playback.rs` 与 `appkit_media.rs`），无 `venire-media-nshm`。

## 3. 与 NSH-102 媒体协调器的契约边界核对

对照 `backlog/decisions/ptilo-native-media-handoff.md`、`core/venire_state_core/src/playback.rs` 与 `nsh/workbench/ext/venire-reader/src/playback.rs`：

| 维度 | NSH-102 既定契约（已存在实现） | NSH-100 当前实现（`rossi_video_page_contract.ts`） | 风险 / 分叉 |
|---|---|---|---|
| 表面挂载与标识 | Detail 与 Reader 共用原生表面 `dev.venire/media`（`ticket`, `mediaKey`, `owner: "reader"`） | 仅暴露可选 `renderNativeVideoHost` 回调，无 `ticket`/`mediaKey` 契约 | 未接通真实渲染表面 |
| 状态与时钟主权 | `core/venire_state_core/src/playback.rs` 仲裁租约，`venire-reader/src/playback.rs` 后台线程持有唯一 `SoftwarePlayer` 与播放时钟；TSX 只展示投影、派发操作 | TS 侧自建 `RossiVideoSessionState`（含 `handleReleased`、`progressByPage`、`PROGRESS_THROTTLE_MS`）并持有 `controls` 状态机与 `mpvOps` 翻译 | 平行状态机风险，易造成双时钟与状态漂移 |
| 切页 / 换手生命周期 | `Effect::Suspend` 立即暂停，500ms 宽限期无接管才 `Effect::Close`；同源 `Effect::Transfer(ticket)` 零重载无缝交接；LRU 32 条仅存参数与时间 | 离开视频页立即 `handleReleased: true` 并派发 `pause`；返回时再发 `seek` 补偿 | 与 NSH-102「禁止重新加载、页面时钟或定位补偿交接」冲突 |
| 后端路由 | 统一走 `venire-reader`（`libmpv` 软解输出帧）+ `appkit_media.rs` 注册 `dev.venire/media` | 路由为 `L1_NSH_VIDEO` / `L2_LIBMPV_NSHM` / `L3_WEBVIEW_FALLBACK`，指向不存在的 `venire-media-nshm` | `L2_LIBMPV_NSHM` 为悬空目标 |

**建议回退/收敛路径（防返工）**：
1. 保持 `RossiReaderVideoPage.tsx` 的 `nsh-m3 0.3.3` UI 控件壳与局部 `scrub` 草稿逻辑，移除或降级 TS 侧平行播放器生命周期/时钟职责。
2. 通过薄适配层对接 `venire-reader` 的 `dev.venire/media`（`mount` 传 `mediaKey`/`src`/`owner: "reader"`，`control` 转发传输命令，`status(ticket)` 驱动投影，`unmount(ticket)` 与 `reader_visible(bool)` 驱动租约仲裁）。
3. 仅在 `libmpv` 缺失或 `status.error` 非空时进入降级提示与重试，同时保留章节上下页导航。

## 4. 已执行验证命令、退出码与静态结果

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` 与 `nsh test --target macos --offline RossiReaderVideoPage.test.tsx`（cwd: `nsh/workbench`）
   - 退出码：`1`
   - 版本：`nsh 0.11.1 (9b9260c)`
   - 错误：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
3. `/Users/glow/.nsh/bin/nsh --version`
   - 结果：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib playback --no-fail-fast`
   - 退出码：`1`
   - 错误：沙箱 DNS 不可达，无法检查 `channel-rust-stable.toml.sha256`。
5. `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib playback`
   - 退出码：`1`
   - 错误：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`
6. Python 静态审计（`RossiReaderVideoPage.tsx`, `rossi_video_page_contract.ts`, 两份 `.test.tsx`）
   - 退出码：`0`
   - `RossiReaderVideoPage.tsx`: 306 行, `color_hits=[]`, `numberOfLines=False`, `svg=False`
   - `rossi_video_page_contract.ts`: 588 行, `color_hits=[]`, `numberOfLines=False`, `svg=False`
   - `RossiReaderVideoPage.test.tsx`: 182 行（仅断言文本含 `numberOfLines` / `<svg`）
   - `nsh/workbench/RossiReaderVideoPage.test.tsx`: 180 行（同上）
   - `nsh/workbench/App.tsx`: 693 行（未改动）

## 5. 缺失的真实落地证据（阻止 `VERIFIED`）

1. **`nsh 0.12.0` 测试通过证据**：当前规定路径为 `0.11.1`，宿主 `~/.nsh/bin/nsh` 沙箱权限被拒，未拿到 `RossiReaderVideoPage.test.tsx` 的通过退出码 `0`。
2. **Rust 后端单测证据**：`core/venire_state_core::playback` 与 `nsh/workbench/ext/venire-reader::playback` 在沙箱中无法运行 `cargo test`（rustup HOME / DNS 限制）。
3. **NSH-102 真实对接证据**：尚无 `RossiReaderVideoPage` 接入 `RossiReaderView` 与 `dev.venire/media` 的代码及端到端测试。
4. **双端截图与四联图证据**：无 Flutter vs NSH 视频页同尺寸同主题同状态截图、无 `nsh/migration/tools/compare_parity.py` 产出的四联图、无实测 `MAE` / `Match(<=12)`。
5. **宿主未监听提醒**：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`。

## 6. 变更 / 交接文件

- 新增（append-only）：`nsh/migration/handoffs/20270101-1056_hel-to-coordinator_v29-r239j-hel-verify-nsh-100.md`
- 源码 / 共享热点文件改动：**无**
