# Handoff: `[V29-R239A-HEL-NSH-100]` — Rossi Reader 视频页

- **From**: `hel`
- **To**: `coordinator`
- **Date**: `2027-01-02 02:30`
- **Task**: `NSH-100` (`Rossi Reader 视频页`, ordinal `100000`, milestone `m-2`, dependencies: `NSH-93`, `NSH-74`)
- **Status**: `PARTIAL`（**未标 `VERIFIED`**，原因见下方阻塞项）
- **Marker**: `[V29-R239A-HEL-NSH-100]`

## 1. 交付文件（独立模块，未碰共享热点）

- `nsh/packages/reader-kit/src/rossi/rossi_video_page_contract.ts` (588 行)
  - 纯 TypeScript 状态机与进度同步契约，复用 NSH-74 `media_player_controls_contract.ts` 与 `media_player_mpv_ops.ts`。
  - 落实 AC #1：切走视频页自动 `pause` 并释放句柄（`handleReleased: true`）；切回恢复已同步进度（跳过已完成/近 EOF）；关闭会话释放资源；`libmpv` 不可用时降级至 `L1_NSH_VIDEO` / `L3_WEBVIEW_FALLBACK` 且保留上下页导航。
  - 拖拽 scrubbing 状态局部隔离，仅 commit 时发出 `seek` 与对应 `MpvOp`。
  - 进度同步遵循 `PROGRESS_THROTTLE_MS` (100ms) 节流。
- `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx` (306 行)
  - 独立 M3E 视频页组件，复用 `nsh-m3 0.3.3`（`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `CircularProgressIndicator`, `Icon`, `IconButton`, `Slider`）与 `nsh-m3/icons/rounded`。
  - 全部配色绑定 `useVenireExpressiveTheme()` 语义角色；零硬编码 hex/rgb/hsl/`0xFF`；零 `bg-black`/`text-white`；零 `numberOfLines`；零内联 `<svg>`。
  - 预留可选 `renderNativeVideoHost` 插槽，后续可无侵入接入 `L1` 或 `venire-media-nshm`。
- `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.test.tsx` (182 行)
- `nsh/workbench/RossiReaderVideoPage.test.tsx` (180 行，独立测试入口，未改动 `nsh/workbench/App.tsx` 或 `nsh/workbench/nsh.json`)

未修改任何共享热点文件：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/reader-kit/src/rossi/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（保持 684 行未动）、`nsh/workbench/nsh.json`、`vendor/`、`backlog/tasks/nsh-100 - Rossi-Reader-视频页.md`。

## 2. 执行过的验证命令与退出码

1. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.test.tsx`
   - 退出码：`1`
   - 输出：`error nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.test.tsx: no app around it (an App.tsx or nsh.json)`
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiReaderVideoPage.test.tsx`（cwd: `nsh/workbench`）
   - 退出码：`1`
   - 输出：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
3. `/Users/glow/.nsh/bin/nsh --version`
   - 退出码：`0`（stdout 捕获权限错误）
   - 输出：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`
4. `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /opt/homebrew/opt/rustup/bin/rustc --version`
   - 退出码：`0`（stderr 报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`）
5. Python 静态审计（检查新建 4 个文件的颜色字面量、Tailwind 硬编码黑白、`numberOfLines`、内联 `<svg>` 及行数）
   - 退出码：`0`
   - 结果：`rossi_video_page_contract.ts` (588 行, `hits={}`)，`RossiReaderVideoPage.tsx` (306 行, 零硬编码颜色，已清除注释中的两个敏感词)

## 3. 阻塞项与未完成验证（故不标 `VERIFIED`）

1. **`nsh` 版本不匹配**：项目规定命令 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `nsh-m3` 要求 `nsh 0.12.0`；沙箱内 `/Users/glow/.nsh/bin/nsh` 报 `Operation not permitted`。
2. **Rust / Cargo 沙箱离线限制**：`cargo test --manifest-path core/venire_media_core/Cargo.toml` 因沙箱 HOME `.rustup` 与 `.rustup` 权限限制未完成。
3. **`venire-media-nshm` 尚未存在**：NSH-74 盘点已确认 `nsh/workbench/ext/venire-media-nshm/` 尚未建立，真实 `libmpv` 宿主桥接未接入。
4. **缺少 Flutter / NSH 视频页同状态双端截图与四联图**：无基线截图、无真实 MAE / `Match(<=12)` 数据，严格禁止伪造指标或标 `VERIFIED`。

## 4. 建议 Coordinator 后续步骤

1. 在宿主环境用 `nsh 0.12.0` 运行：
   `nsh test --target macos --offline RossiReaderVideoPage.test.tsx`（cwd: `nsh/workbench`）
2. 在宿主环境补跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_media_core/Cargo.toml`。
3. 视需要由 coordinator 在 `nsh/packages/reader-kit/src/rossi/index.ts` 导出 `RossiReaderVideoPage` 与 `rossi_video_page_contract.ts`，并在接入 `venire-media-nshm` 后补采真实 Flutter vs NSH 四联图（`compare_parity.py`）。
