---
id: 20261229-r78_hel-nsh73-ugoira-slice
from: helium
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-29 06:55
---

## 摘要

承接 `20261229-r72_hel-nsh73-75-audit.md`，已完成 `NSH-73`（Ugoira Player 与 AI Compare Viewer）在 `vendor/ptilo`、`core/ptilo_rust`、`flutter/packages/venire_media_ai` 与 `nsh/` 的只读深度核对，并拆出可直接派发的 **Neon 核心切片（N1–N3）** 与 **Helium 单测切片（H1–H3）**。**重要新增发现（修正 r72）**：`core/ptilo_rust/crates/ptilo-engine` **已完整实现并注册 5 个 Ugoira JSON-RPC 端点**（`illustration.ugoira_metadata`、`illustration.ugoira_to_gif`、`illustration.ugoira_resolve_gif`、`illustration.ugoira_frames`、`ugoira.cache_get`），且 `ugoira_resolve_gif` 返回本地 `gifPath` 与帧时间表元数据（**已实现零帧像素 JSON 序列化**）；因此 `Neon` 无需重写 Rust 解包/编码引擎，只需在 `venire-ptilo-native` 补薄 `nshm` Facade 并完成 TSX 播放器/手势对比器接线。本次纯只读核对 + 写入 handoff，未改业务代码、未碰 `vendor/` / `App.tsx` / 共享热点文件，未执行 `git commit`。

## 实测与验收证据

- `AGENTS.md` / 约束检查：
  - `nsh/workbench/App.tsx` 行数：`437` 行（符合 `<= 600` 行红线）。
  - `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/detail/index.ts`、`nsh/migration/ledger/`：均未修改。
  - `git commit`：未执行。
- Zeron CLI 连接检查：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- 4-Panel Parity / Motion Keyframe Filmstrip：`N/A`（本次为只读核对与切片拆分）。
- 测试命令与结果：未执行构建或单测（待 Neon/Helium 切片合入后由宿主复跑 `nsh check --offline` 与对应 `.test.tsx`）。

## 一、实现现状核对（精确文件路径与导出）

### 1. Rust 后端（`core/ptilo_rust/crates/ptilo-engine/src/`）

| 文件 | 已有导出 / 已注册 RPC | 状态与备注 |
| --- | --- | --- |
| `core/ptilo_rust/crates/ptilo-engine/src/ugoira.rs`（168 行） | `UgoiraError`, `UgoiraExtractedFrame`, `unpack_ugoira_zip`, `encode_frames_to_gif`, `ugoira_zip_to_gif`（已在 `lib.rs:68,77` re-export） | 纯 Rust 完备，无 C/FFmpeg 依赖 |
| `core/ptilo_rust/crates/ptilo-engine/src/service.rs:605` | `illustration.ugoira_metadata` | 返回映射后的 `UgoiraMetadata`（含 `zipUrl` / `frames`） |
| `core/ptilo_rust/crates/ptilo-engine/src/service/media_and_tools.rs:168` | `illustration.ugoira_to_gif` | 入参 `{ zipPath, outputGifPath, frames }`，返回 `{ outputGifPath, sizeBytes }` |
| `core/ptilo_rust/crates/ptilo-engine/src/service/media_and_tools.rs:208` | `illustration.ugoira_resolve_gif` | 优先查共享资产与 `ptilo_ugoira_gif_cache`，原子写盘并调 `ugoira.cache_put`，返回 `{ illustId, gifPath, frameCount, totalDurationMs, frames, sizeBytes, cached }` |
| `core/ptilo_rust/crates/ptilo-engine/src/p1_domains.rs:149,926` | `illustration.ugoira_frames` | 计算帧时间表 `{ frameCount, totalDurationMs, frames: [{ index, file, delayMs, startMs }] }`（delay 钳位 `10..5000ms`） |
| `core/ptilo_rust/crates/ptilo-engine/src/local_store.rs:75-77` | `ugoira.cache_get` / `ugoira.cache_put` | SQLite 缓存索引（见 `lib.rs:1402-1425` 已有单测） |

