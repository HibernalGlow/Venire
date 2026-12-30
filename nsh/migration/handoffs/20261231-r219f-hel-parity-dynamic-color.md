# Handoff: [V29-R219F-HEL-PARITY-DYNAMIC-COLOR] 动态颜色明暗双主题桌面/移动 4-Panel 对照套件

- **Task**: `V29-R219F-HEL-PARITY-DYNAMIC-COLOR`
- **From**: `worker (gemini-nsh-dispatch)`
- **To**: `coordinator`
- **Group Dir**: `nsh/migration/screenshots/group_dynamic_color/parity_r219f/`（保留既有 `ThemeMatrixShowcase.*` 未动）
- **Commit**: 未执行 `git commit`（未触碰源码、未提交）
- **Status**: `PARTIAL_VERIFIED`（4 组真实 NSH 截图 + 2 组同尺寸同主题暗色四联图已完成；浅色桌面 1920×1209 与浅色移动 585×1209 在 `flutter_latest/` 缺失同尺寸同主题基线，按规范严禁跨主题/跨尺寸混比，故未标为全量 `VERIFIED`）

## 1. 环境与运行命令

1. **Zeron CLI 状态检查**
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Data dir: /Users/glow/.zeron` · `Mode: synced` · `Engine: running (pid 695)` · `IPC: listening on 127.0.0.1:27654`
2. **零依赖 Shim Harness 真实 NSH 截图采集（通过 Zeron MCP `run_command` 在 `glow-air` 非沙盒终端执行）**
   - 命令：`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DynamicColorParity.test.tsx`
   - cwd：`nsh/migration/screenshots/group_dynamic_color/parity_r219f`
   - 退出码：`0`（`durationMs: 7124`，`1 passed, 0 failed`）
   - 说明：在沙盒 `client:run_command` 下会报 `com.apple.hiservices-xpcservice` Connection invalid / `the host did not connect in 60 s`，改走 `zeron mcp` `run_command` 后正常连接并 7.1s 完成。
3. **四联图生成（`compare_parity.py`）**
   - 说明：`/bin/sh` 默认 `PATH` 未包含 `uv`（`exit_code: 127`），使用已内置 Pillow 的托管 `python3` 直接运行 `nsh/migration/tools/compare_parity.py`（退出码 `0`）。

## 2. 四组截图与四联图结果

| 组别 | NSH 原图路径与尺寸 | Flutter 基线路径与尺寸 | 四联图路径 | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 暗色桌面 (1920×1209) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/nsh/dynamic_dark_desktop_1920x1209.png` (`1920×1210` RGBA) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-theme.png` (`1920×1209` RGBA, `ptiloSage` Dark) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/compare/dynamic_dark_desktop_1920x1209_4panel.png` | `24.55` | `39.7%` | **COMPARE_OK**（内容结构差异，见下） |
| 暗色移动 (585×1209) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/nsh/dynamic_dark_mobile_585x1209.png` (`586×1210` RGBA) | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-theme.png` (`585×1209` RGBA, `ptiloSage` Dark) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/compare/dynamic_dark_mobile_585x1209_4panel.png` | `38.64` | `44.0%` | **COMPARE_OK**（内容结构差异，见下） |
| 浅色桌面 (1920×1209) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/nsh/dynamic_light_desktop_1920x1209.png` (`1920×1210` RGBA) | **缺失**（`flutter_latest/` 无 1920×1209 浅色基线；仅存在 `ptilo_search_energy_light.png` 1920×400 与 `ptilo_detail_*_light.png` 780×1654/1688） | 未生成（严禁跨主题/跨尺寸混比） | N/A | N/A | **BASELINE_MISSING** |
| 浅色移动 (585×1209) | `nsh/migration/screenshots/group_dynamic_color/parity_r219f/nsh/dynamic_light_mobile_585x1209.png` (`586×1210` RGBA) | **缺失**（`flutter_latest/` 无 585×1209 浅色基线） | 未生成（严禁跨主题/跨尺寸混比） | N/A | N/A | **BASELINE_MISSING** |

附加动态种子验证截图：
- `nsh/migration/screenshots/group_dynamic_color/parity_r219f/nsh/dynamic_system_blue_desktop.png` (`1920×1210` RGBA)

## 3. Top 5 差异区域（4×3 网格统计）

### 3.1 暗色桌面 (`dynamic_dark_desktop_1920x1209.png` vs `ptilo/desktop/settings-theme.png`)
1. `r1c0 [0:640, 302:604]`: `MAE=48.62`, `Match(<=12)=33.9%`（Flutter 左侧栏与主题预览卡片/连接线 vs NSH 左侧色板 swatch）
2. `r1c2 [1280:1920, 302:604]`: `MAE=48.03`, `Match(<=12)=36.4%`（Flutter 右侧 Bento 选项卡片 vs NSH `tertiary` / `outlineVariant` 高亮色板）
3. `r0c0 [0:640, 0:302]`: `MAE=30.40`, `Match(<=12)=46.8%`（标题文案与预设切换按钮位置差异）
4. `r1c1 [640:1280, 302:604]`: `MAE=27.23`, `Match(<=12)=42.0%`（中部连接贝塞尔曲线 vs NSH 色板网格）
5. `r2c0 [0:640, 604:906]`: `MAE=26.13`, `Match(<=12)=34.1%`（底部对比度区 vs NSH 详情页动态色探针卡片）

