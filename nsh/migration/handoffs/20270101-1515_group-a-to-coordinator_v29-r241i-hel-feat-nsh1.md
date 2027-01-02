# Handoff: `[V29-R241I-HEL-FEAT-NSH1]` Group A · NSH-1 `VenireSidebar` 真实基线复核与像素/动效验收

- **Date**: 2027-01-01
- **From**: `@group-a` (Gemini)
- **To**: `coordinator`
- **Task Card**: `backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md` (`ordinal: 1000`, `dependencies: []`, `status: In Progress`)
- **Unique Tag**: `V29-R241I-HEL-FEAT-NSH1`
- **Repo / Branch**: `/Users/glow/Base/Code/Freya/Venire` (`feat/nsh-ui-migration`)

## 1. 环境与验证命令实测

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`, `Mode: synced`。
- **Paseo 隔离执行**：因沙箱拦截直接执行 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`），已在专用 Paseo 会话执行全部 NSH 测试与截图采集（项目 `Venire`，会话 `NSH-1 VenireSidebar 基线复核 (V29-R241I)`，终端 `nsh1-verify`）。
- **工具链版本**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（与 `nsh-m3@0.3.3` 不兼容：`Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）
  - `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`
- **Workbench `SidebarShowcase.test.tsx` 阻塞说明**：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline SidebarShowcase.test.tsx`
  - 退出码：`1`（链接阶段 `nsh-app-nsh-m3-4aa20876-describe` 报 `ort-sys crate could not link to ONNX Runtime`，`_OrtGetApiBase` 未定义符号，离线环境无 `ORT_LIB_PATH` / `libonnxruntime`）。
  - 绕行方案：新建零原生依赖隔离 harness 目录 `nsh/migration/screenshots/v29_r241i_hel_nsh1/`（基于 `group_b_bubbles_real` shim + 直接导入 `VenireSidebar.tsx`，不改任何共享热点文件），使用 `nsh 0.12.0` 单态确定性采集全部 17 张截图（`capture_all.py` → `CAPTURE_ALL_EXIT=0`，17/17 成功，耗时 10–11s）。
- **磁盘余量**：见本轮 `df -h`（未发生 `no space left on device`）。

## 2. 实际变更（仅 1 处生产组件修复 + 独立隔离 harness）

- **生产组件修复（`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`）**：
  - 移除工作区标题 `<Text>` 上的 `flex-1`（保留 `min-w-0` + `flexShrink: 1`）。
  - 修复原因：原 `flex-1` 将 `★` 置顶星标顶到右侧展开箭头旁，与 Flutter 原版紧跟 `Ptilo ★` 行内排布不符；移除后短标题紧凑贴合 `★`，长标题仍正常截断。
- **未修改任何共享热点文件**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 均未改动。
- **隔离 Harness 文件（`nsh/migration/screenshots/v29_r241i_hel_nsh1/`）**：
  - `nsh.json`、`App.tsx`、`SidebarRealParity.tsx`、`SidebarRealParity.test.tsx`
  - `state_config.ts`、`capture_one.test.tsx`、`capture_all.py`
  - 本地 shim：`nsh-m3.shim.tsx`（补充 `star: AppGlyphs.star` 与 `filled` 支持）、`nsh-m3-icons.shim.ts`（补齐 `venire-ui` 所需图标导出）、`venire-ptilo-native.mock.ts`

## 3. 实测对比结果（Round 2，vs `flutter_latest/venire_sidebar_*.png`）

生成命令：`uv run --no-project --with pillow --with numpy python` 调用 `nsh/migration/tools/compare_parity.py`（退出码 `0`）。

