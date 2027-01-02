# [V29-R244AM-HEL-IMP-NSH4] Group F — PtiloImageDetailPage (NSH-4) 实测与磁盘阻塞交接

- **From**: `group-f`
- **To**: `coordinator`
- **Card**: `NSH-4` (`[Group F] PtiloImageDetailPage 像素对齐至 >=95%`)
- **Status**: **Blocked (Disk Full — `No space left on device`)** — 尚未达到 `>=95%` 验收门禁，**未标记 VERIFIED**
- **Task Tag**: `[V29-R244AM-HEL-IMP-NSH4]`
- **Date**: `2027-01-02`

## 1. 环境与验证路径
- 工作目录：`/Users/glow/Base/Code/Freya/Venire`
- Zeron CLI：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 82803)`、`IPC: listening on 127.0.0.1:27654`；但在非 Zeron agent 会话下直接调用 `tool call run_command` 失败，已按 `user:paseo-cli` 创建独立 Paseo 会话 `NSH-4 Detail Parity Verification`（标签 `nsh4-verify`）完成构建与测试。
- `nsh` 版本发现：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，报 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（退出码 `1`）。
  - `/Users/glow/.nsh/bin/nsh`（及 `/Users/glow/.local/bin/nsh`）为 `nsh 0.12.0 (7b4d3a7)`。
- `ORT_LIB_PATH` 发现：离线链接 `nsh-app-nsh-m3-4aa20876-describe` 时需指定本机缓存静态库目录：
  `/Users/glow/Library/Caches/ort.pyke.io/dfbin/aarch64-apple-darwin/612739f75438dc0a075461e1fb454226b4a1eb175e60a7271ba966bbbb972cd4`

## 2. 已执行命令与实测结果
1. **旧基线（Dec 31）四联对照**（`python3 nsh/migration/tools/compare_parity.py`，退出码 `0`）：
   - Wide Dark (`1800x1360`)：`MAE=13.73, Match(<=12)=48.3%` -> `nsh/migration/screenshots/nsh4_r244am/baseline_wide_dark_4panel.png`
   - Energy Dark (`780x1688`)：`MAE=16.25, Match(<=12)=54.3%` -> `nsh/migration/screenshots/nsh4_r244am/baseline_energy_dark_4panel.png`
   - Energy Light (`780x1688`)：`MAE=97.12, Match(<=12)=46.7%` -> `nsh/migration/screenshots/nsh4_r244am/baseline_energy_light_4panel.png`
   - 根因：Dec 31 截图全量使用了错误的 `ptilo_sage` 暗色主题（与 Flutter 的 `fuyunjian` 深/浅色基线严重不匹配）。

2. **新鲜 `nsh 0.12.0` 无头测试 + 截图重采**（Paseo 终端，退出码 `0`）：
   - 命令：
     `ORT_LIB_PATH=/Users/glow/Library/Caches/ort.pyke.io/dfbin/aarch64-apple-darwin/612739f75438dc0a075461e1fb454226b4a1eb175e60a7271ba966bbbb972cd4 CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline DetailParityShowcase.test.tsx`
   - 结果：`✓ 7 tests: 7 passed, 0 failed (15m 43s)`（`EXIT=0`；macOS dev host 已完成构建并缓存：`14m 59s`）。
   - 新截图路径（`2027-01-02 19:10`）：
     - `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png`（`78K`）
     - `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_energy_dark.png`（`72K`）
     - `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_energy_light.png`（`67K`）

3. **R1 四联图对比实测**（`python3 nsh/migration/tools/compare_parity.py`，退出码 `0`）：
   | 模式 | 分辨率 | Dec 31 旧值 | R1 实测 | 提升 | 四联图路径 |
   | --- | --- | --- | --- | --- | --- |
   | Wide Dark | `1800x1360` | `MAE=13.73, Match(<=12)=48.3%` | **`MAE=5.55, Match(<=12)=91.9%`** | `+43.6%` | `nsh/migration/screenshots/nsh4_r244am/r1_wide_dark_4panel.png` |
   | Energy Dark | `780x1688` | `MAE=16.25, Match(<=12)=54.3%` | **`MAE=9.46, Match(<=12)=87.5%`** | `+33.2%` | `nsh/migration/screenshots/nsh4_r244am/r1_energy_dark_4panel.png` |
   | Energy Light | `780x1688` | `MAE=97.12, Match(<=12)=46.7%` | **`MAE=9.83, Match(<=12)=89.3%`** | `+42.6%` | `nsh/migration/screenshots/nsh4_r244am/r1_energy_light_4panel.png` |

## 3. R1 差异诊断（待磁盘恢复后继续迭代至 `>=95%`）
- 主题预设（`fuyunjian` 深/浅色）与卡片圆角/描边色已对齐 Flutter。
- 剩余 3.1%–7.5% 差异集中在：
  1. 标题与正文的字重/行高/基线垂直偏移（Flutter `晨雾中的白面鸮与玻璃花房` 较轻且略低，NSH `font-extrabold` 略重且偏上）。
  2. 标签卡（`#白面鸮`..`#AI屏蔽`）内选中芯片 `#玻璃花房 ✓` 与行间距累积误差：导致后续 `画面预览`、`作品信息`、`评论`、`收起详情` 卡片在 NSH 中自上而下逐卡偏高。
  3. 窄屏评论区换行点不同（Flutter 断在 `温室顶部的逆光处理 / 很有空气感！`；NSH 断在 `很有空气 / 感！`）。

## 4. 当前硬阻塞：磁盘空间耗尽（`No space left on device`）
在执行像素边界测量 Python heredoc 脚本时触发：
```
/bin/sh: cannot create temp file for here document: No space left on device
```
`df -h` 输出显示 `/System/Volumes/Data`（460Gi）仅剩 **`116Mi`**（已用 `427Gi`，`100%`）：
```
/dev/disk3s5  460Gi  427Gi  116Mi  100%  7.4M  1.2M  86%  /System/Volumes/Data
```
按【磁盘告警】规则已立即停止构建与代码改动，等待磁盘空间释放后继续完成 R2 对齐迭代与 `DetailShowcase.test.tsx` 复验。

## 5. 代码变更状态
- 本轮尚未修改任何业务/UI 源码（无 `git commit`，未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
