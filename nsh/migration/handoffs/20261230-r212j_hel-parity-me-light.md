# V29-R212J-HEL-PARITY-ME-LIGHT 回执（group_me_shell_real）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 缺同极性同尺寸真实 Flutter 浅色 Me 基线，且沙盒内无法重新连接 macOS `nsh-macos-host`）
- **截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`
- **边界遵守**：仅新增本回执；未改动源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及已有 `compare/me_dark_4panel.png`；未提交。

## 1. 环境与命令执行记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`，无法通过 Zeron IPC 代理无沙盒执行 |
| NSH 截图（默认无网络） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeShellRealParity.test.tsx` | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| NSH 截图（允许本地回环） | 同上（`RequiresNetworkAccess: true`） | `1` | `the host did not connect in 60 s`；`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| 基线扫描与尺寸/极性校验 | `uv run --no-project --with pillow python ...` | `0` | 见第 2、3 节 |
| 四联图生成（`compare/me_light_4panel.png`） | **未执行** | N/A | 因缺同极性（浅色）同尺寸（`2560x1600`）真实 Flutter 基线，严禁跨极性/跨尺寸混比产出假 4-panel |

## 2. 原图与基线尺寸/极性核查（无跨尺寸混比）

- **现有 NSH 实图（组内 `2026-12-30` 既有产物，未重采覆盖）**：
  - `nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_light.png`：`2560x1600`（RGBA，435,489 bytes），全局平均亮度 `mean_lum=222.0`（**LIGHT**）
  - `nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_dark.png`：`2560x1600`（RGBA，436,332 bytes），全局平均亮度 `mean_lum=33.6`（**DARK**）
  - `nsh/migration/screenshots/group_me_shell_real/compare/me_dark_4panel.png`：`7740x1265`（RGB，2,095,123 bytes，未改动）
- **Flutter 桌面端基线核查（`flutter_latest/ptilo/desktop/`）**：
  - `tab-me.png`：`1920x1209`（RGBA，606,624 bytes），`mean_lum=51.5`（**DARK**）
  - `me-edit.png`：`1920x1209`（RGBA，1,310,072 bytes），`mean_lum=50.8`（**DARK**）
  - 扫描 `flutter_latest/` 下全部 30 张含 `me` 或 `light` 的 PNG：桌面与移动端（`ptilo/mobile/tab-me.png`、`me-edit.png`，`585x1209`）均仅有 **DARK** 基线，**不存在浅色 Me 基线**。
- **MAE / Match(<=12)**：`N/A`（缺同极性同尺寸真实 Flutter 浅色基线，未运行 `compare_parity.py`）。

## 3. 浅色实图目视核查与参考差异 Top 5（仅参考，非同构对比结论）

对照 `nsh/me_shell_light.png`（浅色 `2560x1600`）与唯一桌面 Me 参考 `flutter_latest/ptilo/desktop/tab-me.png`（深色 `1920x1209`）：

1. **【严重渲染 Bug】浅色模式下 Account Hero 卡片底色仍为深色**：抽样卡片背景区域 `(y=150..300, x=700..1100)` 平均 RGB 为 `(31.3, 35.4, 26.2)`，导致用户名 `明澈` 深字压深底几乎不可见，需排查 `PtiloMePage` Hero 卡片表面色在 `isDark=false` 时的动态响应。
2. **尺寸与壳层结构差异**：NSH 为 `2560x1600`（`1280x800` @2x），无左侧导航栏（Sidebar Rail）；Flutter 基线为 `1920x1209`，含左侧完整导航栏。
3. **顶部扩展诊断条与徽章**：NSH 在四枚 KPI 卡下方额外渲染了全局下载进度条与 `共享站点 1 · 进行 1 · 完成 1`、`运行健康 100` 诊断徽章，Flutter 基线无此区块。
4. **工作台与空态内容差异**：NSH 收藏预览区显示 `暂无收藏本地缓存预览` 占位及按钮；Flutter 基线展示真实作品缩略图横滑列表。
5. **色彩/极性与数据差异**：两者极性相反（NSH 浅色 `lum=222.0` vs Flutter 深色 `lum=51.5`），且 mock 账户与计数（`明澈` / `128` / `36`）与 Flutter 基线（`canwang` / `30` / `41`）不同；另注 Flutter 基线本身在外观切换卡片存在 `BOTTOM OVERFLOWED BY 8.0 PIXELS` 黄色溢出条，NSH 浅色图无此溢出。

## 4. 解除阻塞所需的剩余步骤

1. 在真机 / 无沙盒 macOS 会话中采集 **Flutter Ptilo 桌面端浅色 `tab-me` 同尺寸基线**（建议 `2560x1600` 或统一固定为 `1920x1209`），落盘至 `flutter_latest/ptilo/desktop/`。
2. 在无沙盒会话（恢复 Zeron IPC 或直接终端）重跑：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeShellRealParity.test.tsx`
3. 确认同极性同尺寸后运行：
   `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light_me_png>" "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_light.png" "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/compare/me_light_4panel.png" "PtiloMePage Light Parity"`
4. 同时建议单开源码任务修复浅色模式下 `PtiloMePage` Account Hero 卡片深底黑字问题，再重采验收。