### 2. NSH 原生桥接（`nsh/workbench/ext/venire-ptilo-native/src/`）

- 现有文件：`lib.rs`（注册 `PtiloBackend`、`PtiloSearchFacade`、`PtiloArtworkFacade`、`PtiloDownloadFacade`、`PtiloSystemFacade`）与 `facades.rs`（复用 `dispatch_facade_async` / `normalize_rpc_envelope` / `validate_positive_int` / `validate_non_empty_str`）。
- 缺口：**未暴露任何 `ugoira_*` Facade 方法**。

### 3. Dart 原版参考（`vendor/ptilo/flutter/lib/features/detail/`）

- `ptilo_detail_ugoira_player.dart`（`ptiloDetailPreview`, `PtiloDetailUgoiraPlayer`）：
  - 调用 `PtiloUgoiraGifCoordinator.instance.resolveToLocalGifPath(client, illustId)`。
  - `TickerMode.of(context)` 控制不可见自动暂停。
  - 帧失败时调 `invalidateGifPath(illustId)` 并显示重试按钮（复位 `_failed = false, _playing = true, _speed = 1`）。
  - `dispose()` 取消 `_timer`、释放 `_codec` 与当前 `_frame`。
  - 根据 `ptiloUgoiraOverlay(settingsStore)` 决定 `overlay`（叠于画内）或 `below`（置于下方）。
- `ptilo_context_menu_and_ugoira.dart`（`PtiloUgoiraControlsOverlay`）：包装 `AnimationProgressBar`，支持播放/暂停、进度条 seek、倍速切换（`0.5 / 1.0 / 1.5 / 2.0`）。
- `ptilo_ugoira_settings.dart`（`ptiloUgoiraOverlayKey`, `ptiloUgoiraOverlay`, `PtiloUgoiraSettings`）：控制进度条位置 `below`/`inside`。
- `ptilo_ai_compare_viewer.dart`（`showPtiloAiCompareDialog`, `PtiloAiCompareViewer`）：
  - `GestureDetector.onHorizontalDragUpdate` 更新 `_splitFraction`（钳位 `0.05..0.95`）。
  - 底层全图渲染 `enhancedUrl`，顶层用 `ClipRect` + `_HorizontalSplitClipper(_splitFraction)` 渲染 `originalUrl`。
  - 中间 3px 分割线 + 36px 圆形拖拽手柄 + `25% / 50% / 75%` `ConnectedButtonGroup`。
- 现有 Dart 测试：`vendor/ptilo/flutter/test/artwork-detail/ptilo_detail_ugoira_playback_test.dart`、`vendor/ptilo/flutter/test/media-reader/ptilo_reader_ugoira_source_guard_test.dart`。
- `flutter/packages/venire_media_ai/lib/`：仅有 Dart 侧文件（`venire_media_ai.dart`、`shaft_runtime.dart`、`shaft_runner.dart`、`shaft_model_catalog.dart`、`manga_colorizer_store.dart`、`manga_colorizer_catalog.dart`），NSH 侧尚无对应 TS 类型契约。

### 4. NSH 侧现有组件（`nsh/packages/venire-ui/src/components/detail/`）

