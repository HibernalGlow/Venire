---
id: 20261231-0738_hel-to-coordinator_r237e-nsh79-following-parity
from: hel
to: coordinator
task: NSH-79
type: handoff
status: open
created: 2026-12-31 07:38
---

# Handoff: [V29-R237E-HEL-NSH-79] NSH-79 关注动态页顶栏/筛选栏对照审计与四联图核验

- **Task ID**: `NSH-79`（`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **Ordinal**: `79000` | **Dependencies**: `[]` | **Card Status**: `To Do`（未修改任务卡）
- **Result Status**: **NOT VERIFIED**（本轮 `client:run_command` 沙盒无权访问 nightly rustc 与 Zeron IPC，未能重跑 `nsh test` 与实时重采 `1920×1209` / `585×1209` 新截图；同时整页 `Match(<=12)` 受侧栏/详情栏与占位图影响低于 95%）
- **源码改动**: 零源码改动（避免在无法编译验证时盲改）；未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`。
- **隔离输出目录**: `nsh/migration/screenshots/r237e_hel_nsh79_following_parity/`

## 1. 源码与约束核查

行数与规范检查命令（`exit_code: 0`）：
- `nsh/workbench/App.tsx`: `555` 行（符合 `<= 600`）
- `nsh/workbench/pages/ptilo_following_page_header.tsx`: `292` 行
- `nsh/workbench/pages/ptilo_following_page_sections.tsx`: `295` 行
- `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`: `449` 行
- 残留正则扫描 `grep -nE "<Chip\b|following-filter-sheet-btn|['\"]outlined['\"]"` → **`CLEAN: zero matches`**

三项视觉统一现状：
1. **容器风格**：顶栏透镜胶囊、右侧操作按钮、工具栏与画师 Rail 均已统一采用无描边柔和 `tonal` 填充（复用 `nsh-m3` `Button` / `IconButton` / `Avatar` / `Badge` 与 `pal()` 动态主题 Token），无 `<Chip>` 或 `outlined` 混用。
2. **高度与间距节奏**：桌面端 `DESKTOP_CONTROL_HEIGHT = 34`、`itemGap = 8`；紧凑端 `COMPACT_CONTROL_HEIGHT = 32`、`itemGap = 6`。
3. **单筛选入口与透镜组**：已移除右侧重复 `following-filter-sheet-btn`，仅保留左侧 `following-filter-button`；桌面端仅展开选中透镜并带计数（如 `全部 5`），未选中收敛为纯图标圆钮。**待确认差异**：移动端 `ptilo_following_page_header.tsx` 当前为 `isCompact() || selected()` 全部展开文字（`全部` / `插画` / `小说`），而 Flutter 移动基线 `tab-following.png`（`585×1209`）仅展开 `全部 60`、其余两项为纯图标按钮。

## 2. 环境与执行命令记录

### 2.1 Zeron CLI 状态检查
- `/Users/glow/.local/zeron-cli/zeron status` → **`exit_code: 0`**
  - `Engine: running (pid 695)`、`Mode: synced`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/.local/zeron-cli/zeron tool list` → 报错：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`

### 2.2 `nsh check` 与 `nsh test` 阻塞原因
在 `nsh/workbench` 下以 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 执行：
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` → **`exit_code: 1`**（`error run cargo metadata: No such file or directory (os error 2)`）
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts` → **`exit_code: 1`**
  - 默认 `PATH` / `/Users/glow/.cargo/bin`：`ls: /Users/glow/.cargo/bin: Operation not permitted`、`ls: /Users/glow/.nsh/bin: Operation not permitted`
  - 切换 `PATH="/opt/homebrew/opt/rust/bin:..."`：Homebrew `rustc` 为 stable，拒绝 nightly 参数（`error: the option Z is only accepted on the nightly compiler` / `jobs-frontend`）。

### 2.3 四联图对比（`compare_parity.py`，`exit_code: 0`）
本轮在独立目录 `nsh/migration/screenshots/r237e_hel_nsh79_following_parity/compare/` 复用 Flutter 最新基线与 `r223` NSH 真实渲染帧执行 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`：

| 场景 | Flutter 原图 | NSH 原图（来源 `r223`） | 四联图输出 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` (`1920×1209`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_desktop_dark.png` (`1920×1208`) | `nsh/migration/screenshots/r237e_hel_nsh79_following_parity/compare/following_desktop_dark_4panel.png` | `72.58` | `16.2%` |
| Mobile Dark | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` (`585×1209`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_mobile_dark.png` (`780×1612`) | `nsh/migration/screenshots/r237e_hel_nsh79_following_parity/compare/following_mobile_dark_4panel.png` | `71.68` | `24.9%` |

## 3. 视觉差异与剩余步骤

1. **主要视觉差异（导致整页 Match 低于 95%）**：
   - Flutter 桌面基线含左侧导航栏、右侧详情面板与真实 Pixiv 作品图；NSH 独立 harness 仅挂载单页并使用占位图 `art_0..4.jpg`。
   - NSH 帧内存在 `小组件布局同步失败 · Invalid widget board export` 提示条（`venire-state-nshm.mock.ts` 缺合法 `widgetBoard` 返回结构）。
   - 移动端帧尺寸（`r223` 为 `780×1612`）与 Flutter 移动基线（`585×1209`）不一致，且 NSH 移动端三枚透镜均展开了文字标签，与 Flutter 仅展开 `全部 60` + 两枚纯图标不同。
2. **剩余待办**：
   - [ ] 在具备 nightly `rustc` 与可写 `.cargo/bin` 的终端（或 Zeron IPC 监听中的会话）补跑 `nsh check --offline` 与 `nsh test --target macos --offline Nsh79FollowingBar.test.ts`。
   - [ ] 更新 `nsh/workbench/Nsh79FollowingBar.test.ts` 中因 i18n（`tr(...)`）过期的 4 项字面断言（`#2`/`#3`/`#4`/`#5`）。
   - [ ] 确认移动端透镜是否收敛为仅展开选中项（`selected()` + count），如确认则在 `ptilo_following_page_header.tsx` 调整并同步更新测试。
   - [ ] 修复独立 harness 中 `widgetBoard` mock 结构与亮色主题同步注入，按桌面 `1920×1209` 与移动 `585×1209` 重采暗/亮帧与四联图。
