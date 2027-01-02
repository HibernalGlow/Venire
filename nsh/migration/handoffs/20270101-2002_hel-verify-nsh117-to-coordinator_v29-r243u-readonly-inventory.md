# V29-R243U-HEL-VERIFY-NSH117 只读静态盘点交接

- **From**: `hel-verify-nsh117`
- **To**: `coordinator`
- **Date**: 2027-01-01 20:02
- **Task**: `NSH-117` — Rossi 漫画详情首屏布局与独立设置（`ordinal: 116000`, `dependencies: []`, `status: In Progress`）
- **Unique Tag**: `[V29-R243U-HEL-VERIFY-NSH117]`
- **Verdict**: **NOT VERIFIED（只读静态盘点完成；按磁盘告警约束未运行 Cargo/nsh 构建或截图采样，缺真实 Flutter Rossi 基线 PNG 与双端四联图，保留 AC #4 未勾选）**

## 1. 环境与只读约束核查

- **磁盘空间实测**（`df -h / /Users/glow`）：
  - `/dev/disk3s5`：`460Gi` 总量，已用 `427Gi`，可用 **`6.1Gi`（`99%`）**。
  - 按本轮指令严格**未执行**任何 `cargo` 构建、`nsh test` 或截图采样。
- **Zeron 状态实测**（`/Users/glow/.local/zeron-cli/zeron status`）：
  - `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **NSH / `nsh-m3` 版本实测**：
  - `build/nsh/nsh-latest/bin/nsh --version`：`nsh 0.11.1 (9b9260c)`。
  - `/Users/glow/.nsh/bin/nsh --version`：`Operation not permitted`。
  - `nsh/workbench/nsh.json`：`nsh-m3` 指向 `H2Sxxa/nsh-m3` `rev: main`；`nsh/workbench/nsh.lock` 锁定 **`nsh-m3 0.4.3`**（`7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`）。
- **代码/热点变更**：严格只读，未修改任何源码、任务卡或共享热点文件。仅追加本独立交接文件。

## 2. 任务卡、AC 与最新 OpenSpec 核对

- 任务卡：`backlog/tasks/nsh-117 - Rossi-漫画详情首屏布局与独立设置.md`
  - AC #1 `[x]`：普通详情在站点设置中控制全屏，保留悬浮台独立操作。
  - AC #2 `[x]`：可调整轮播区域比例、标签与开始阅读顺序，设置可恢复且与图站隔离。
  - AC #3 `[x]`：单话作品一行阅读和下载，多话保留选集与批量操作。
  - AC #4 `[ ]`：隔离宿主复核窄屏、宽屏、浅深色与键盘触屏交互。
- 最新规范：`backlog/docs/specs/navigation.md`（`id: doc-7`）「Rossi 普通漫画详情的当前页全屏」：
  - 默认关闭、整站共用、独立源使用独立偏好、开启后占满工作区并隐藏站点标题/页面栏/主导航、保留返回和详情设置、悬浮台独立窗口模式不改写普通详情偏好。

## 3. 分层源码盘点（Rust Core / nshm 桥接 / NSH TSX）

| 层级 | 文件与源码依据 | 现状与架构边界 |
| --- | --- | --- |
| Rust Crux Core | `core/venire_state_core/src/domain/rossi_detail_layout.rs`（`mod.rs:32` 导出） | **已下沉完成**：零 UI/存储依赖。实现默认 `{ fullscreen: false, preview_percent: 28, tags_first: false }`、`clamp_preview_percent` (`15..=60`)、`rossi_preview_height`（含缩略条预算、`145px` 预留、`60px` 保底）、`rossi_source_key`（`.`→`%2E`）、`plan_set_independent`、`plan_update_layout`、`plan_reset_layout`（`detached: true` 保留 `fullscreen`）及带单调递增 `revision` 的 `RossiDetailLayoutState`（含 4 项内置单测）。 |
| 原生桥接 (`nshm`) | `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` | **已暴露 7 个查询/规划操作**：`detail_layout_resolve`、`detail_layout_clamp_percent`、`detail_layout_preview_height`、`detail_layout_source_key`、`detail_layout_set_independent`、`detail_layout_update`、`detail_layout_reset`。 |
| TS 薄适配 | `nsh/workbench/src/rossiDetailLayouts.ts` | **薄适配已落地**：优先通过 `runRossiQuery` 委托 Rust Crux，维护本地 `revision`；仅在无原生 `StateFacade` 的纯 JS/shim 环境回退最小逻辑。 |
| NSH UI 设置面板 | `nsh/packages/venire-ui/src/components/detail/RossiDetailSettings.tsx` | 复用 `nsh-m3` `Button`/`ButtonGroup`/`ButtonGroupItem`/`Slider`/`Switch`；`cleanup` 清除未保存预览拖动；`detached` 隐藏全屏开关且重置保留 `fullscreen`；写入失败展示 `role="alert"`。 |
| NSH 布局与计算 | `nsh/packages/venire-ui/src/components/detail/rossi_detail_layout.ts`、`PtiloDetailSpatialLayout.tsx:78` | 上下排列时调用 `rossiPreviewHeight(height, stripHeight(), percent)`；左右并排自适应。注意 `rossi_detail_layout.ts` 与 Rust Core 仍有一份轻量纯函数副本用于纯 JS 回退。 |
| 章节与首屏顺序 | `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx`、`PtiloImageDetailPage.tsx:420` | 单话紧凑行（`comic-download-single`）直达阅读与下载；多话按需展开，分页窗口 `windowSize = 8`，支持排序/批量下载/标记已读；`tagsFirst` 控制标签与阅读行顺序，无标签不占位。 |
| 宿主接线 | `nsh/workbench/App.tsx:160` | 实例化 `createRossiDetailLayouts(sharedStore)` 并驱动 `rossiFull`（桌面隐藏侧栏进入 `fullDetail()`，紧凑模式传入 `MobileSiteChrome` 的 `bubbleHidesDock`）。**`App.tsx` 当前实测 `711` 行**，超出 `AGENTS.md` `<=600` 行目标。 |

## 4. 对照 Flutter 原版 Rossi 源码差异

- `vendor/rossi/lib/page/comic_info/widgets/comic_inline_details_surface.dart`：
  - 原版内联详情复用 `VenireBentoDetailSurface`（双栏断点 `rossiSideDetailTabsMinWidth = 760`），`ComicInlinePreviewGallery` 为固定高度 `320`、`ComicInlineChapterBoard` 默认 `_visible = 12` 每次展开 `+24`。
  - NSH-117 按任务卡新增/调整为：上下排列可调比例（默认 `28%`，范围 `15%–60%`）、多话分页窗口 `8` 话（保留展开/收起与批量操作）。
- `vendor/rossi/lib/page/setting/global/comic_detail_setting_page.dart`：
  - 原版全局漫画详情设置包含 4 个动作显隐开关（`showLikeAction`、`showCommentAction`、`showLocalCollectAction`、`showCloudCollectAction`）。
  - 与 NSH-117 的「此漫画源单独设置 / 当前页全屏 / 轮播高度比例 / 阅读与标签顺序」属于互补能力，无冲突；后续若需对齐全局动作显隐可另开子卡。

## 5. 现有截图与四联图实盘现状

- **Flutter 原版基线**（均为空，**缺真实基线**）：
  - `nsh/migration/screenshots/flutter_latest/rossi/`：`0` 个文件
  - `nsh/migration/screenshots/rossi_latest/macos/`：`0` 个文件
- **NSH 已有产物**（历史 R240W 实采，本轮只读未重跑）：
  - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/`（共 5 张）：
    - `desktop_wide_dark_1280x800.png` (294046 bytes)
    - `desktop_wide_dark_tags_first_1280x800.png` (298033 bytes)
    - `desktop_wide_light_single_detached_1280x800.png` (280140 bytes)
    - `mobile_narrow_dark_390x844.png` (202145 bytes)
    - `mobile_narrow_light_390x844.png` (131523 bytes)
  - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/compare/`（共 1 张）：
    - `nsh_state_diff_read_vs_tags_1280x800.png` (664556 bytes，**NSH 内部状态差异图**，非 Flutter-vs-NSH 对照)

## 6. 风险缺口与可派发任务清单

1. **【P0 · 环境阻塞 · 协调者】磁盘清理与空间恢复**：当前 `/System/Volumes/Data` 仅剩 **`6.1Gi`（`99%`）**，低于安全构建水位；需先清理旧 target/缓存后再恢复构建与截图验证。
2. **【P0 · 版本基线 · 协调者】统一 `nsh` 与 `nsh-m3` 版本**：决策将 `build/nsh/nsh-latest/bin/nsh` 升级至 `0.12.0`（匹配当前 `nsh-m3 0.4.3`）或回退 `nsh/workbench/nsh.json` + `nsh.lock` 至 `nsh-m3 0.3.3`，消除 `nsh/workbench` 直接跑 `nsh test` 的版本不匹配错误（涉及共享热点）。
3. **【P1 · 视觉基线】补采 Flutter Rossi 漫画详情真实基线图**：在桌面 `1280×800` 与窄屏 `390×844`、浅/深色、单话/多话状态采集真实 Flutter PNG 至 `nsh/migration/screenshots/flutter_latest/rossi/`，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成 Flutter-vs-NSH 四联图，实测 MAE 与 `Match(<=12) >= 95%` 后方可勾选 AC #4 与标 `VERIFIED`。
4. **【P1 · 代码治理】`nsh/workbench/App.tsx` 瘦身**：当前 **`711` 行**，超出 `AGENTS.md` `<= 600` 行目标，建议在独立重构卡中拆分（涉及共享热点）。
5. **【P2 · 边界收敛】`PtiloDetailSpatialLayout.tsx` 与 `PtiloComicChaptersModule.tsx` 轻微下沉核查**：评估 `PtiloComicChaptersModule.tsx` 的排序/分页窗口（`windowSize = 8`）与 `resumeTarget` 推导是否进一步收敛复用 `core/venire_state_core/src/domain/rossi_reader_session.rs` 的 `resolve_quick_read`，减少 TSX 重复计算。
6. **【P2 · 独立子卡评估】原版 `ComicDetailSettingPage` 4 项动作显隐开关**：确认是否需要在 `RossiDetailSettings` 或全局设置中补齐 `showLikeAction` / `showCommentAction` / `showLocalCollectAction` / `showCloudCollectAction`。
7. **【P2 · Shim 修复】浅色 shim 首帧主题读取**：在 `r239a_hel_nsh117_rossi_detail/nsh-m3.shim.tsx` 中将主题色读取改为响应式函数，避免独立截图 shim 在浅色切换首帧文字偏淡（仅影响 shim 验证，不影响真实 `nsh-m3` 宿主）。