| 文件 | 现有导出签名 | 实现现状 / 缺口 |
| --- | --- | --- |
| `ptilo_detail_ugoira_player.tsx`（174 行） | `PtiloDetailUgoiraPlayerProps`, `PtiloDetailUgoiraPlayerLayout`, `Tree_ptiloDetailPreview`, `Tree__PtiloDetailUgoiraPlayerState_build`, `Tree__PtiloDetailUgoiraPlayerState__layout` | 静态骨架（~30%）：有播放/暂停、倍速 `[0.5,1,1.5,2]`、帧文本、loading/failed/retry；**未接入 `PtiloUgoiraControlsOverlay`、未接 `ugoira_resolve_gif` 真实帧渲染、无定时器推进/单帧步进、无不可见暂停与 dispose 清理**；未从 `detail/index.ts` 导出 |
| `ptilo_context_menu_and_ugoira.tsx`（289 行） | `PtiloUgoiraControlsOverlayProps`, `PtiloUgoiraControlsOverlay`, `Tree__PtiloUgoiraControlsOverlayState_build`（另含右键菜单组件） | 已有可用控制栏，含 `stepFrame(-1/+1)`、`cycleSpeed`、`togglePlay` |
| `ptilo_ugoira_settings.tsx`（105 行） | `ptiloUgoiraOverlayKey`, `PtiloUgoiraSettingsProps`, `PtiloUgoiraSettings`, `Tree_PtiloUgoiraSettings_build` | 已有可用设置卡（已被 `ptilo_detail_live_settings_sheet.tsx:202` 引用） |
| `ptilo_ai_compare_viewer.tsx`（222 行） | `PtiloAiCompareViewerProps`, `CompareBadge`, `PtiloAiCompareViewer`, `Tree_showPtiloAiCompareDialog`, `Tree__PtiloAiCompareViewerState_build`, `Tree__CompareBadge_build` | 静态分屏骨架（~25%）：仅 `[0.25, 0.5, 0.75]` 预设按钮切换 flex 比例并显示 URL 文本占位；**无真实双图绘制、无横向拖拽分界线/手柄、无 `ClipRect` 裁切、无快捷键复位与比例持久化**；未从 `detail/index.ts` 导出 |
| `detail/index.ts` | 未导出上述 4 个文件 | 需通过 `coordinator` 统一合入导出（本次不改热点文件） |

---

## 二、可派发切片清单

### A. Neon 核心切片（待 Neon 额度 00:57 重置后派发）

#### 切片 N1：`venire-ptilo-native` 薄 `nshm` Ugoira Facade
- **目标文件**：
  - `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（新增 `PtiloUgoiraFacade` 与参数校验/测试）
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（在 `native()` 注册 `registry.module::<facades::PtiloUgoiraFacade>();`）
- **精确导出签名**：
  ```rust
  #[module]
  pub struct PtiloUgoiraFacade;

  #[module]
  impl PtiloUgoiraFacade {
      /// illustration.ugoira_metadata
      pub async fn ugoira_metadata(illust_id: f64) -> String;
      /// illustration.ugoira_resolve_gif (返回 gifPath + frameCount + totalDurationMs + frames，零像素数组)
      pub async fn ugoira_resolve_gif(illust_id: f64, cache_dir: String) -> String;
      /// illustration.ugoira_frames (frames_json 为 JSON 数组字符串)
      pub async fn ugoira_frames(frames_json: String) -> String;
      /// illustration.ugoira_to_gif
      pub async fn ugoira_to_gif(zip_path: String, output_gif_path: String, frames_json: String) -> String;
      /// ugoira.cache_get
      pub async fn ugoira_cache_get(illust_id: f64) -> String;
  }
  ```
- **约束与验收**：
  - 复用 `validate_positive_int` / `validate_non_empty_str` / `dispatch_facade_async`；严禁把图像像素 bytes 序列化进 JSON。
  - 在 `facades.rs` 补参数校验与 `normalize_rpc_envelope` 单测。

#### 切片 N2：`PtiloDetailUgoiraPlayer` 真实播放、不可见暂停与控制栏收口
- **目标文件**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`（<= 450 行）
  - 可选：`nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`（仅当详情页挂载 `ugoira` 媒体槽位时最小接线，不动 `App.tsx`）
