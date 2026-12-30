# V29-R215I-HEL-PARITY-ME-LIGHT2 回执（group_me_shell_real）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 全目录核实后仍缺同极性、同尺寸的真实 Flutter 浅色 `tab-me` 桌面与移动基线；`group_me_shell_real` 仅含桌面 NSH 浅色实图，缺移动浅色实图；Zeron IPC 未监听且 `zeron tool list` 无法读取 `ZERON_RUN_FILE`，无法自采重跑）
- **实际截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`（任务所列 `group_me_light_real/` 不存在，按实际同主题组核实，未跨组混比）
- **边界遵守**：仅新增本回执；未改动任何源码、`vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）及既有 PNG；未执行 `git commit`。

## 1. 命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 尺寸与明暗极性核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 确认 `group_me_shell_real/` 全部 PNG 及 `flutter_latest/` 全部 `*me*.png` / `*light*.png` 的精确像素与亮度（见第 2 节） |
| 浅色原图 RGB 采样 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | `page_bg mean RGB: (249.0, 250.0, 240.0)`；`hero_area mean RGB: (32.5, 37.4, 27.1)` |
| `compare_parity.py` 4-Panel | **未执行** | N/A | 严禁跨极性（LIGHT vs DARK）或跨尺寸（`2560x1600` vs `1920x1209`）混比产出假 4-Panel |
| `nsh test --target macos --offline` 自采 | **未执行** | N/A | Zeron IPC 未监听且 `ZERON_RUN_FILE` 缺失；同时 `MeShellRealParity.test.tsx` 仅覆盖桌面 `1280×800`（输出 `2560×1600`），无移动端浅色用例 |

## 2. 原图、基线精确尺寸与极性核查

### 组内现有 NSH 产物（`nsh/migration/screenshots/group_me_shell_real/`）
- `nsh/me_shell_light.png`：**`2560x1600`**（RGBA，435,489 B，`mean_lum=222.3`，**LIGHT**）
- `nsh/me_shell_dark.png`：**`2560x1600`**（RGBA，436,332 B，`mean_lum=33.7`，**DARK**）
- `compare/me_dark_4panel.png`：**`7740x1265`**（RGB，2,095,123 B，`mean_lum=41.5`，**DARK**，未改动）
- `compare/me_dark_desktop_existing_4panel.png`：**`7740x1265`**（RGB，2,096,217 B，`mean_lum=41.5`，**DARK**，未改动）
- **缺失**：桌面端 `compare/me_light_4panel.png`；移动端 NSH 浅色原图与 `me_mobile_light_4panel.png`。

### Flutter 基线固定记录（`nsh/migration/screenshots/flutter_latest/ptilo/`）
- 桌面基线 `flutter_latest/ptilo/desktop/tab-me.png`：**`1920x1209`**（RGBA，606,624 B，`mean_lum=51.3`，**DARK**）
- 桌面编辑态 `flutter_latest/ptilo/desktop/me-edit.png`：**`1920x1209`**（RGBA，1,310,072 B，`mean_lum=50.6`，**DARK**）
- 移动基线 `flutter_latest/ptilo/mobile/tab-me.png`：**`585x1209`**（RGBA，281,512 B，`mean_lum=61.6`，**DARK**）
- 移动编辑态 `flutter_latest/ptilo/mobile/me-edit.png`：**`585x1209`**（RGBA，280,263 B，`mean_lum=47.4`，**DARK**）
- `flutter_latest/` 下全部 `*light*.png` 仅含 `detail`、`feed_cards`、`local_ranking`、`search`、`topbar`、`bubbles` 与 `sidebar`，**无任何浅色 Flutter `tab-me` 桌面或移动基线**。

### 对比指标
- **桌面端 MAE / Match(<=12)**：`N/A`（缺同极性同尺寸 Flutter 浅色基线，未运行 `compare_parity.py`）
- **移动端 MAE / Match(<=12)**：`N/A`（缺 Flutter 浅色移动基线与 NSH 移动浅色实图）

## 3. 浅色实图量化核查与 Top 5 差异（对照唯一桌面参考 `tab-me.png` DARK）

1. **【严重渲染 Bug】浅色模式下 Account Hero 卡片背景仍为深色**：`nsh/me_shell_light.png` 采样页面背景 `[20:80, 20:120]` 平均 RGB 为 `(249.0, 250.0, 240.0)`，而 Hero 卡片背景 `[150:260, 700:1100]` 平均 RGB 为 `(32.5, 37.4, 27.1)`，导致深色文字压在深底上难以辨识。
2. **尺寸与壳层结构不一致**：NSH 浅色原图为 `2560x1600`（无左侧导航栏）；Flutter 参考图为 `1920x1209`（含左侧完整 Sidebar Rail）。
3. **顶部下载进度与诊断徽章**：NSH 额外渲染全局下载进度条、`共享站点 1 · 进行 1 · 完成 1` 与 `运行健康 100` 诊断徽章，Flutter 参考图无此区域。
4. **收藏预览区空态**：NSH 显示 `暂无收藏本地缓存预览` 空态与按钮；Flutter 参考图展示真实作品缩略图横滑列表。
5. **明暗极性与 mock 数据差异**：NSH 浅色 `mean_lum=222.3` vs Flutter 深色 `mean_lum=51.3`，且账号/计数 mock（`明澈` / `128` / `36`）与 Flutter 参考（`canwang` / `30` / `41`）不一致。

## 4. 解除阻塞的剩余步骤

1. 在真机 / 无沙盒 macOS 会话中采集 **Flutter Ptilo 浅色 `tab-me` 桌面与移动基线**，固定尺寸落盘至 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`。
2. 另开源码任务修复浅色模式下 `PtiloMePage` Account Hero 卡片深底黑字问题。
3. 在具备 macOS WindowServer/GUI 访问权限的终端（或恢复 Zeron IPC 后的宿主机）中，补齐移动端浅色用例并运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeShellRealParity.test.tsx
   ```
4. 取得同极性同尺寸原图后运行 `compare_parity.py` 产出桌面与移动 4-Panel 并更新回执。
