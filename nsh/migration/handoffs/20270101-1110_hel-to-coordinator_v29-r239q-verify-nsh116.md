---
id: 20270101-1110_hel-to-coordinator_v29-r239q-verify-nsh116
from: hel-verify-nsh116
to: coordinator
task: NSH-116
tag: V29-R239Q-HEL-VERIFY-NSH-116
type: handoff
status: open
created: 2027-01-01 11:10
---

# NSH-116 只读复核报告（防返工）：下载中心与作品详情下载

- **任务标记**：`V29-R239Q-HEL-VERIFY-NSH-116`
- **任务卡**：`backlog/tasks/nsh-116 - 下载中心与作品详情下载.md`（status: `In Progress`，依赖：`[NSH-48, NSH-96, NSH-112]`）
- **复核结论**：**PARTIAL（不得标为 `VERIFIED`）** —— 下载中心入口、作品详情下载动作与 Core 下载队列域消费边界均为**真实实现（非占位）**，且 Bun 契约/控件结构测试全绿；但 `nsh test --target macos --offline` 因版本不匹配（`0.11.1` vs `nsh-core` 需要 `0.12.0`）失败，Cargo 复跑受沙箱拦截，且缺失本轮隔离环境 NSH 截图与四联图 MAE/Match(<=12) 实测证据。
- **源码改动**：**无**（本轮严格只读，未修改任何源码、未触碰共享热点文件、未触碰 `vendor/`、未重启应用、未触碰 Telegram / 远程浏览器 / Quill 会话）。

## 1. 真实 UI 落地与非占位核对

### 1.1 下载中心入口与渲染链
- **路由入口**：`nsh/workbench/src/AppWorkspacePages.tsx:449`（`selectedNav() === "downloads"`）真实挂载 `<DownloadWorkspace host={props} openReader={launch => reader.set(launch)} />`。
- **宿主编排**：`nsh/workbench/src/DownloadWorkspace.tsx` 接入 `PtiloDownloadCenter`（`nsh/packages/venire-ui/src/components/downloads/PtiloDownloadCenter.tsx`），提供：
  - 全部站点 / 当前站点 / Rossi 漫画筛选、`all/active/completed/failed/history` 分页标签、时间正倒序与本地日期时间线（`PtiloTimelineFeed` + `downloadTimeline`）、瀑布流/单列切换（`PtiloMasonryGrid`）；
  - 目录/迁移/路径模板（`PtiloDownloadPathPlannerCardAdapter`）与小说合并导出（`DownloadNovelExport`）按需展开；
  - 桌面端文件操作（`revealPath` / `Clipboard.writeText` / `trashTarget` + `moveToTrash` 校验）与活动任务 `1100ms` 轮询、空闲停表（`if (result.running > 0) schedule(1100)`）。
- **结论**：非占位，UI 与交互闭环真实落地。

### 1.2 作品详情下载动作与反馈链
- **Pixiv / 多附件原图下载**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx:352` 将 `onDownload` 绑定至 `props.inspector?.canDownload() ? props.inspector.downloadOriginal : undefined`；`nsh/workbench/src/ptilo/imageDetail.ts:348` 通过 `artworkRequest(work)` 校验后调用 `detailActions.run("download", work, false, client.download)`。
- **漫画章节批量下载**：`DesktopDetailSidebarHost.tsx` 通过 `batchDownloadChapters` 调用 `downloadRequest({ op: "chapters", selected: chapterIds, ... })`，成功后触发 `maybeAutoBookmarkRossiDownload` 并在部分失败时抛出错误提示。
- **UI 层接线**：`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（`:111`、`:482`、`:517`、`:672`、`:692`）将 `downloadAction` 与 `onBatchDownloadChapters` 传入子面板，`PtiloImageDetailPageParts.tsx`（`:335`、`:544`）真实渲染 `DetailDownloadButton`；反馈组件 `ptilo_detail_download_feedback.tsx` 覆盖 `queued`/`running`/`downloading`/`completed`/`failed`/`cancelled` 全状态与定位文件/重试动作。
- **结论**：非占位，详情页下载与漫画选章下载均为真实桥接实现。

