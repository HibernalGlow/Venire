# V29-R243V-HEL-VERIFY-NSH106 · NSH-106 只读静态盘点与可派发任务清单

- **任务标记**：`V29-R243V-HEL-VERIFY-NSH106`
- **任务卡**：`backlog/tasks/nsh-106 - Skwir-压缩包阅读与输入隔离.md`
  - **完整卡名**：`Skwir 双击压缩包阅读、Reader 输入隔离和侧栏入口`
  - **`ordinal`**：`106000`
  - **`dependencies`**：`[]`
  - **`priority`**：`high` | **`labels`**：`[reader, skwir, gpui]` | **`assignee`**：`['@coordinator']`
  - **当前状态**：`In Progress`（AC #1–#4 均未勾选，**不得标为 `VERIFIED`**）
- **来源 → 目标**：`hel` → `coordinator`
- **时间**：`2027-01-01T20:02:35-08:00`
- **本轮约束与磁盘**：本机 `df -h /` 实测可用 `5.8Gi`（`/dev/disk3s1s1`）；严格只读静态盘点，**未执行任何 Cargo/nsh 构建或截图采样**；未修改任何源码、任务卡或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）；未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram / Quill 会话。
- **前序交接基线**：
  - `20261230-r106_hel-fix-skwir-launch-tests.md`（迁移 `skwirReaderBridge.test.ts` 与 `readerLaunch.test.ts` 为纯 `nsh/test`）
  - `20261231-2134_reader-to-coordinator_nsh106-avif-prefetch.md`（GPUI 本地 ZIP/CBZ AVIF 视口帧预解码，CPU 基准中位 `185–199ms` / 停留 280ms 后 `0.079ms`）
  - `20270101-1040_hel-to-coordinator_v29-r239a-nsh106-skwir-archive-isolation.md`（补充 `isSkwirArchivePath` 与 4 处 `onPress` 守卫）
  - `20270101-1105_hel-to-coordinator_v29-r239n-verify-nsh106.md`（只读复核，指出双端 `dev.venire/skwir` 注册表述偏差与 AC #3 缺口）
  - `20270101-1355_hel-to-coordinator_v29-r240y-hel-feat-nsh106.md`（新增纯 Rust 切片 `skwir_archive_isolation.rs` 与 TS 镜像 `skwirArchiveIsolation.ts`）

## 1. 对照 Flutter 原版 / OpenSpec 规范 / NSH 现状逐项盘点

### 1.1 参考规范与原版源码基线
- **已迁移长期规范（`backlog/docs/specs/`）**：共 13 份（`navigation.md`、`shared-data.md`、`module-integration.md`、`backend-contracts.md`、`ptilo-reader-auto-save.md`、`design-integration.md`、`venire-design-system-tactile-expressive.md`、`motion-tier-system.md`、`reactive-action-glow.md` 等）；`openspec/` 根目录已移除。
- **Flutter 原版契约**：`flutter/modules/module_rossi/lib/src/skwir_file_view.dart`（`_type = 'dev.venire/skwir'`，事件 `ready / location / open / toggleFavorite / optionChanged / close`，命令 `setOptions / openTab`）。
- **现有截图核查**：`nsh/migration/screenshots/` 下**无 `NSH-106` 专属 Flutter / NSH 同尺寸同主题同状态原图与四联图**（仅存在历史目录 `group_nsh32_skwir_native/` 的 `describe` 构建产物），无 `compare_parity.py` 实测 `MAE` / `Match(<=12)`。

### 1.2 AC 逐项现状与关键缺口

