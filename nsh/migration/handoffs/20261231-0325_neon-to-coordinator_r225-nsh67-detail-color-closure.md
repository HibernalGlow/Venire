# Handoff: `[V29-R225-NEON-NSH67]` — NSH-67 详情页动态颜色全量接入与全功能闭环修复

- **唯一任务标记**: `[V29-R225-NEON-NSH67]`
- **日期**: `2026-12-31`
- **执行设备**: `glow-air`（Zeron CLI `Engine: running (pid 695)` + Zeron MCP `run_command` 直接在宿主机 macOS WindowServer 实测）
- **关联任务卡**: `backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`
  - `id`: `NSH-67` | `status`: `To Do` | `priority`: `high` | `dependencies`: `["NSH-53", "NSH-37"]`
- **承接交接**: `20261231-r219b-hel-nsh67-token-audit.md`、`20261231-r220-hel-parity-detail-suite.md`、`20261230-r213e_hel-nsh67-detail-color.md`
- **状态**: `PARTIAL`（源码硬编码色清零与独立双端动态主题/交互单测及 4-Panel 实测均已通过；因四联图 `Match(<=12)` 尚未达 `>=95%` 门禁且缺少浅色桌面/移动 Flutter 基线、同时 `nsh/workbench` 存在跨会话 `.describe.lock` 争用，**未标为 `VERIFIED`**）
- **边界核查**:
  - 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`（555 行 `<= 600`）、`nsh/migration/ledger/`、`vendor/`、`flutter/` 或任何并行组文件。
  - 未修改系统设置、未重启应用、未打开新标签、未执行 `git add/commit/push`。

---

## 1. 详情页动态颜色收口与功能闭环改动（仅限 `nsh/packages/venire-ui/src/components/detail/`）

1. **`nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`**
   - 在 `VenireDetailScheme` 接口新增语义化媒体遮罩与前景 token：`mediaScrim` 与 `onMediaScrim`。
   - 补全 6 套预设方案（`VENIRE_DETAIL_SCHEME_DARK/LIGHT/CALM_DARK/CALM_LIGHT/SAGE_DARK/SAGE_LIGHT`）及动态投影函数 `detailSchemeFromExpressiveColors()`（按 `isDark` 动态派生自 `surfaceContainerLowest` / `onSurface`）与 `applyDetailAmoledOverride()`（AMOLED 纯黑模式下固定 `rgba(0, 0, 0, 0.7800)`）。
2. **`nsh/packages/venire-ui/src/components/detail/bento_detail_media_parity.tsx`**
   - `DanmakuOverlay` 接入 `useVenireExpressiveTheme()` + `detailSchemeFromExpressiveColors()`，移除整个 `detail/` 业务目录中**最后 1 处硬编码 hex**（`color: "#FFFFFF"`）及硬编码遮罩（`rgba(0, 0, 0, 0.56)`），统一消费 `scheme().mediaScrim` / `scheme().onMediaScrim`。
3. **`nsh/packages/venire-ui/src/components/detail/PtiloDetailDynamicColor.test.tsx`**
   - 新增 `mediaScrim` / `onMediaScrim` 在 Dark/Light/AMOLED 下的动态投影断言，并将 `DanmakuOverlay` 纳入无硬编码 hex 回归检查清单。
4. **静态复扫结果（`detail/` 全部 105+ 非测试 `.ts`/`.tsx` 业务文件，排除 `detail_tokens.ts` 与 `.nsh/`）**:
   - 硬编码 hex 命中：`1 → 0`（清零）
   - 空回调占位（`on*={() => {}}`）命中：`0`
   - 核心交互闭环核对（对照 Flutter 原版 `PtiloImageDetailPage` / `ptilo_detail_bento_cards.dart` / `ptilo_detail_comments_pane.dart` / `ptilo_detail_presentation.dart`）：收藏、关注、Keep、稍后看、下载、阅读器、浏览器外链、多图轮播（复用 `VenireGlobalCarousel`）、缩放/双击/旋转、标签分类折叠与翻译开关、评论加载/回复/点赞/发送、画师作品与相关推荐、左右滑动手势、4 形态常驻侧栏切换与模块顺序持久化均已真实接线，零空回调占位。

---

## 2. 独立验证命令与退出码（`glow-air` Zeron CLI / MCP 实测）

| 序号 | 命令 | 工作目录 | 退出码 | 结果 |
| ---: | --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`（via Zeron MCP） |
| 2 | Python 静态复扫（`detail/` 硬编码 hex 与空回调） | `Venire` | `0` | `POST-FIX HEX HITS (excl detail_tokens.ts): 0`、`POST-FIX NOOP CALLBACK HITS: 0` |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx` | `nsh/migration/screenshots/group_detail_shell_real` | `0` | **1/1 passed**（`3.4s`） |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh67DetailRealParity.test.tsx` | `nsh/migration/screenshots/group_detail_nsh67_r225` | `0` | **3/3 passed**（`7.7s`）：动态色矩阵 + 全功能交互契约 + 桌面/移动 7 态真实截图 |
| 5 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx ...` | `nsh/workbench` | stopped (`170s`) | 卡在 `waiting for another nsh using .nsh/rust/.describe.lock`（跨会话锁争用），主动中止避免影响并行任务 |
| 6 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（3 组四联图） | `Venire` | `0` | 产出 3 张 4-Panel 对照图（见第 3 节） |

---

## 3. 真实截图原图与四联图对照（独立产物目录 `nsh/migration/screenshots/group_detail_nsh67_r225/`）

### A. 同尺寸 4-Panel 对比指标

| 场景 | Flutter 原图（尺寸） | NSH 原图（尺寸） | 四联图输出路径 | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| Desktop `dockedRight` Dark (`ptiloSage`) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` (`1920×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_desktop_dockedRight_dark.png` (`1920×1208`) | `nsh/migration/screenshots/group_detail_nsh67_r225/compare/r225_desktop_dockedRight_dark_4panel.png` | `28.15` | `59.2%` |
| Desktop `center` Dark (`ptiloSage`) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png` (`1920×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_desktop_center_dark.png` (`1920×1208`) | `nsh/migration/screenshots/group_detail_nsh67_r225/compare/r225_desktop_center_dark_4panel.png` | `26.67` | `36.6%` |
| Mobile Dark (`ptiloSage`) | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-ranking.png` (`585×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_mobile_dark.png` (`584×1208`) | `nsh/migration/screenshots/group_detail_nsh67_r225/compare/r225_mobile_dark_4panel.png` | `23.92` | `60.0%` |

> 相比 `r213e`（Desktop DockedRight `MAE=32.33 / Match=54.3%`、Desktop Center `MAE=56.05 / Match=36.1%`），本轮 MAE 分别改善 `-4.18` 与 `-29.38`，并补齐首次同尺寸移动端暗色四联图（`584×1208` vs `585×1209`，`MAE=23.92 / Match=60.0%`）。

### B. 双端明暗主题切换像素极性实测（7 张原图）

- `nsh/r225_desktop_dockedRight_dark.png`: `1920×1208`, `mean_rgb=(29.5, 32.1, 25.6)`（Dark）
- `nsh/r225_desktop_center_dark.png`: `1920×1208`, `mean_rgb=(29.5, 32.1, 25.6)`（Dark）
- `nsh/r225_desktop_dockedRight_light.png`: `1920×1208`, `mean_rgb=(200.8, 203.0, 193.0)`（Light）
- `nsh/r225_desktop_energy_dark.png`: `1920×1208`, `mean_rgb=(29.5, 32.1, 25.6)`（零依赖 shim 桩色，真实 `nsh-m3@0.3.3` 色盘需在 `nsh/workbench` 无锁时运行）
- `nsh/r225_desktop_custom_seed_dark.png`: `1920×1208`, `mean_rgb=(29.5, 32.1, 25.6)`（同上）
- `nsh/r225_mobile_dark.png`: `584×1208`, `mean_rgb=(37.2, 40.5, 32.3)`（Dark）
- `nsh/r225_mobile_light.png`: `584×1208`, `mean_rgb=(230.7, 233.6, 221.2)`（Light）

---

## 4. 差异说明与剩余步骤（未标 `VERIFIED` 原因）

1. **主要像素差异**：Flutter 基线包含真实 Pixiv 作品大图与右侧实时侧栏内容，而隔离 harness 使用离线占位样本数据（无外网图片）且 `center` 模式下背景画布内容不同，导致 `Match(<=12)` 处于 `36.6%–60.0%`，距 `>=95%` 门禁仍有距离。
2. **浅色基线缺失**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 中当前无浅色桌面 (`1920×1209`) 与浅色移动 (`585×1209`) Flutter 详情页基线，因此本轮虽已生成 NSH 浅色桌面/移动原图，未做跨主题混比。
3. **`nsh/workbench` `.describe.lock` 争用**：待并行任务释放 `nsh/workbench/.nsh/rust/.describe.lock` 后，需补跑真实 `nsh-m3@0.3.3` 依赖下的：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
     DetailShowcase.test.tsx DetailParityShowcase.test.tsx DetailRealShowcase.test.tsx DetailImageSession.test.tsx DynamicColorMatrix.test.tsx
   ```
   以及修复此前记录的两处跨卡单测断言（`DetailImageSession.test.tsx:224`、`DynamicColorMatrix.test.tsx:305`），并补采真实同图同态基线达 `>=95%` 后，方可由协调者标为 `VERIFIED`。