### 1.3 Core 下载队列域消费边界
- **桥接入口**：`nsh/workbench/src/downloadClient.ts` 统一经 `PtiloDownloadFacade.centerRequest(JSON.stringify(request))` 请求原生层，并用 `decodeReply("download." + request.op, raw)` 解码；变更类操作（`submit`、`submitNovel`、`chapters`、`exportNovels`、`retry`）通过 `SharedDownloadSiteRegistry.instance.notifyQueueUpdated()` 唤醒已挂载视图。
- **Core 域模型**：`core/venire_state_core/src/domain/download/center.rs`（与 `novels.rs`）作为只读投影层（`PAGE = 24`）负责：
  - 来源作用域过滤（`in_scope`，含 `rossi` 共享归属判断 `rossi_owned`）；
  - 批量命令目标计算（`command_targets` 保护 Rossi 归档不被 `clearCompleted` 误删）；
  - 跨来源时间排序先于分页（`cross_source_chronology_precedes_paging_and_keeps_undated_last`），未知时间排在末尾；
  - 敏感/冗余字段剥离（移除 `mediaReferer`、`tags`）及 `sharedRossi` / `canRedownload` 标记；
  - 历史过滤总数与最老分页镜像窗口（`oldest_history_window`）。
- **契约核对**：前端 `centerContract.ts` 与 Core `center.rs` 字段语义一致，无在 UI 侧复制全量队列状态的情况。

## 2. 实测验证命令与退出码

| 命令 | 退出码 | 实测结果 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test tools/nsh/download_center.test.ts tools/nsh/download_controls.test.ts` | `0` | **13 pass, 0 fail, 78 expect() calls**（28.85s）：覆盖调色板联动、详情原图/多附件提交（不泄采样图与 cookies）、Rossi 独立队列、错误透传、本地阅读器哈希文件校验、空闲静默与唤醒、时间线本地日期分组、10k 章节虚拟化选章与跨窗提交。 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version && .../nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx` | `1` | `nsh 0.11.1 (9b9260c)`；报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib domain::download` | `1` | 沙箱拦截：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（未指定 `RUSTUP_HOME` 时则尝试联网同步 stable 渠道并因 DNS 解析失败退出 `1`）。 |
| `wc -l nsh/workbench/App.tsx` | `0` | 当前 **701 行**（既有超限，超出 `AGENTS.md` `<=600` 行约束；本轮未修改）。 |

## 3. 缺失的真实落地证据与回退路径

1. **缺失：`nsh test --target macos --offline` 真实通过记录**
   - 阻塞：当前 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `nsh-m3` 依赖的 `nsh-core` 要求 `nsh 0.12.0`。
   - 补证路径：在具备 `nsh 0.12.0` 的环境重新执行 `PtiloMeDownloadQueue.test.tsx`、`DownloadStoragePanel.test.tsx` 与 `DownloadsShellRealParity.test.tsx`。
2. **缺失：本轮 Core Rust 单测与桥接实测复跑**
   - 阻塞：受限沙箱无法正常使用宿主机 `/Users/glow/.rustup`，且 Zeron IPC `127.0.0.1:27654` 未监听。
   - 补证路径：启用 Zeron IPC 后或通过非沙箱终端复跑 `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::download`（显式 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
3. **缺失：四联图（Flutter / NSH / 50% 叠图 / 4× 差异）与 MAE / Match(<=12)**
   - 现状：Flutter 基线已存在（`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/downloads-*.png`）；旧版 `group_downloads_shell_real/nsh/` 仅有 2026-12-30 的 `downloads_shell_{dark,light}{,_template}.png`，且 `group_downloads_shell_real/compare/` **为空**。
   - 补证路径：在隔离环境启动 NSH 渲染最新 `PtiloDownloadCenter`（桌面与窄屏、明暗主题、时间线与空状态），使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>` 生成四联图并记录 MAE 与 `Match(<=12)`（门禁 `>=95%`）。
4. **既有功能边界/回退路径（来自任务卡与代码核对）**
   - 离线/后端不可用时：`downloadClient.ts` 显式抛出 `downloads.unavailable`，UI 展示错误条与重试按钮，不静默返回假数据。
   - `App.tsx` 当前 701 行（非 NSH-116 引起），后续由 `coordinator` 或对应架构卡收敛至 `<=600` 行。
   - 任务卡记录的未接通项：Android SAF 选树授权、桌面文件向外拖出、跨客户端异常退出后运行任务自动重置，仍待后续迭代验收。
