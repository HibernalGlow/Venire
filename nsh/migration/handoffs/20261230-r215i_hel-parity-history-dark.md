# V29-R215I-HEL-PARITY-HISTORY-DARK — 浏览历史暗色真实截图与 4-Panel 回执

- **任务**：`V29-R215I-HEL-PARITY-HISTORY-DARK`（浏览历史暗色真实截图与 4-Panel 对照）
- **日期**：`2026-12-30`
- **目标目录**：`nsh/migration/screenshots/group_history_real/`（沿用 `r215f` 建立的零依赖 shim harness，`nsh/` 与 `compare/` 当前均为空）
- **状态**：**BLOCKED（不标 `VERIFIED`，无伪造/跨尺寸四联图）**
  1. **真实 Flutter 暗色基线已核实就绪**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/library-history.png` 均为暗色 `ptiloSage` 真实截图（桌面 `1920×1209` RGBA，移动 `585×1209` RGBA）。
  2. **缺 NSH 浏览历史暗色原图**：全量 `find` 仅命中 4 张 Flutter 基线（`library-history.png` 与 `library-recommendHistory.png`），无任何 NSH 历史页截图。
  3. **沙盒与 Zeron IPC 双重阻断自采**：
     - `zeron status` 显示引擎在跑（`pid 695`）但 `IPC: not listening on 127.0.0.1:27654`；`zeron tool list` 因缺失 `ZERON_RUN_FILE` 失败（退出码 `1`）。
     - 在沙盒内开启网络权限运行 `nsh test --target macos --offline HistoryLightRealParity.test.tsx` 已越过 dev server 绑定限制并成功拉起 `nsh-macos-host`，但因沙盒阻断 macOS WindowServer / HIServices XPC，60s 连接超时（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` `Connection Invalid`）。
  4. **未调用 `compare_parity.py`**：因缺同尺寸 NSH 暗色原图，严格遵守不跨组、不跨尺寸混比原则；无 MAE / Match(`<=12`) 数值。

## 1. Zeron CLI 与执行命令 / 退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `python3` Pillow 核查 `flutter_latest/ptilo/{desktop,mobile}/library-history.png` | `0` | 桌面 `(1920, 1209) RGBA`；移动 `(585, 1209) RGBA` |
| 3 | `find .../nsh/migration/screenshots -iname "*history*.png" \| sort` | `0` | 仅 4 张 Flutter 基线 PNG，0 张 NSH PNG |
| 4 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx`（Cwd: `group_history_real`，开启网络权限） | `9`（超时后终止） | 60s 内宿主未连接：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`、`Error received in message reply handler: Connection invalid` |
| 5 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |

## 2. Flutter 基线文件与精确尺寸（固定记录）

| 文件名 | 相对路径 | 像素尺寸 | 模式 | 字节数 | 主题 / 状态 |
| --- | --- | --- | --- | ---: | --- |
| `library-history.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png` | `1920×1209` | RGBA | 2,497,344 | 暗色 `ptiloSage`，真实「浏览历史 (187)」瀑布流 |
| `library-history.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png` | `585×1209` | RGBA | 769,770 | 暗色 `ptiloSage`，真实「收藏 / 浏览历史 (187)」2 列瀑布流 |

- **NSH 原图路径**：待非沙盒宿主机产出 `nsh/migration/screenshots/group_history_real/nsh/history_{desktop,mobile}_dark.png`（目标尺寸 `1920×1209` / `585×1209`）。
- **四联图路径**：待产 `nsh/migration/screenshots/group_history_real/compare/r215i_history_{desktop,mobile}_dark_4panel.png`。
- **MAE / Match(`<=12`)**：不适用（待 NSH 原图产出后测量）。

## 3. Top 5 差异 / 风险项（基于真实暗色基线目视与 Harness 核查）

1. **宿主机 XPC / Zeron IPC 阻断**：当前环境既无可用的 `ZERON_RUN_FILE` / `127.0.0.1:27654` IPC，也无法在沙盒内连接 `com.apple.hiservices-xpcservice` 启动 `nsh-macos-host` GUI 渲染。
2. **数据量与封面素材差异**：Flutter 暗色基线展示真实 `~/.freya/` 的 187 条浏览历史（含真实插画封面、多图 `1/8P` / `1/4P` / `1/9P` / `3P` / `122P` 角标、`R-18` 角标、点赞数、作者头像与标签芯片）；而 `HistoryLightRealParity.tsx` 挂载的 `useFixtures={true}` 仅提供少量文本 fixture，实拍后内容区像素差异预计会显著偏高。
3. **桌面左侧导航轨与顶部工具条**：Flutter 桌面暗色基线左侧为紧凑型竖向导航轨（顶部 `p` 标，中部 5 枚功能图标，底部用户头像 / 设置 / 折叠按钮），顶部含「返回 + 徽标 + `浏览历史 (187)` + 右侧下拉与视图/更多按钮」，第二行含「搜索历史... + `Pixiv` 筛选胶囊 + 筛选 / 排序 / 网格 / 列表 / 刷新 / 清空」按钮组。
4. **移动端双层壳层**：Flutter 移动暗色基线顶部为「返回 + `收藏` + 头像 / 设置 / 多屏」行，下方为「徽标 + `浏览历史 (187)` + 下拉 + 视图切换 / 更多」行，第三行为「搜索历史... + `Pixiv` + 筛选 / 排序 / 网格」，主体为 2 列瀑布流。
5. **Harness 文件复用与命名**：`group_history_real/HistoryLightRealParity.test.tsx` 已同时包含桌面与移动的暗色采集逻辑（输出 `nsh/history_desktop_dark.png` 与 `nsh/history_mobile_dark.png`），可直接复用，无需另建重复 harness。

## 4. 宿主机剩余可执行步骤

1. 在非沙盒宿主机终端运行既有测试脚本自采原图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx
   ```
2. 确认原图精确尺寸为 `1920×1209` 与 `585×1209` 后，生成暗色桌面与移动 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_desktop_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r215i_history_desktop_dark_4panel.png" \
     "V29-R215I History Dark Desktop (Flutter 1920x1209 vs NSH 1920x1209)" && \
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_mobile_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r215i_history_mobile_dark_4panel.png" \
     "V29-R215I History Dark Mobile (Flutter 585x1209 vs NSH 585x1209)"
   ```

## 5. 边界核查

- **仅新增**：本回执 `nsh/migration/handoffs/20261230-r215i_hel-parity-history-dark.md`。
- **未修改**：源码、`vendor/`、`.nsh/`、既有 `group_history_real/` harness 文件、其他截图组、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）；未执行 `git commit`。
