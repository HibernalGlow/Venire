# Handoff: V29-R75-NEON-NSH70A-TILE-PLANNER — 8K 视口局部裁剪、合并调度与 GPU 纹理防串色纯函数规划模块

- **Task**: `NSH-70` (Track A / Wave 2 Pure-Function Foundation, Neon Tier)
- **Dispatch ID**: `V29-R75-NEON-NSH70A-TILE-PLANNER`
- **Date**: `2026-12-29`
- **Status**: `UNIT_TESTED_PENDING_HOST_CHECK`（新增独立纯函数模块与 Bun 单测 18/18 全绿；未修改已有 `RossiReader*.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `App.tsx`；未执行 `git commit`；因 `~/.nsh/bin/nsh` 受沙箱拦截，待宿主复跑 `nsh check --offline` 与后续 Wave 2/3 实机视觉核验，故严格不标 `VERIFIED`）
- **Predecessor**: `nsh/migration/handoffs/20261229-r72_neon-nsh70a-rosier.md`
- **Upstream Read-Only Reference**: `vendor/rossi/vendor/rosier` (`v0.23.0`, `src/{pane.rs,ui.rs,ui_split.rs,resize.rs}`)

---

## 1. 自主验证与命令证据（Commands, Exit Codes & Results）

> 遵守 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`：已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（及回传队列目录 `/Users/glow/.local/state/gemini-nsh-dispatch`）。

| # | 命令 | 退出码 | 结果 / 证据 |
|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`, `Edge: https://edge.zeron.sh`, `Mode: synced`, `Auth: signed in`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts` | `0` | `18 pass, 0 fail, 256 expect() calls`（`bun test v1.4.5`） |
| 3 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts` | `0` | `31 pass, 0 fail, 324 expect() calls`（与既有契约单测联合通过） |
| 4 | `wc -l nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts nsh/workbench/App.tsx && git status --short -- nsh/packages/reader-kit/src/rossi/ vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx` | `0` | `rossi_tile_crop_planner.ts = 749` 行（`<= 1000`），`rossi_tile_crop_planner.test.ts = 588` 行（`<= 1000`），`App.tsx = 437` 行（`<= 600`）；共享热点与已有 `RossiReader*.tsx` / `vendor/` 零改动（`vendor/ptilo`、`vendor/rossi` 状态为预存工作区状态） |
| 5 | `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0`（子命令被拒） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh` 执行，待宿主复跑 `nsh check --offline`） |

---

## 2. 本轮新增产出

| 文件 | 行数 | 职责 |
|---|---|---|
| `nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts` | `749` | 零 DOM/NSH/FRB 依赖的纯函数模块，1:1 承接 `r72` 与 Rosier `v0.23.0` 全部 8K 视口局部裁剪、合并调度、纹理防串色与声明式分层 `<Image>` 规划算法 |
| `nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts` | `588` | 18 个 Bun 单测（256 条 `expect()` 断言），完整覆盖 `NSH-70` AC #1–#4 数值、并发合并、代际取消、防串色三道防线与 `crisp`/`enlarged` 正交不变式 |

---

## 3. 核心算法与 `NSH-70` AC #1–#4 映射

### 3.1 AC #1 — 8K 分级高清解码与视口局部裁剪
- **平台预算 (`getPlatformTierBudget`)**：Desktop `WHOLE_MAX = 8192` / `EARLY_LONG = 1920` / `FULL_RES_MAX_PIXELS = 250_000_000` (~1 GiB)；Mobile `WHOLE_MAX = 4096` / `EARLY_LONG = 1440` / `FULL_RES_MAX_PIXELS = 64_000_000` (~256 MiB)，支持按 GPU `max_texture_dimension_2d` 自动下调。
- **全分辨率封顶 (`computeFullResLong`)**：精确对齐 `pane.rs:1549–1557`（`40000×20000` 800MP 封顶至 `22360–22361`；`20000×20000` 移动端 64MP 封顶至 `8000`）。
- **迟滞与单调保护 (`shouldRequestSharper` / `shouldAcceptSharperArrival`)**：严格执行 `need > decodedLong + floor(decodedLong / 4)`（>25% 迟滞）与 `arrivedGeneration === currentGeneration && arrivedNeed >= currentDecodedLong`（防回退）。
- **视口裁剪与像素检视 (`wantsDetailCrop` / `isEnlargedForNearest` / `computeVisiblePart`)**：精确对齐 `pane.rs:1423–1482`（`1.05×` 细节触发阈值、`2.0×` `NEAREST_FROM` 切 `ResizeAlg::Nearest`、单帧静图守卫、归一化 `[n0,n1,n2,n3]` 与 `sourceCropRect` 输出）。