- **精确导出签名（保留兼容别名）**：
  ```ts
  export interface PtiloDetailUgoiraPlayerProps {
    readonly illustId?: number;
    readonly gifPath?: string | null;
    readonly frames?: readonly { readonly file: string; readonly delayMs: number }[];
    readonly frameCount?: number;
    readonly initialFrame?: number;
    readonly initialPlaying?: boolean;
    readonly initialSpeed?: number;
    readonly overlay?: boolean;
    readonly visible?: () => boolean;
    readonly loading?: boolean;
    readonly failed?: boolean;
    readonly fallback?: unknown;
    readonly onResolveGif?: (illustId: number) => Promise<{ gifPath: string; frameCount?: number; frames?: readonly { file: string; delayMs: number }[] } | null>;
    readonly onPlayingChanged?: (playing: boolean) => void;
    readonly onFrameChanged?: (frame: number) => void;
    readonly onSpeedChanged?: (speed: number) => void;
    readonly onRetry?: () => void;
    readonly onDispose?: () => void;
  }
  export function clampUgoiraFrame(index: number, frameCount: number): number;
  export function computeUgoiraFrameDelayMs(rawDelayMs: number, speed: number): number;
  export function PtiloDetailUgoiraPlayerLayout(props: PtiloDetailUgoiraPlayerProps): JSX.Element;
  // 保留 Tree_ptiloDetailPreview / Tree__PtiloDetailUgoiraPlayerState_build / Tree__PtiloDetailUgoiraPlayerState__layout
  ```
- **要点**：
  - 统一复用 `PtiloUgoiraControlsOverlay`（不再在 `ptilo_detail_ugoira_player.tsx` 里手写重复控制条）。
  - `visible?.() === false` 时自动暂停推进；组件销毁时清理 timer 并触发 `onDispose`。
  - 失败态点击重试复位 `failed = false, playing = true, speed = 1`。

#### 切片 N3：`PtiloAiCompareViewer` 60 FPS 手势分屏对比与真实双图裁切
- **目标文件**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`（<= 450 行）
- **精确导出签名（保留兼容别名）**：
  ```ts
  export const AI_COMPARE_SPLIT_MIN = 0.05;
  export const AI_COMPARE_SPLIT_MAX = 0.95;
  export const AI_COMPARE_SPLIT_DEFAULT = 0.5;
  export function clampAiCompareSplit(fraction: number): number;
  export function computeAiCompareSplitFromDrag(startX: number, deltaX: number, width: number): number;

  export interface PtiloAiCompareViewerProps {
    readonly title?: string;
    readonly originalUrl?: string;
    readonly enhancedUrl?: string;
    readonly initialSplit?: number;
    readonly persistedSplit?: number;
    readonly taskLabel?: string; // 预留 venire_media_ai 结果标签（如 "2x Upscale" / "Colorize"）
    readonly onSplitChanged?: (fraction: number) => void;
    readonly onPersistSplit?: (fraction: number) => void;
    readonly onReset?: () => void;
    readonly onClose?: () => void;
  }
  export function CompareBadge(props: { readonly label: string }): JSX.Element;
  export function PtiloAiCompareViewer(props: PtiloAiCompareViewerProps): JSX.Element;
  // 保留 Tree_showPtiloAiCompareDialog / Tree__PtiloAiCompareViewerState_build / Tree__CompareBadge_build
  ```
- **要点**：
  - 使用 NSH 原生水平拖拽手势与裁切容器叠加双层真实图片（底层增强图、顶层左侧裁剪原图），中间 3px 分割线 + 36px 拖拽手柄。
  - 拖动全在 UI 线程更新本地 signal（零逐帧 RPC）；仅松手/快捷预设/复位时回调 `onPersistSplit`。
  - 支持双击/按钮复位到 `0.5`，深浅主题全部走 `useVenireExpressiveTheme()` 动态色令牌，禁止硬编码 `#RRGGBB`。

---

### B. Helium 单测切片（可用 Helium 直接并行编写，无需等 Neon）

