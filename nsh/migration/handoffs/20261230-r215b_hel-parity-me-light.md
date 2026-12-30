# V29-R215B-HEL-PARITY-ME-LIGHT 回执（group_me_shell_real）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 全量核实后仍缺同极性、同尺寸的真实 Flutter 浅色 `tab-me` 桌面与移动基线；且 `group_me_shell_real` 仅含桌面 NSH 实图，缺移动浅色实图；Zeron IPC 未监听，无法经 IPC 代理重采）
- **截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`
- **边界遵守**：仅新增本回执；未改动源码、`vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有 `nsh/me_shell_*.png`、`compare/me_dark_4panel.png`；未提交。

## 1. 命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具列表 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 基线尺寸与明暗极性核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 确认 `flutter_latest/ptilo/{desktop,mobile}/` 及全目录均无浅色 Flutter `tab-me` 基线 |
| 全目录 `*me*light*` 检索与 RGB 采样 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 量化 `me_shell_light.png` Hero 卡片暗底 bug（见第 3 节） |
| `compare_parity.py` 生成 4-Panel | **未执行** | N/A | 严禁跨极性（LIGHT vs DARK）或跨尺寸（`2560x1600` vs `1920x1209`）混比产出假 4-Panel |
| `nsh test --target macos --offline` 重采 | **未覆盖重跑** | N/A | 组内已有 `nsh/me_shell_light.png`（`2560x1600` LIGHT）与 `me_shell_dark.png`，且 `MeShellRealParity.test.tsx` 未包含移动端用例，同时 Zeron IPC 当前不可用 |

## 2. 原图与基线精确尺寸 / 极性核查

### 组内现有 NSH 产物（`nsh/migration/screenshots/group_me_shell_real/`）

- `nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_light.png`：`2560x1600`（RGBA，435,489 B），`mean_lum=222.3`（**LIGHT**）
- `nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_dark.png`：`2560x1600`（RGBA，436,332 B），`mean_lum=33.7`（**DARK**）
- `nsh/migration/screenshots/group_me_shell_real/compare/me_dark_4panel.png`：`7740x1265`（RGB，2,095,123 B），`mean_lum=41.5`（**DARK**，未改动）
- **缺失**：桌面端 `compare/me_light_4panel.png`；移动端 NSH 浅色原图与 `me_mobile_light_4panel.png`。

### Flutter 基线核查（`nsh/migration/screenshots/flutter_latest/`）

- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`：`1920x1209`（RGBA，606,624 B），`mean_lum=51.3`（**DARK**）
- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/me-edit.png`：`1920x1209`（RGBA，1,310,072 B），`mean_lum=50.6`（**DARK**）
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`：`585x1209`（RGBA，281,512 B），`mean_lum=61.6`（**DARK**）
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/me-edit.png`：`585x1209`（RGBA，280,263 B），`mean_lum=47.4`（**DARK**）
- 全目录扫描 `nsh/migration/screenshots/**/*.png` 含 `me` 与 `light` 的文件均为 NSH 产物（`nsh_latest/ptilo_me_*_light.png`、`r54_neon_nsh38_parity_pass/raw/me_desktop_light.png` 等），**不存在浅色 Flutter `tab-me` 基线**。

### 对比指标

- **桌面端 MAE / Match(<=12)**：`N/A`（缺同极性同尺寸 Flutter 浅色基线，未运行 `compare_parity.py`）
- **移动端 MAE / Match(<=12)**：`N/A`（缺 Flutter 浅色移动基线与 NSH 移动浅色实图）

## 3. 浅色实图目视核查与 Top 5 差异（对照唯一桌面参考 `tab-me.png` DARK，仅作问题定位）

1. **【严重渲染 Bug】浅色模式下 Account Hero 卡片背景仍为深色**：`me_shell_light.png` 采样 Hero 背景区 `(x=700..1100, y=150..260)` 平均 RGB 为 `(32.5, 37.4, 27.1)`（对比页面背景 `(x=20..120, y=20..80)` 平均 RGB `(249.0, 250.0, 240.0)`），导致用户名 `明澈` 深色文字压在深底上几乎不可见。
2. **尺寸与壳层差异**：NSH 实图为 `2560x1600`（无左侧导航栏）；Flutter 参考图为 `1920x1209`（含左侧完整 Sidebar Rail）。
3. **顶部下载进度与诊断徽章**：NSH 在四枚 KPI 卡下方额外渲染了全局下载进度条、`共享站点 1 · 进行 1 · 完成 1` 与 `运行健康 100` 诊断徽章，Flutter 参考图无此区域。
4. **收藏预览区空态**：NSH 显示 `暂无收藏本地缓存预览` 空态与按钮；Flutter 参考图展示真实作品缩略图横滑列表。
5. **明暗极性与 mock 数据差异**：NSH 浅色 `mean_lum=222.3` vs Flutter 深色 `mean_lum=51.3`，账号/计数为 `明澈` / `128` / `36` vs `canwang` / `30` / `41`；另注 Flutter 基线外观切换卡片存在 `BOTTOM OVERFLOWED BY 8.0 PIXELS` 黄色溢出条，NSH 浅色图无此溢出。

## 4. 解除阻塞的剩余步骤

1. 在真机 / 无沙盒 macOS 会话采集 **Flutter Ptilo 浅色 `tab-me` 基线**（桌面与移动各一，固定尺寸并记录精确像素），落盘至 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`。
2. 单开源码任务修复浅色模式下 `PtiloMePage` Account Hero 卡片深底黑字问题。
3. 在 `MeShellRealParity.test.tsx` 补齐移动端浅色用例（或新建同尺寸桌面/移动 harness），待 Zeron IPC 恢复或在无沙盒终端运行：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeShellRealParity.test.tsx`
4. 使用同尺寸同极性原图运行：
   `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light_me_png>" "<nsh_light_me_png>" "<out_4panel_png>" "PtiloMePage Light Parity"`
