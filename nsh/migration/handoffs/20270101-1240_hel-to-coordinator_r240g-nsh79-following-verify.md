---
id: 20270101-1240_hel-to-coordinator_r240g-nsh79-following-verify
from: hel
to: coordinator
task: NSH-79
type: handoff
status: open
created: 2027-01-01 12:40
---

# Handoff: [V29-R240G-HEL-VERIFY-NSH79] NSH-79 关注动态页顶栏/筛选栏 Paseo 实跑核验与四联对照图

- **Task ID**: `NSH-79`（`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **Ordinal**: `79000` | **Dependencies**: `[]` | **Card Status**: `To Do`（未修改任务卡）
- **Result Status**: **NOT VERIFIED**（实测 `nsh 0.11.1` 版本不匹配 `nsh-m3` 要求的 `0.12.0`；`nsh 0.12.0` 离线链接 `nsh-app-nsh-m3-4aa20876-describe` 因 `ort-sys` 缺 `libonnxruntime` / `ORT_LIB_PATH` 失败；顶栏区域四联图 `Match(<=12)` 为 `57.9%` / `55.7%`）
- **源码改动**: 零源码改动；未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`。
- **隔离输出目录**: `nsh/migration/screenshots/r240g_hel_nsh79_following_parity/`

## 1. 环境与执行通道（Zeron / Paseo / 磁盘）

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`、`Mode: synced`）。
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code: 1`（`Error: HTTP 403: bearer token belongs to a different agent process`）。
- 按无逃避规则改用 **Paseo 独立会话**（项目 `Venire`，会话标题 `NSH-79 关注动态页顶栏对齐核验`，终端 `nsh79-verify`）完成所有实际构建、单测与截图采样。
- `df -h`：`/`（`/System/Volumes/Data`）可用 `35Gi`（已用 92%），`/Volumes/BOX` 与 `/Volumes/VenireBuild` 各可用 `153Gi`（未出现 `no space left on device`）。
- 行数检查：
  - `nsh/workbench/App.tsx`: `711` 行（注：当前主干已超 `AGENTS.md` `<=600` 行，本轮未触碰）
  - `nsh/workbench/pages/ptilo_following_page_header.tsx`: `387` 行
  - `nsh/workbench/pages/ptilo_following_page_sections.tsx`: `295` 行
  - `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`: `449` 行

## 2. `Nsh79FollowingBar.test.ts` 实跑结果（真实阻塞定位）

1. **`build/nsh/nsh-latest/bin/nsh`（`0.11.1 (9b9260c)`）**：
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts`
   - **Exit Code**: `1`
   - **错误**：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
2. **`/Users/glow/.nsh/bin/nsh`（`0.12.0 (7b4d3a7)`）**：
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts`
   - **Exit Code**: `1`（耗时 `8m44s`）
   - **错误**：10 个 Rust crate 编译完成，但在链接 `nsh-app-nsh-m3-4aa20876-describe` 时报 `ort-sys` 未找到 `libonnxruntime`（`_OrtGetApiBase`），提示离线模式未配置 `ORT_LIB_PATH` 或 `pkg-config`。

## 3. 隔离实时截图采样（零依赖 harness，Paseo 实跑）

在 `nsh/migration/screenshots/r240g_hel_nsh79_following_parity/` 隔离补齐 `nsh-m3-icons.shim.ts`、`nsh-m3.shim.tsx` 与 `venire-reader.mock.ts` 后：
- 整页 `FollowingTopbarParity.test.tsx` 在提交 `e922e1f3a`/`757757757` 后输出空屏（`texts() === []`）。
- 改为直接挂载当前真实组件 `FollowingHeaderBar` + `FollowingToolbarRow` + `FollowingArtistRail`（包裹 `VenireExpressiveThemeProvider preset="ptiloSage"`）执行 `ProbeAll.test.tsx`：
  - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r240g_hel_nsh79_following_parity && /Users/glow/.nsh/bin/nsh test --target macos --offline ProbeAll.test.tsx`
  - **Exit Code**: `0`（`3 tests: 3 passed, 0 failed (2.7s)`）
  - 产出原图：
    - `nsh/migration/screenshots/r240g_hel_nsh79_following_parity/nsh/topbar_desktop_dark.png`（`1920×360`）
    - `nsh/migration/screenshots/r240g_hel_nsh79_following_parity/nsh/topbar_desktop_light.png`（`1920×360`）
    - `nsh/migration/screenshots/r240g_hel_nsh79_following_parity/nsh/topbar_mobile_dark.png`（`780×420`）

## 4. 四联图对照结果（`compare_parity.py`，`exit_code: 0`）

使用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`：