### 3.2 AC #2 — `detail_busy` / `detail_again` 单槽合并调度与代际取消
- **纯状态机 (`createTileCropSchedulerState` / `beginPageGeneration` / `scheduleViewportCropUpdate` / `completeFullResLoad` / `completeDetailCrop`)**：
  - 单测注入 50 次连续视口变更验证在途裁剪数恒 `<= 1`，完成后自动凭 `detail_again` 补跑第 50 次最终视口；
  - `beginPageGeneration` 递增 `generation` 并清空在途状态，迟到的旧代际 `full_res` 与 `detail` 回包 100% 拒绝（`accepted: false`）。

### 3.3 AC #3 — 声明式分层 `<Image>` 合成与零 `<Canvas>` 主图
- **`planRossiTileComposite`**：输出自底向上声明式层栈 `fade_from`（仅 `zoom <= 1.0` 且采用 smoothstep `t*t*(3-2t)` 与 `covered` 判定）→ `base | crisp`（带防串色 `pad`）→ `detail`（无额外 `pad`，精准落在 `(ox + n0*dw, oy + n1*dh, (n2-n0)*dw, (n3-n1)*dh)` 且强制校验 `detail.generation === generation`）→ `clipping_mask`。
- **`crisp` 与 `enlarged` 正交互斥 (`isCrispUpscaleEligible` / `selectCrispAlgorithm`)**：`enlarged === true` 时强制禁用 `crisp` 层，避免与最近邻 `detail` 叠层冲突；标明 `usesCanvasForMainImage: false`。

### 3.4 AC #4 — GPU 纹理图集防串色三道防线
1. **阅读器主图 `pad` (`computeAntiBleedPad` / `computeAntiBleedFrameLayout`)**：精确移植 `ui.rs:106–109`（`ceil(shown / (2 * (max(2, texels) - 1)))`），输出外层 `overflowHidden: true` + 内层 `(-padX, -padY, w + 2*padX, h + 2*padY)`，并支持 Android/HiDPI `snapToPhysicalPixels`（按 `dpr` 对齐物理像素）。
2. **浏览缩略图 2 px 过扫描 (`computeThumbnailOverscanScale`)**：精确移植 `ui_browse.rs:1460–1490`（`max((tileW + 4) / imgW, (tileH + 4) / imgH)`）。
3. **小图整倍预放大 (`computeRoomyScaleFactor`)**：精确移植 `resize.rs:41–47`（`ROOM_ENOUGH = 512`，长边 `< 512` 且非局部缩略解码时返回 `max(1, ceil(targetLong / (side * 2)))`）。

---

## 4. 下一步承接（Host Re-run & Wave 2 Integration）

1. **宿主复跑门禁**：在宿主（或 Zeron 宿主终端）执行 `nsh check --offline` 与 `bun test nsh/packages/reader-kit/src/rossi/`。
2. **Wave 2 接入建议**：后续在单独任务中将 `rossi_tile_crop_planner.ts` 从 `nsh/packages/reader-kit/src/rossi/index.ts` 导出并接入 `RossiReaderSurface.tsx` 的声明式多层 `<Image>` 与 `AntiBleedMediaFrame`，同时与 `core/venire_reader_core`（Wave 1）对齐 JSON 事件负载。
