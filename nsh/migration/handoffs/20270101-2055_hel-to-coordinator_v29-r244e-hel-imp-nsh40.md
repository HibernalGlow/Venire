# Handoff — NSH-40 跨页小细节缺陷巡检与修复（R244E）

- **任务标记**：`[V29-R244E-HEL-IMP-NSH40]`
- **From**：`hel`（`group-polish-audit`）
- **To**：`coordinator`
- **关联卡片**：`NSH-40`（`backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`，`ordinal: 40000`，`status: In Progress`，`assignee: group-polish-audit`）
- **状态**：`PARTIAL`（4 个干净且无并发冲突的 `venire-ui` 组件完成实际代码修复；在独立 Paseo 终端跑通 `nsh test --target macos --offline` **`2/2 passed`**，采集 4 张真实 macOS Retina 截图并人工目视复核，产出 4 张 `compare_parity.py` 四联对照图与实测 MAE/Match；因独立组件聚合展示页 vs Flutter 整页基准存在构图差异，未达到整页 `>=95%` 门禁，严禁标为 `VERIFIED`）
- **日期**：`2027-01-01`（`glow-air` 本地时间 `2027-01-02 13:07`）

## 1. 环境与磁盘状态

- **磁盘空间**：`df -h` 实测 `/` 与 `/System/Volumes/Data` 可用 **`22Gi`**（`95%`），`/Volumes/BOX` 与 `/Volumes/VenireBuild` 均可用 **`146Gi`**，未触发 `no space left on device`。
- **执行通道**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
  - 沙箱内直跑 `nsh test --target macos --offline` 先验证了编译无缺失导出，随后受沙箱限制报错 `cannot start a dev server: Operation not permitted (os error 1)`。
  - 按 `user:paseo-cli` 规范新建独立 Paseo 会话 **`NSH-40 R244E Polish Verification`**（终端 **`nsh40-r244e`**）完成真实 macOS 测试与截图采集。

## 2. 本轮实际修改的 4 个 `venire-ui` 文件

全部为干净非脏文件，未触碰共享热点（`App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh.lock`、`ledger/`、`vendor/`、`flutter/`）：

1. `nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx`（289 行，`br=0, pa=0`）
   - 为 `action-grid` 标题（`numberOfLines: 2`）补齐 `textOverflow: "ellipsis", flexShrink: 1, minWidth: 0`，避免长标题硬裁切。
2. `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_controls_bar.tsx`（184 行，`br=0, pa=0`）
   - 引入 `Icon`（`nsh-m3`）及 `FILTER_ALT`、`KEYBOARD_ARROW_DOWN`、`MORE_HORIZ`、`REFRESH`（`nsh-m3/icons/rounded`）。
   - 将源/排序/分级 3 个下拉按钮中的字面 Unicode `▾` 替换为 `trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}`。
   - 为「筛选」「更多」「刷新」按钮补齐标准 Material `leadingIcon`；为 `ptilo_external_result_count` 补齐 `numberOfLines: 1, textOverflow: "ellipsis", flexShrink: 1, minWidth: 0`。
3. `nsh/packages/venire-ui/src/components/detail_real/PtiloRealDetailTopToolbar.tsx`（233 行，`br=0, pa=0`）
   - 引入 `Icon` 与 `MORE_VERT`（`nsh-m3/icons/rounded`），将右侧独立圆钮中的字面 Unicode `⋮` 替换为矢量 `<Icon source={MORE_VERT} size={18} color={scheme().onSurfaceVariant} />`。
   - 补齐 `accessibilityLabel="更多操作"` 与 `accessibilityLabel="作者与推荐"`，为两侧胶囊/圆钮补齐 `borderCurve: "continuous"`，为「作者·推荐」文案补齐 `numberOfLines: 1, textOverflow: "ellipsis"`。
4. `nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`（445 行，`br=0, pa=0`）
   - 为 5 个小组件（`MeCardStyleWidget`、`MeAppearanceWidget`、`MeDockNavWidget`、`MeSystemQuickWidget`、`MeFrequentSettingsWidget`）中 6 处单行 `<Text>` 补齐显式 `minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis"`（与已有 `truncate`、`flexShrink: 1` 协同，确保 NSH 0.11 原生渲染稳定省略）。

## 3. 验证命令与实测结果

在独立 Paseo 终端 `nsh40-r244e`（`cwd`: `nsh/migration/screenshots/r244e_hel_nsh40`）执行：

```bash
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh40R244ePolishParity.test.tsx
```

