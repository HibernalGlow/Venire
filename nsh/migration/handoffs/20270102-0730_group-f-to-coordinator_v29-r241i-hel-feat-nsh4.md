# [V29-R241I-HEL-FEAT-NSH4] Group F `PtiloImageDetailPage` 像素对齐实测与 `blocked` 配色根因修复

- **任务标记**：`V29-R241I-HEL-FEAT-NSH4`
- **卡片**：`NSH-4`（`backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`，`ordinal: 4000`，依赖：`[]`）
- **来源**：`group-f`
- **目标**：`coordinator`
- **日期**：`2027-01-02`
- **状态**：`PARTIAL`（**未宣称 VERIFIED**：三态实测大幅跃升至 **88.7% / 91.1% / 92.7%**，尚未达到 `>= 95%` 门禁）

## 1. 环境与验证路径核查

- **磁盘空间 (`df -h`)**：`/System/Volumes/Data` 容量 `460Gi`，已用 `423Gi`，可用 **`7.9Gi`**（99%）；本轮未触发 `no space left on device`。
- **Zeron CLI (`zeron status`)**：`Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；但在工具沙箱内调用 `zeron tool call run_command --stdin` 返回 `could not read ZERON_RUN_FILE ... No such file or directory (os error 2)`。
- **Workbench `nsh test`**：`build/nsh/nsh-latest/bin/nsh` 为 **`0.11.1`**，直接运行 `nsh/workbench/DetailParityShowcase.test.tsx` 报 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（退出码 `1`）。
- **无沙箱 Paseo 独立终端验证**：新建专属会话 `NSH-4 PtiloImageDetailPage Parity (R241i)` 与终端标签 `nsh4-verify`，在隔离零依赖 harness `nsh/migration/screenshots/r241i_hel_nsh4_detail/` 中通过 `nsh test --target macos --offline DetailParityR241i.test.tsx` 成功完成三态真实 macOS 原生截图采样（退出码 `0`，耗时 `2.3s`–`2.6s`）。

## 2. 本轮根因定位与代码修复

1. **隔离 shim 缺失 `fuyunjian` kebab-case CSS 变量**（导致旧 `nsh_latest/` 全部回退到深色苔青绿 `ptiloSage`）：
   - 采样 Flutter 基线确认精确色板：`surface` `#0F1417`/`#F5FAFD`、`surfaceContainerLow` `#171C1F`/`#F0F4F7`、`surfaceContainer` `#1B2023`/`#EAEEF2`、`surfaceContainerHigh` `#252B2D`/`#E4E9EC`、`primaryContainer` `#004D62`/`#BAEAFF`、`secondaryContainer` `#354A53`/`#CFE6F1`、`tertiaryContainer` `#444465`/`#E2DFFF`、`errorContainer` `#93000A`/`#FFDAD6`。
   - 在隔离目录 `nsh/migration/screenshots/r241i_hel_nsh4_detail/nsh-m3.shim.tsx` 补齐 `seed === "#4F6D7A"` 对应的完整 `m3-*` kebab-case 变量与缺失导出，不修改共享热点文件。
2. **`VenireDetailTagChip.tsx` `blocked` 配色偏离 Flutter 原版**：
   - 对照 `flutter/packages/venire_bento_detail/lib/src/venire_detail_tag_chip.dart` 第 88–92 行，`VenireDetailTagTone.blocked` 使用 `scheme.errorContainer` / `scheme.onErrorContainer`。
   - 修复 `nsh/packages/venire-ui/src/components/detail/VenireDetailTagChip.tsx`：`baseBg = s.errorContainer; fg = s.onErrorContainer; accent = s.error;`（替换原有的 `detailAlphaBlend(s.error, ...)`）。
3. **`detail_tokens.ts` 缺失 `errorContainer` / `onErrorContainer` 的 M3 默认回退**：
   - 因 `expressive_theme.tsx` 暂未透传 `errorContainer` / `onErrorContainer`，将 `detailSchemeFromExpressiveColors()` 的回退值修正为 M3 标准 token（暗色 `#93000A` / `#FFDAD6`，浅色 `#FFDAD6` / `#410002`），保持 `expressive_theme.tsx` 零改动。

## 3. 实测对比数据（`compare_parity.py`）

