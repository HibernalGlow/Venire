# V29-R239A-HEL-NSH-117 Handoff

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-02 02:38
- **Task**: `NSH-117` — Rossi 漫画详情首屏布局与独立设置 (`ordinal: 116000`, `dependencies: []`, `status: In Progress`)
- **Unique Tag**: `[V29-R239A-HEL-NSH-117]`
- **Verdict**: **NOT VERIFIED**（缺真实 Flutter 基线图、缺 macOS 图形宿主截图与 MAE/Match，保留 AC #4 未勾选）

## 1. 任务卡与源码核对

- 任务卡：`backlog/tasks/nsh-117 - Rossi-漫画详情首屏布局与独立设置.md`
  - AC #1 `[x]`：普通详情在站点设置中控制全屏，保留悬浮台独立操作。
  - AC #2 `[x]`：可调整轮播区域比例、标签与开始阅读顺序，设置可恢复且与图站隔离。
  - AC #3 `[x]`：单话作品一行阅读和下载，多话保留选集与批量操作。
  - AC #4 `[ ]`：隔离宿主复核窄屏、宽屏、浅深色与键盘触屏交互。
- 已有提交（`dd4ee0e4`、`96e51978`）已落地全部源码且工作区干净：
  - `nsh/packages/venire-ui/src/components/detail/RossiDetailSettings.tsx`（68 行）：复用 `nsh-m3` `Button` / `ButtonGroup` / `ButtonGroupItem` / `Slider` / `Switch`，通过 `detailSchemeFromExpressiveColors` 复用主题 token；`cleanup` 取消未保存预览拖动，`detached` 隐藏全屏开关并保留独立重置。
  - `nsh/packages/venire-ui/src/components/detail/rossi_detail_layout.ts`（32 行）：`ROSSI_DETAIL_DEFAULTS` (`fullscreen: false, previewPercent: 28, tagsFirst: false`)，区间 `15..60`，`rossiPreviewHeight` 含缩略条预算与短窗保底。
  - `nsh/workbench/src/rossiDetailLayouts.ts`（49 行）：`detail.rossi.defaults` / `detail.rossi.sources.id_<encoded>`（`.` 转义 `%2E`），切换独立时首次复制整站配置，关闭后保留上次单源值。
  - 集成位置：`PtiloImageDetailPage.tsx`、`PtiloDetailSpatialLayout.tsx`、`PtiloComicChaptersModule.tsx`、`PtiloImageDetailPageParts.tsx`、`DesktopDetailSidebarHost.tsx`、`App.tsx`。
- 提示（未修改热点文件）：`nsh/workbench/App.tsx` 当前 **684 行**，超出 `AGENTS.md` `<=600` 行约束，建议协调者另行拆分。

## 2. 本轮新增独立验证产物

隔离目录：`nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/`
- `nsh.json`（alias `nsh-m3` -> `./nsh-m3.shim.tsx`、`nsh-m3/icons/rounded` -> `./nsh-m3-icons.shim.ts`）
- `App.tsx`
- `Nsh117RossiDetailParity.tsx`（挂载真实 `RossiDetailSettings`、`PtiloComicChaptersModule`、`rossiPreviewHeight`、`createRossiDetailLayouts` 内存 store，覆盖 1280×800 / 390×844、浅深色、单话/多话（12 话窗口化 <=8）、`detached`、独立源隔离、`tagsFirst` 顺序互换）
- `Nsh117RossiDetailParity.test.tsx`
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`（自 `rossi_reader_settings_parity/` 复制）

## 3. 执行命令与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，但 `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` / `tool call run_command` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx` (in `nsh/workbench`) | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh117RossiDetailParity.test.tsx` (沙箱无网络) | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| 同上（`RequiresNetworkAccess: true`） | `9`（手动终止） | 60s 超时：`nsh-macos-host` 报 `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `bun test nsh/workbench/Nsh93BreezeComicDetailReader.test.tsx` | `0`（shell 报 not found） | `/bin/sh: bun: command not found`（`bun` 1.4.5 不在默认 `/bin/sh` PATH） |

## 4. 截图与四联图状态

- **NSH 截图**：`nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/` 为空（未产出 PNG）。
- **Flutter 基线截图**：`nsh/migration/screenshots/flutter_latest/rossi/` 与 `nsh/migration/screenshots/rossi_latest/macos/` 均为空，无真实 Flutter Rossi 漫画详情基线。
- **四联图 (`compare_parity.py`)**：`uv 0.13.15` 可用，但因缺少双端原图，本轮未生成四联图；MAE / Match(`<=12`) 为 **N/A**。

## 5. 剩余阻塞与下一步

1. 在具备 macOS WindowServer / XPC 权限的宿主（或已设置 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的 Zeron agent session）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh117RossiDetailParity.test.tsx
   ```
2. 补采真实 Flutter Rossi 漫画详情同尺寸、同主题、同状态基线图至 `nsh/migration/screenshots/flutter_latest/rossi/`。
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 产出四联图并记录 MAE / `Match(<=12)`，确认达标后再勾选 AC #4 并标 `VERIFIED`。
4. 若需直接跑 `nsh/workbench` 测试（不走 shim），需将 `nsh` 二进制升级至 `0.12.0` 或对齐 `nsh-m3` 版本。