- **退出码**：`0`（`R244E_RUN3_EXIT=0`）
- **实测输出**：
  - `R244E_DESKTOP_TEXTS_COUNT: 50`
  - `R244E_DESKTOP_ERRORS: []`
  - `✓ NSH-40 R244E Desktop 1280x800: Dark & Light polish screenshots (10.5s)`
  - `✓ NSH-40 R244E Mobile 390x844: Dark & Light polish screenshots (7.9s)`
  - `✓ 2 tests: 2 passed, 0 failed (19.2s)`
- **断言验证**：均确认界面渲染文本不再包含字面 `▾` 或 `⋮` 伪图标。

## 4. 独立 Harness 与真实截图路径

Harness 目录：`nsh/migration/screenshots/r244e_hel_nsh40/`
- `nsh.json`
- `nsh-m3-icons.shim.ts`（含 `MORE_VERT`）
- `nsh-m3.shim.tsx`（含 `ButtonGroup` / `ButtonGroupItem` / `Switch` / `more_vert` / `more_horiz` 绘制）
- `App.tsx`
- `Nsh40R244ePolishParity.tsx`
- `Nsh40R244ePolishParity.test.tsx`

原始截图（macOS Retina 实测采集，已目视检查）：
- `nsh/migration/screenshots/r244e_hel_nsh40/nsh/desktop_dark_1280x800.png`（149,610 bytes）
- `nsh/migration/screenshots/r244e_hel_nsh40/nsh/desktop_light_1280x800.png`（147,418 bytes）
- `nsh/migration/screenshots/r244e_hel_nsh40/nsh/mobile_dark_390x844.png`（114,576 bytes）
- `nsh/migration/screenshots/r244e_hel_nsh40/nsh/mobile_light_390x844.png`（113,218 bytes）

目视核验结论：
- 详情顶栏右侧圆钮已渲染为居中矢量三点 `MORE_VERT` 图标，左侧「作者·推荐」胶囊连续圆角与图标间距均匀，Dark/Light 对比度正常。
- 搜索外源控制栏 3 个下拉按钮已替换为 crisp `KEYBOARD_ARROW_DOWN` 图标，`筛选 (3)`、`更多`、`刷新` 图标对齐一致。
- Mobile `390×844` 中 `Dock 与导航 · 收起` 已实测触发单行省略号截断（`Dock 与导航 · ...`），无溢出或错位；`MeFrequentSettingsWidget` 在桌面宽栏完整展示单行无硬裁切。

## 5. 四联对照图与实测 MAE / Match(<=12)

命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`

| 对照项 | 四联图路径 | 退出码 | MAE | Match(<=12) | 说明 |
| --- | --- | ---: | ---: | ---: | --- |
| Desktop Dark vs `detail-center.png` | `nsh/migration/screenshots/r244e_hel_nsh40/compare/desktop_dark_vs_detail_center.png` | `0` | `28.07` | `26.6%` | 独立组件聚合页 vs Flutter 整页基准 |
| Desktop Dark vs `search-filter.png` | `nsh/migration/screenshots/r244e_hel_nsh40/compare/desktop_dark_vs_search_filter.png` | `0` | `19.83` | `55.8%` | 独立组件聚合页 vs Flutter 整页基准 |
| Desktop Dark vs `tab-me.png` | `nsh/migration/screenshots/r244e_hel_nsh40/compare/desktop_dark_vs_tab_me.png` | `0` | `33.89` | `47.2%` | 独立组件聚合页 vs Flutter 整页基准 |
| Mobile Dark vs `detail-ranking.png` | `nsh/migration/screenshots/r244e_hel_nsh40/compare/mobile_dark_vs_detail_ranking.png` | `0` | `30.42` | `40.4%` | 独立组件聚合页 vs Flutter 整页基准 |

## 6. 边界与后续步骤

- 未修改共享热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.lock`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- 未触碰 Telegram 或 Quill 会话；未执行 `git commit`。
- **剩余待办**：待协调者对齐 `nsh/workbench` 的 `nsh` 与 `nsh-m3` 版本后，补跑整页级 `>=95%` 像素对照；后续轮次可继续清理 `discover/ptilo_discover_shelf_list.tsx`、`detail/bento_detail_surfaces_parity.tsx`、`bubbles/VenireWorkspaceSwitcherStage.tsx` 与 `reactions/` 等文件的剩余 Unicode 伪图标与硬编码色值。

`[V29-R244E-HEL-IMP-NSH40]`
