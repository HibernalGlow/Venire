# NSH-6 [V29-R244AP-HEL-IMP-NSH6] RunControls & Toolbar 几何修复与独立核验交接

- **From**: `@group-ranking`
- **To**: `coordinator`
- **Task**: `NSH-6` (`[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采与验收`)
- **Unique Marker**: `V29-R244AP-HEL-IMP-NSH6`
- **Status**: `In Progress` / `PARTIAL`（已落地几何修复、Cargo + NSH 截图单测与四联图实测对比；尚未达到 `>=95%` 验收门禁且 `/Volumes/VenireBuild/workbench-target` 未挂载导致 `nsh/workbench` 0.12.0 全量单测阻塞，故未虚标 `VERIFIED`）

## 1. 代码改动

- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
  - 移除外层 `View` 多余的 `rowGap: 6`，严格对齐 Dart `ptilo_local_ranking_run_controls.dart` 外层 `Column`（无 `spacing`）。状态行与 `3px` 进度条垂直位置已与 Flutter 基线对齐至 ~1px 内。
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
  - 新增右侧 `options` 容器 `width: 340, flexShrink: 0, flexDirection: "row", alignItems: "center", columnGap: 4`，严格对齐 Dart `SizedBox(width: (constraints.maxWidth * .58).clamp(340.0, 450.0), child: options)`（600px 视口扣 32px padding 后为 568px，`568 * 0.58 = 329.44` → clamp 到 `340px`）。
  - 排序/周期下拉触发器改为 `flex: 1, minWidth: 0, justifyContent: "center"`，文本加 `textOverflow: "ellipsis"`，对齐 Dart `Expanded` 居中菜单标签。
  - 重置按钮 `refresh` 图标尺寸由 `16` 调整为 `18`，对齐 Dart `GlyphIcon(AppGlyphs.refresh, size: 18)`。
- `nsh/migration/screenshots/group_local_ranking_real_r241j/LocalRankingControlsParity.tsx`
  - 验证 Iter2（`paddingTop: 16, rowGap: 14`）劣化后已恢复最优 `paddingTop: 14, rowGap: 10`。

## 2. 验证命令与实测结果（独立 Paseo 终端 `NSH-6 Local Ranking Parity (R244AP)` / `nsh6-verify`）

1. **Zeron 状态检查**: `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`, `IPC: not listening on 127.0.0.1:27654`。按规则改用独立 Paseo 终端完成所有命令验证。
2. **Rust Core 单元测试**:
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml local_ranking` → **`exit 0`**（`local_ranking` 过滤下全部测试通过）。
3. **NSH 截图与 parity 单测（`build/nsh/nsh-latest/bin/nsh` 0.11.1）**:
   - `cd nsh/migration/screenshots/group_local_ranking_real_r241j && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingControlsParity.test.tsx` → **`exit 0`** (`1 passed, 0 failed`, `2.6s`)。
4. **`compare_parity.py` 实测对比**（`flutter_latest/ptilo_local_ranking_{dark,light}.png` 1200×360 vs `group_local_ranking_real_r241j/nsh/ptilo_local_ranking_{dark,light}.png` 600×180）：

| 轮次 | 主题 | MAE | Match(<=12) | 四联图路径 |
| --- | --- | --- | --- | --- |
| Baseline (r241j) | Dark | `17.30` | `77.6%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_dark_4panel_v2.png` |
| Baseline (r241j) | Light | `16.75` | `80.0%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_light_4panel_v2.png` |
| R244AP Iter1 | Dark | `11.52` | `81.2%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r244ap_controls_dark_4panel.png` |
| R244AP Iter1 | Light | `12.37` | `82.1%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r244ap_controls_light_4panel.png` |
| R244AP Iter2（已回滚） | Dark | `13.23` | `80.6%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r244ap_iter2_dark_4panel.png` |
| R244AP Iter2（已回滚） | Light | `13.53` | `81.7%` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r244ap_iter2_light_4panel.png` |

> **改善幅度**: Dark MAE `-5.78` (`17.30 → 11.52`) / Match `+3.6pp` (`77.6% → 81.2%`)；Light MAE `-4.38` (`16.75 → 12.37`) / Match `+2.1pp` (`80.0% → 82.1%`)。

## 3. 剩余差异与阻塞路径

1. **`nsh/workbench` 全量单测阻塞（真实环境阻塞）**：
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 依赖 `nsh 0.12.0`；改用 `/Users/glow/.nsh/bin/nsh` (`0.12.0`) 运行 `LocalRankingShowcase.test.tsx` 时，构建报错：`failed to create directory /Users/glow/Base/Code/Freya/Venire/nsh/workbench/target: Not a directory (os error 20)`，因为 `nsh/workbench/target -> /Volumes/VenireBuild/workbench-target` 当前为悬空符号链接（`/Volumes/VenireBuild/workbench-target` 不存在/未挂载）。
2. **距 `>=95%` 剩余像素差异来源**（Dark 分区诊断）：
   - `Top row (0..120)`: `MAE=12.11, Match=82.4%` — NSH `nsh-m3` `Chip` 站点药丸（`Pixiv`）缺少 `chevronDown` 下拉箭头，且 `nsh-m3` 按钮/图标按钮内边距与 Flutter `FilledButton.icon` / `VenireMoreMenuButton` 有宽度差。
   - `Status (120..165)`: `MAE=10.44, Match=85.8%` — macOS 字体渲染与字距微差。
   - `Progress (165..190)`: `MAE=15.07, Match=74.7%` — Flutter `168,199,250` vs NSH `183,203,255` 主题色微差与底部工具栏上边界采样重叠。
   - `Toolbar (190..360)`: `MAE=10.87, Match=81.9%` — NSH `nsh-m3` `Chip`（`筛选 (2)`）缺少左侧 `filter` 漏斗图标（宽度差导致左侧 `sort`/`period` 轻微位移）。
   - macOS 窗口圆角阴影：`Flutter bg (0,0) = [17,19,23]` vs `NSH bg (0,0) = [57,58,63]`（边缘 `y=170..180` 占 `11.4%`）。

## 4. 后续建议

- 挂载 `/Volumes/VenireBuild` 后用 `/Users/glow/.nsh/bin/nsh` (`0.12.0`) 重跑 `nsh/workbench/LocalRankingShowcase.test.tsx`。
- 确认 `nsh-m3@0.3.3` `Chip` 是否支持 `leadingIcon` / `trailingIcon`（站点药丸 `chevronDown` 与筛选按钮 `filter` 漏斗图标），并在统一 Flutter/NSH 色板与无阴影裁剪后复测冲击 `>=95%`。