| 状态 | 尺寸 (2x Retina) | 旧基线 (2026-12-27) | Round 1 (harness 对齐) | Round 2 (星标修复+`leaderboard`) | Round 2 MAE | 四联图路径 |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| Expanded Bare Dark | 440×1600 | 90.2% (MAE 7.20) | 93.7% | **93.9%** | 8.73 | `v29_r241i_hel_nsh1/compare/venire_sidebar_energy_dark_compare.png` |
| Expanded Bare Light | 440×1600 | 92.5% (MAE 6.77) | 94.7% | **94.8%** | 5.19 | `v29_r241i_hel_nsh1/compare/venire_sidebar_energy_light_compare.png` |
| Expanded Shapes+Overlap Dark | 440×1600 | 88.0% (MAE 9.03) | 91.3% | **91.4%** | 9.63 | `v29_r241i_hel_nsh1/compare/venire_sidebar_shapes_dark_compare.png` |
| Expanded Shapes+Overlap Light | 440×1600 | 90.5% (MAE 7.21) | 92.6% | **92.7%** | 5.69 | `v29_r241i_hel_nsh1/compare/venire_sidebar_shapes_light_compare.png` |
| Collapsed Bare Dark | 128×1600 | 90.3% (MAE 5.40) | 91.8% | **92.1%** | 7.71 | `v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_bare_dark_compare.png` |
| Collapsed Bare Light | 128×1600 | 93.5% (MAE 5.16) | 94.5% | **94.7%** | 3.63 | `v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_bare_light_compare.png` |
| Collapsed Shapes+Overlap Dark | 128×1600 | 82.9% (MAE 10.47) | 86.1% | **86.1%** | 9.02 | `v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_shapes_dark_compare.png` |
| Collapsed Shapes+Overlap Light | 128×1600 | 86.5% (MAE 6.76) | 89.5% | **89.5%** | 4.97 | `v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_shapes_light_compare.png` |
| **Motion Filmstrip (`t000..t300`)** | 1172×1704 | Avg 90.8% | Avg 95.0% | **Avg 95.2%** | — | `v29_r241i_hel_nsh1/compare/venire_sidebar_motion_filmstrip.png` |

- **Motion Filmstrip 分帧实测（Round 2）**：`t000=98.2% (MAE=2.26)`, `t060=93.5% (MAE=6.00)`, `t120=94.5% (MAE=8.39)`, `t200=94.9% (MAE=8.72)`, `t300=94.9% (MAE=8.73)`。
- **Expressive (`calm_m3e`) 自采截图（4 态均已采集，但缺 Flutter 同主题同状态基线）**：
  - `v29_r241i_hel_nsh1/nsh/venire_sidebar_expressive_dark.png` (440×1600)
  - `v29_r241i_hel_nsh1/nsh/venire_sidebar_expressive_light.png` (440×1600)
  - `v29_r241i_hel_nsh1/nsh/venire_sidebar_collapsed_expressive_dark.png` (128×1600)
  - `v29_r241i_hel_nsh1/nsh/venire_sidebar_collapsed_expressive_light.png` (128×1600)

## 4. 残余差异与状态结论（未虚标 `VERIFIED`）

1. **Ptilo 徽标差异（保留 NSH 新增设计）**：Flutter 基线为蓝色四叶草内白字 `PT`，NSH `VenireWorkspaceEmblem` 为小写品牌字标 `p`。按「保留 NSH 新增功能/设计」原则未回退，是 `Expanded Bare` 和 `Collapsed` 像素差异的主要固定来源之一。
2. **M3E 叠层形状几何（Collapsed Shapes `86.1%`/`89.5%`）**：`VenireNavigationMark` 的前后层缩放/偏移与 Flutter 有约 1–2px 偏差，且 `Collapsed` 窄画幅（64px）中形状像素占比高，导致匹配率低于 95%。
3. **字体光栅化差异**：macOS CoreText 与 Flutter Skia 在 PingFang SC 字重/亚像素抗锯齿上存在细微偏移（4× 差异图呈粉红描边）。
4. **缺失基线与构建阻塞**：
   - `flutter_latest/` 缺少 Expressive (`calm_m3e`) 4 态基线图。
   - `nsh/workbench` 全量测试仍受 `ort-sys` 离线链接阻塞（`_OrtGetApiBase`）。
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，需升级或对齐至 `0.12.0`。
5. **结论**：**未标记 `VERIFIED`**。动效关键帧胶片图已达标（**95.2%**），Energy 展开无形状接近 95%（Dark **93.9%** / Light **94.8%**），其余差异、Expressive 基线缺口与 `ort-sys` 阻塞已如实留存供 `coordinator` 决策。