执行命令：
```bash
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_4panel_png> <title>
```
退出码：`0`

| 模式 | 尺寸 | R238D 基线 (MAE / Match) | R241i R1 `fuyunjian` 对齐 | R241i R2 `errorContainer` 修复 | 原图 (Flutter / NSH) | 四联图路径 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Energy Dark | 780×1688 | `16.25` / `54.3%` | `9.46` / `88.7%` | **`9.26` / `88.7%`** | `flutter_latest/ptilo_detail_real_energy_dark.png` / `r241i_hel_nsh4_detail/nsh/ptilo_detail_real_energy_dark.png` | `nsh/migration/screenshots/r241i_hel_nsh4_detail/compare/ptilo_detail_real_energy_dark_4panel.png` |
| Energy Light | 780×1688 | `97.12` / `46.7%` | `10.14` / `90.6%` | **`10.07` / `91.1%`** | `flutter_latest/ptilo_detail_real_energy_light.png` / `r241i_hel_nsh4_detail/nsh/ptilo_detail_real_energy_light.png` | `nsh/migration/screenshots/r241i_hel_nsh4_detail/compare/ptilo_detail_real_energy_light_4panel.png` |
| Wide Dark | 1800×1360 | `13.73` / `48.3%` | `5.63` / `92.7%` | **`5.52` / `92.7%`** | `flutter_latest/ptilo_detail_real_wide_dark.png` / `r241i_hel_nsh4_detail/nsh/ptilo_detail_real_wide_dark.png` | `nsh/migration/screenshots/r241i_hel_nsh4_detail/compare/ptilo_detail_real_wide_dark_4panel.png` |

## 4. 剩余差异拆解（为何停在 88.7%–92.7%）

按语义卡片区域统计 `Match(<=12)`：
- `outer_chrome`：`96.8%`–`97.8%`
- `gallery_card`：`92.7%`–`93.1%`
- `collapse_pill`：`93.1%`–`93.8%`
- `hero_card`：`83.5%`–`84.1%`（Skia vs macOS CoreText 的 PingFang SC 字形与字重渲染差异）
- `tags_card`：`84.4%`–`90.2%`（基线图 `#玻璃花房` 为 `64px`/`32dp`，而最新 Flutter 源码 `venire_detail_tag_chip.dart` 为 `minHeight: selectable ? 40.0 : 32.0`，故 NSH 保留 `40dp` 未回退；另存在 Display P3→sRGB 对 `#004D62` 的色域偏移）
- `stats_card`：`83.2%`–`84.9%`（字形抗锯齿与字距差异）
- `comments_card`：`83.7%`–`87.2%`（两行折行位置略差 1 字）

## 5. 变更文件清单与后续建议

- 修改（组件源码）：
  - `nsh/packages/venire-ui/src/components/detail/VenireDetailTagChip.tsx`
  - `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`
- 新增（隔离验证产物）：
  - `nsh/migration/screenshots/r241i_hel_nsh4_detail/App.tsx`
  - `nsh/migration/screenshots/r241i_hel_nsh4_detail/DetailParityR241i.test.tsx`
  - `nsh/migration/screenshots/r241i_hel_nsh4_detail/nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`nsh.json`
  - `nsh/migration/screenshots/r241i_hel_nsh4_detail/nsh/ptilo_detail_real_{energy_dark,energy_light,wide_dark}.png`
  - `nsh/migration/screenshots/r241i_hel_nsh4_detail/compare/ptilo_detail_real_{energy_dark,energy_light,wide_dark}_4panel.png`
- 未修改共享热点文件：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`expressive_theme.tsx`。
- 后续建议：
  1. 升级宿主 `nsh` 至 `0.12.0` 后复跑 `nsh/workbench/DetailParityShowcase.test.tsx`（当前 `0.11.1` 受 `nsh-m3` 版本检查阻塞）。
  2. 以最新 `vendor/ptilo` + `venire_detail_tag_chip.dart`（含 `40dp` selectable）重采 Flutter 基线，并由 `coordinator` 评估在 `expressive_theme.tsx` 透传 `errorContainer` / `onErrorContainer`。
  3. 在三态实测达 `>= 95%` 前，保持 `NSH-4` 状态为 `In Progress` / `PARTIAL`。