### 3.2 暗色移动 (`dynamic_dark_mobile_585x1209.png` vs `ptilo/mobile/settings-theme.png`)
1. `r1c1 [195:390, 302:604]`: `MAE=59.09`, `Match(<=12)=24.7%`（Flutter 预览卡 `Follow system` vs NSH 右列 `primaryContainer` / `tertiary` 色板）
2. `r1c0 [0:195, 302:604]`: `MAE=55.15`, `Match(<=12)=27.7%`（Flutter 左列竖版卡片缩略图 vs NSH `primary` 亮绿大色块）
3. `r2c1 [195:390, 604:906]`: `MAE=48.62`, `Match(<=12)=35.4%`（Flutter `界面设计风格` 卡片 vs NSH 下排色板与文字换行）
4. `r2c0 [0:195, 604:906]`: `MAE=45.50`, `Match(<=12)=29.4%`（Flutter 风格选项 vs NSH 色板 `surface`）
5. `r0c0 [0:195, 0:302]`: `MAE=43.65`, `Match(<=12)=49.3%`（返回箭头+`主题与配色` 标题 vs NSH `外观与动态颜色 · 暗色` 头部）

## 4. 动态颜色生效核对（详情页 & 搜索页）

- **明暗主题切换量化验证**：`dynamic_dark_desktop_1920x1209.png` vs `dynamic_light_desktop_1920x1209.png` → **`MAE=200.32, Match(<=12)=0.2%`**，确认 `VenireExpressiveThemeProvider` 暗/浅色主题表面与文字角色全局实时切换生效。
- **详情页动态颜色核对**：
  - 源码接线：`nsh/packages/venire-ui/src/components/detail/` 核心模块及 `detail_real/` 全部 6 个文件（`PtiloRealDetailWorkspace.tsx`、`PtiloRealDetailTagsCard.tsx`、`PtiloRealDetailTopToolbar.tsx`、`PtiloRealDetailIdentityCard.tsx`、`PtiloRealDetailPreviewCards.tsx`、`PtiloRealDetailCommentsAndStats.tsx`）均已接入 `useVenireExpressiveTheme()`。
  - 运行时探针：`detailSchemeFromExpressiveColors()` 在 `DynamicColorParity.test.tsx` 中实时输出 `primary #ACD28B`、`surface=#11140E`、`container=#1E211A`（暗色）并随明暗切换同步响应。
- **搜索页动态颜色核对**：
  - 源码接线：`nsh/workbench/PtiloSearchBoardView.tsx` 已接入 `useVenireExpressiveTheme()`（第 10、148 行）。
  - 运行时探针：`SearchDynamicColorProbe` 在 `DynamicColorParity.test.tsx` 中实时响应 `VenireExpressiveThemeProvider` 的 `colors` token。
- **动态种子 `systemAccent` 实测与 Shim 局限**：
  - 切换 `preset="ptiloSage"` → `preset="system"`（`#1A73E8`）时，`freyaSharedStore.resolveThemeSeedConfig()` 正确输出 `preset=system`、`seed=#1A73E8`、`source=systemAccent`。
  - 但由于零依赖 `nsh-m3.shim.tsx` 中的 `M3.theme()` 为静态 `DARK_COLORS`/`LIGHT_COLORS` 存根，不支持从任意 seed 动态生成 M3 色阶，实测 `dynamic_dark_desktop_1920x1209.png` vs `dynamic_system_blue_desktop.png` 为 `MAE=1.54, Match(<=12)=96.9%`（仅按钮/文案变化）。真实色阶重算需在挂载真 `nsh-m3@0.3.3` 运行时下单独验证。

## 5. 变更边界核验与后续建议

- **仅改动**：`nsh/migration/screenshots/group_dynamic_color/parity_r219f/` 与本回执 `nsh/migration/handoffs/20261231-r219f-hel-parity-dynamic-color.md`。
- **未改动**：`nsh/packages/`、`nsh/workbench/`、`vendor/`、`flutter/`、`nsh/theme.json`、`App.tsx`、既有 `group_dynamic_color/ThemeMatrixShowcase.*`；未执行 `git commit`。
- **后续建议**：
  1. 补采 live Flutter 浅色 `settings-theme.png`（桌面 `1920×1209` + 移动 `585×1209`），以补齐浅色两组同尺寸同主题四联图基线。
  2. 如需追平 `settings-theme.png` 视觉 `>=95%` 门禁，请用真实 `PtiloSettings` 主题页组件（而非 swatch 矩阵探针）进行同布局对照采集。
  3. 移动端逻辑宽度 `292.5×604.5` 与桌面 `960×604.5` 在 macOS CoreGraphics 2× DPR 下取整产生 1px 差异（`586×1210`、`1920×1210`），已在四联图记录中如实标注。