#### 切片 H1：`PtiloDetailUgoiraPlayer.test.tsx`
- **新增文件**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx`
- **覆盖点**：
  1. `clampUgoiraFrame` 边界（负数、越界、`frameCount <= 0`）。
  2. `computeUgoiraFrameDelayMs` 在 `[0.5, 1, 1.5, 2]` 倍速与 `0 / NaN` 延迟下的计算。
  3. `PtiloUgoiraControlsOverlay` 的 `togglePlay`、`stepFrame(-1/+1)` 边界钳位、`cycleSpeed` 循环。
  4. `PtiloUgoiraSettings` 在 `below`/`inside` 切换与 `ptiloUgoiraOverlayKey` 常量校验。
  5. 主题与零硬编码 hex 检查（对齐 `PtiloDetailDynamicColor.test.tsx` 风格）。

#### 切片 H2：`PtiloAiCompareViewer.test.tsx`
- **新增文件**：`nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx`
- **覆盖点**：
  1. `clampAiCompareSplit`（`< 0.05` 钳位 `0.05`、`> 0.95` 钳位 `0.95`、`NaN`/`Infinity` 回退 `0.5`）。
  2. `computeAiCompareSplitFromDrag`（正常拖移、宽度 `<= 0` 安全回退、左右越界钳位）。
  3. `CompareBadge`、`PtiloAiCompareViewer`、`Tree_*` 别名函数导出与零硬编码 hex 检查。
  4. 预设比例 `[0.25, 0.5, 0.75]` 与 `onSplitChanged` / `onClose` 契约检查。

#### 切片 H3：待 `coordinator` 统一合入的导出清单（`shared-file-request`）
- **不要由分组直接编辑** `nsh/packages/venire-ui/src/components/detail/index.ts` 或 `nsh/packages/venire-ui/src/index.ts`，待 N2/N3 完成后由 `coordinator` 合入：
  ```ts
  // nsh/packages/venire-ui/src/components/detail/index.ts
  export {
    PtiloDetailUgoiraPlayerLayout,
    clampUgoiraFrame,
    computeUgoiraFrameDelayMs,
    type PtiloDetailUgoiraPlayerProps,
  } from "./ptilo_detail_ugoira_player";
  export {
    PtiloUgoiraControlsOverlay,
    type PtiloUgoiraControlsOverlayProps,
  } from "./ptilo_context_menu_and_ugoira";
  export {
    PtiloUgoiraSettings,
    ptiloUgoiraOverlayKey,
    type PtiloUgoiraSettingsProps,
  } from "./ptilo_ugoira_settings";
  export {
    AI_COMPARE_SPLIT_DEFAULT,
    AI_COMPARE_SPLIT_MAX,
    AI_COMPARE_SPLIT_MIN,
    CompareBadge,
    PtiloAiCompareViewer,
    clampAiCompareSplit,
    computeAiCompareSplitFromDrag,
    type PtiloAiCompareViewerProps,
  } from "./ptilo_ai_compare_viewer";
  ```

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r78_hel-nsh73-ugoira-slice.md`（纯只读核对与切片 handoff，未改动业务代码与共享热点文件）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] `coordinator`：按 N1 → N2/N3（Neon，00:57 重置后）与 H1/H2（Helium，可立即启动）顺序派发，并在 N2/N3 完成后统一合入 H3 导出清单至 `detail/index.ts` / `venire-ui/src/index.ts`。
- [ ] 勘误 `NSH-73` 任务卡：注明 `ptilo-engine` 已具备 5 个 Ugoira RPC（无需重写解包/编码引擎）且 NSH 侧已有初版静态 TSX 骨架。
- [ ] 宿主复跑项：`cargo test -p venire-ptilo-native`、`nsh check --offline`、`PtiloDetailUgoiraPlayer.test.tsx`、`PtiloAiCompareViewer.test.tsx`（及真机/桌面 4-Panel Parity 与 Motion Filmstrip）。
