# NSH-24R3 同尺寸重采与正式对比（R3）

- **状态**：`PARTIAL`（两端原图尺寸已完全一致，无自动缩放；仍未达 `Match(<=12px) >= 95%`，不标 VERIFIED）
- **触发**：协调指示「正式对比前核对两端原图尺寸与状态，尺寸不符先重采，自动缩放仅作诊断」。
- **执行者**：worker，官方 CLI `run_command`（glow-air）；`owner=supervisor`、`page=p7` 未动，未提交。

## 1. 尺寸核对与根因

- 旧正式证据（`safebooru_24r3_probe/`）：Flutter `1920×1209` / `585×1209`（AC #1 固定奇数尺寸），NSH `1920×1210` / `780×1612`（macOS 宿主 DPR=2，逻辑点数取整→偶数像素）；旧 `compare_parity.py` 自动把 NSH 归一到 Flutter 尺寸，故桌面 `72.5%` / 移动 `83.1%` 仅作诊断，不构成正式对比。
- NSH 宿主无法产出奇数像素边长（960×604.4→1920×1210；292.5×604.4→586×1210），因此在隔离轮次目录 `round2/` 两端同时重采为偶数同尺寸：`desktop 1920×1210`、`mobile 586×1210`，不缩放、不裁剪。

## 2. 重采命令与产物

- NSH：`cwd=.../safebooru_24r3_probe/round2`，`nsh test --offline --target macos Probe.test.tsx` → exit 0（`2/2`），`nsh/desktop.png` 1920×1210、`nsh/mobile.png` 586×1210。
- Flutter：`cwd=vendor/ptilo/flutter`，`PINGFANG=...`，`PROBE_DIR=.../safebooru_24r3_probe/round2`，`flutter test --no-pub -r expanded "$PROBE_DIR/flutter_probe.dart"` → exit 0（`00:05 +2: All tests passed!`），`flutter/desktop.png` 1920×1210、`flutter/mobile.png` 586×1210。
- 四联图：`uv run --no-project --with pillow python .../compare_parity.py` → exit 0：
  - 桌面 `compare/safebooru_desktop_4panel.png`：`MAE=8.58`，`Match(<=12)=72.5%`
  - 移动 `compare/safebooru_mobile_4panel.png`：`MAE=9.60`，`Match(<=12)=79.9%`（旧自动缩放版 83.1% 存在虚高）
- 官方 AC #1 基线 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png`（1920×1209 / 585×1209）保持未改。

## 3. 状态差异（仍未达 95% 的原因）

- 两端截图均为深色 Safebooru 空结果工作区（`0 results / No posts`），但 NSH `PtiloSiteHomeView` 缺 Flutter 移动顶栏的搜索输入栏与过滤胶囊行；顶栏标题为 `Safebooru / Booru` + `最新 / 最高分` 而非 Flutter 的 `搜索` + 操作胶囊。
- 移动 Dock 5 项数量与相对顺序已对齐，但 NSH 在 586×1210 下左侧「首页」略被裁切，选中态与 Flutter 不同；桌面亦存在简化竖轨与缺失搜索输入/过滤行。
- 下一步：在 `PtiloSiteHomeView` 及站点外壳补齐搜索输入栏、Booru 过滤胶囊行与移动顶栏对齐，再按同尺寸重采至 `Match(<=12px) >= 95%`。当前不得标 VERIFIED。