| 场景 | Flutter 原图 | NSH 原图 | 四联图 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark Topbar+Toolbar | `flutter_latest/ptilo/desktop/tab-following.png` 裁切 `(136,0,1310,200)` (`1174×200`) | `r240g_hel_nsh79_following_parity/nsh/topbar_desktop_dark.png` (`1920×360`) | `r240g_hel_nsh79_following_parity/compare/topbar_desktop_dark_4panel.png` | `22.45` | `57.9%` |
| Mobile Dark Topbar+Toolbar | `flutter_latest/ptilo/mobile/tab-following.png` 裁切 `(0,0,585,220)` (`585×220`) | `r240g_hel_nsh79_following_parity/nsh/topbar_mobile_dark.png` (`780×420`) | `r240g_hel_nsh79_following_parity/compare/topbar_mobile_dark_4panel.png` | `26.67` | `55.7%` |
| Full Desktop Dark (参考对比) | `flutter_latest/ptilo/desktop/tab-following.png` (`1920×1209`) | `r223_hel_nsh79_following_parity/nsh/following_desktop_dark.png` (`1920×1208`) | `r240g_hel_nsh79_following_parity/compare/full_desktop_dark_r223ref_4panel.png` | `72.58` | `16.2%` |

## 5. 逐项视觉核对结论

- **已对齐**：
  1. 顶栏媒体透镜已升级为 `nsh-m3` `ButtonGroup variant="connected"`（`spacing={2}`），桌面与移动端均仅展开选中态并带计数（`全部 60`），其余收敛为纯图标按钮，符合 Flutter 原版。
  2. 工具栏与画师 Rail 统一使用无描边 `FollowingTonalPill`（`34px`/`32px` 高度，`8px`/`6px` 间距），零 `<Chip>` / 零 `outlined` 混用。
  3. 重复右侧 `筛选` 按钮（`following-filter-sheet-btn`）已移除，保留单一 `following-filter-button`。
- **现存差异（导致未达 >=95%）**：
  1. 零依赖 shim（`nsh-m3.shim.tsx`）的 `ButtonGroupItem` / `IconButton` 在亮色主题（`topbar_desktop_light.png`）下仍渲染深色底与深色图标，顶栏右侧第 3 枚操作按钮在暗色下对比度偏低。
  2. 图标字形细节差异（`layers` / `sparkle` 与 Flutter 原版图标不同）及裁切高度基准差异（Flutter 桌面 200px 区域包含 `推荐画师` 标题行，Probe 仅含顶栏/工具栏/画师 Rail 三行）。
  3. `nsh/workbench/Nsh79FollowingBar.test.ts` 仍包含旧版 `ButtonGroup` / `outlined` / 字面中文断言，需与当前 `nsh-m3` `ButtonGroup` + i18n（`tr(...)`）实现同步。

## 6. 剩余阻塞与下一步

- [ ] 修复 `nsh/workbench` 离线链接 `ort-sys`（配置 `ORT_LIB_PATH` 或 `pkg-config` 指向本地 `libonnxruntime`），并同步更新 `build/nsh/nsh-latest` 至 `0.12.0`。
- [ ] 更新 `nsh/workbench/Nsh79FollowingBar.test.ts` 断言以匹配当前 `ButtonGroup variant="connected"` + `tr(...)` 实现并在 `nsh 0.12.0` 下跑通。
- [ ] 排查 `e922e1f3a`/`757757757` 后整页 harness 空屏问题并完善 `nsh-m3.shim.tsx` 亮色主题 Token 传递，重采整页暗/亮色截图。