| 验收项 | 现状结论 | 源码依据 | 关键缺口 |
| --- | --- | --- | --- |
| **AC #1** 双击 ZIP/CBZ 首帧/翻页/退出/续读，坏包重试与退出，换书不接收旧页 | **部分落地（未 GUI 验收）** | `nsh/workbench/src/skwirOpenContract.ts:24-26`、`skwirReaderBridge.ts:127-139,351-470`、`WulfperlSkwirTabView.tsx:287-360`、`PtiloReaderHost.tsx:100-240`、`hosts/venire-skwir-gpui-host/src/skwir_component.rs:26` | 1. **压缩包扩展名不一致**：`skwirOpenContract.ts:25` 仅匹配 `cbz\|zip\|cbr\|rar`，而 `skwir_component.rs:26` 支持 `zip/cbz/rar/cbr/7z/cb7/tar/lzh/lha`（`7z/cb7/tar/lzh/lha` 在 TS 回退路径会被判为 `unsupported`）。<br>2. **`WulfperlSkwirReaderPane.tsx` 丢弃多项已传 Props**：`WulfperlSkwirTabView.tsx:443-468` 传入 `source/newTagDraft/tagEditFeedback/colors/onStepBook/onTagDraftChange/onAddTag/onRemoveTag/onImageTapDetail`，但 `WulfperlSkwirReaderPane.tsx:31-58` 只消费 `request/siblings/onPageChange/onClose`，相邻书本切换（`onStepBook`）与 Reader 内标签编辑未接线。<br>3. 坏包重试在 `PtiloReaderHost.tsx` 已有错误态（`ptilo-rossi-reader-error` + `ptilo-rossi-reader-retry-btn`），但缺少真实坏包 GUI 采样。 |
| **AC #2** Reader 期间右键/长按/拖动隔离，退出恢复原浏览器 | **源码已实现（未 GUI 验收）** | `WulfperlSkwirTabView.tsx:168,546-547`（`suspended = () => !active() \|\| !!launch() \|\| readerLayerVisible()` + `pointerEvents: "none"`）、`WulfperlSkwirSections.tsx`（4 处 `onPress` 守卫）、`ext/venire-skwir-native/src/lib.rs:432-438`（`setHidden` + `setSuspended`）、`skwir_component.rs:514-519`（`render()` 返回 `None` 移除 GPUI hitbox） | 1. 缺乏隔离图形环境下真实右键菜单、长按、拖拽阻断及退出后滚动/选中恢复录屏。<br>2. 原生 AppKit（`ext/venire-skwir-native`）与同进程 GPUI 宿主（`venire-skwir-gpui-host`）均注册了 `"dev.venire/skwir"`（`skwir_component.rs:24,59-64`），而 `canMountSkwirNativeView`（`wulfperlTabViewHelpers.ts:138-151`）仅对非 macOS 后端回退；`nsh-platform-gpui` 报 `"macos"` 属于隐式放行，契约与文档需显式区分。 |
| **AC #3** Reader 无侧栏展开悬浮按钮，普通工作区顶栏可重新展开 | **缺口待闭环** | `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx:565`（仍保留 `testID="ptilo_sidebar_placeholder_expand"`）、`nsh/workbench/src/DesktopDetailSidebarHost.tsx`（未见 `readerLayerVisible` 与顶栏恢复入口直接绑定）、`nsh/workbench/src/AppWorkspacePages.tsx:218`（懒加载 `WulfperlSkwirTabView`） | 需明确核对并闭环：Reader 期间是否彻底屏蔽 `ptilo_sidebar_placeholder_expand`，以及普通工作区（含 Skwir/Rossi/Ptilo）顶栏是否统一挂载等价的「展开详情」恢复按钮。 |
| **AC #4** 双向拖动跨 760px 断点，视口跟随、会话/页码/缩放保持 | **模拟单测通过，缺 GUI 验收** | 任务卡记录 `tools/nsh/rossi_resize.test.ts` 模拟跨断点往返；`DesktopDetailSidebarHost.tsx` 已将面板测量与 Reader 启动状态分离 | 真实窗口拖动、缩放与 GPU 画面连续性尚未在隔离图形环境验收。 |

## 2. Rust Core / `nshm` 下沉边界审计（关键发现）

1. **R240Y 新增切片尚未接入 Crux `compose!` 主图（孤立模块）**：
   - `core/venire_state_core/src/domain/skwir_archive_isolation.rs` 已定义完整的 `SkwirArchiveEntryCache`、`SkwirInputIsolationState`（`Event / Effect / ViewModel` + 单调递增 `revision` + AC #3 不变量 `show_sidebar_expand_fab: false`），并被 `domain/mod.rs` 导出。
   - **但 `core/venire_state_core/src/app.rs:43-65` 的 `compose!` 清单未注册该切片**（当前仅注册 `Bubbles` .. `RossiSyncConfig` 共 20 个域），`VenireApp` 与 `venire-state-nshm` 尚无法派发其事件或投影快照。
2. **NSH 前端尚未消费 `skwirArchiveIsolation.ts`（零引用）**：
   - `WulfperlSkwirTabView.tsx`（共 593 行，符合 `<= 600` 行红线）仍仅使用本地 `SkwirReaderSessionController`（`skwirReaderBridge.ts`）与 `signal`，未导入 `nsh/workbench/src/skwirArchiveIsolation.ts`。
   - 存在「旧 TS `SkwirReaderSessionController` + 新孤立 Rust `skwir_archive_isolation.rs` + 孤立 TS `skwirArchiveIsolation.ts`」三套并行契约，后续须收敛至 **Rust Core 单一真源 → `nshm` 桥接 → 薄 TS 适配**，严禁在 TSX 再造平行业务状态。
3. **契约小差异（`skwirOpenContract.ts` vs `skwir_component.rs`）**：
   - 扩展名集合未统一（TS 缺 `7z/cb7/tar/lzh/lha`）。

## 3. 可派发任务清单（按优先级排序）

| 编号 | 目标文件 / 边界 | 改动内容 | 验收门禁 |
| --- | --- | --- | --- |
| **T1 (P0 · Rust Core + 契约)** | `core/venire_state_core/src/app.rs`、`tools/state-contracts`（由 `coordinator` 统筹或单独认领） | 将 `skwir_archive_isolation` 按 Crux 子应用规范注册到 `src/app/<field>.rs` 与 `compose!`，运行 `state-contracts` 生成与校验 | `cargo test --offline` 零回归 + `npm --prefix tools/state-contracts run check` |
| **T2 (P0 · NSH 薄接入与去重)** | `nsh/workbench/WulfperlSkwirTabView.tsx`、`nsh/workbench/src/skwirOpenContract.ts`、`skwirReaderBridge.ts` | 1. 扩展 `isSkwirArchivePath` 与 GPUI 宿主 `ARCHIVE_EXTS` 对齐（补 `7z/cb7/tar/lzh/lha`）；<br>2. 将 `WulfperlSkwirTabView` 输入隔离与侧栏状态切到 Rust Core/`nshm` 投影，收敛 `SkwirReaderSessionController` 与 `skwirArchiveIsolation.ts` 双重定义 | `bun test` + `nsh test`（需 `nsh 0.12.0` + `libonnxruntime`） |
| **T3 (P1 · Reader 功能接线)** | `nsh/workbench/src/WulfperlSkwirReaderPane.tsx` | 接线目前被丢弃的 `onStepBook`（相邻书本上下翻）与标签编辑/错误提示 props，或若已由 `PtiloReaderHost` 统一接管则清理死 props | 书本切换与坏包重试/退出单测 + 代码审查 |
| **T4 (P1 · AC #3 侧栏入口闭环)** | `nsh/workbench/src/DesktopDetailSidebarHost.tsx`、`AppWorkspacePages.tsx`、`PtiloDetailSidebarResizeHandle.tsx` | 确认并闭环：Reader 打开期间屏蔽 `ptilo_sidebar_placeholder_expand`，普通工作区顶栏提供统一「展开详情」恢复入口 | 专项单测 + 截图核验 |
| **T5 (P1 · 工具链与 `dev.venire/skwir` 契约)** | 构建环境 / `wulfperlTabViewHelpers.ts` 文档与契约测试 | 1. 统一 `build/nsh/nsh-latest` 到 `0.12.0` 并解决离线 `ort-sys` / `libonnxruntime` 链接阻塞；<br>2. 显式区分 `ext/venire-skwir-native`（AppKit dylib）与 `venire-skwir-gpui-host`（同进程 GPUI）双注册语义 | `nsh test --target macos --offline SkwirOpenContract.test.tsx` 退出码 `0` |
| **T6 (P2 · 隔离图形验收)** | 隔离图形环境 + `nsh/migration/screenshots/` | 磁盘空间恢复后补齐 AC #1–#4 真实双击、右键/长按/拖拽隔离、760px 跨断点拖动录屏，并产出 Flutter/NSH 四联对照图与 `MAE` / `Match(<=12)` | 四联图 `Match(<=12) >= 95%` 后方可讨论标为 `VERIFIED` |

## 4. 本轮未验证项与阻塞原因（如实声明）

- **磁盘告警**：本机 `/` 可用 `5.8Gi`，按本轮指令**未执行 Cargo 构建、`nsh test` 或截图采样**。
- **既有工具链阻塞（引自 R240Y）**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`（不满足 `nsh-m3` 要求的 `0.12.0`）；`~/.nsh/bin/nsh` (`0.12.0`) 离线编译卡在 `ort-sys@2.0.0-rc.12` 缺少 `libonnxruntime`。
- **截图与四联图缺失**：无 `NSH-106` 双端原图、四联对照图及 `MAE` / `Match(<=12)` 实测值。

## 5. 变更与交接文件

- 新增独立交接文件：`nsh/migration/handoffs/20270101-2002_hel-to-coordinator_v29-r243v-hel-verify-nsh106.md`
- 源码 / 任务卡 / 共享热点文件：**零修改**

任务唯一标记：`V29-R243V-HEL-VERIFY-NSH106`
