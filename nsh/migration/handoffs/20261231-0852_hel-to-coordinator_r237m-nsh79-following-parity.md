---
id: 20261231-0852_hel-to-coordinator_r237m-nsh79-following-parity
from: hel
to: coordinator
task: NSH-79
type: handoff
status: open
created: 2026-12-31 08:52
---

# Handoff: [V29-R237M-HEL-NSH-79] NSH-79 关注动态页顶栏移动端透镜对齐增量闭环

- **Task ID**: `NSH-79`（`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **Ordinal**: `79000` | **Dependencies**: `[]` | **Card Status**: `To Do`（未修改任务卡）
- **Result Status**: **NOT VERIFIED**（已完成剩余源码项对齐与四联图核验，但本轮终端沙盒无法访问 `~/.cargo/bin` 且 Zeron IPC 未监听，未能重跑 `nsh test` / `nsh check` 与重采改动后 `1920×1209` / `585×1209` 真实帧）
- **源码改动**: 仅修改 `nsh/workbench/pages/ptilo_following_page_header.tsx`（2 行）；未修改 `ptilo_following_page_sections.tsx`、`App.tsx`、`Nsh79FollowingBar.test.ts`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`。
- **隔离输出目录**: `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/`

## 1. 核对与增量修复

对照既有交接（`r237e`、`r223`、`r213d`）及真实 Flutter 基线截图：
- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` (`1920×1209`)
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` (`585×1209`)

已落地且无需重复改动项：
- `nsh/workbench/App.tsx`: `555` 行（符合 `<= 600`）
- `nsh/workbench/pages/ptilo_following_page_header.tsx`: `292` 行
- `nsh/workbench/pages/ptilo_following_page_sections.tsx`: `295` 行
- `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`: `449` 行
- 残留扫描 `grep -nE "<Chip\b|following-filter-sheet-btn|['\"]outlined['\"]"` → **`CLEAN: zero matches`**
- 统一 `tonal` 填充、统一高度 `34`/`32` 与间距 `8`/`6`、单筛选入口 `following-filter-button` 均已就位。

本轮唯一源码增量修复（`nsh/workbench/pages/ptilo_following_page_header.tsx:58-60`）：
Flutter 移动端基线 `tab-following.png` 仅展开选中透镜并带数字（`全部 60`），其余两枚为纯图标圆钮；原代码在 `isCompact()` 时强制展开三枚文字且不带计数。已收敛为与桌面一致的 `selected()` + 计数逻辑：

```diff
-    const showExpandedLabel = () => isCompact() || selected();
+    const showExpandedLabel = () => selected();
     const displayLabel = () =>
-      !isCompact() && selected() && count > 0 ? `${label} ${count}` : label;
+      selected() && count > 0 ? `${label} ${count}` : label;
```

## 2. 命令执行与阻塞记录

### 2.1 Zeron CLI 状态检查
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
  - `Engine: running (pid 695)`、`Mode: synced`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/.local/zeron-cli/zeron tool list` → 报错：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`

### 2.2 工具链与单测阻塞
- `nsh --version` → `exit_code: 0`（`nsh 0.11.1 (9b9260c)`）
- `ls -la /Users/glow/.cargo/bin` → `Operation not permitted`（沙盒边界限制）
- `cd nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts` → **`EXIT=1`**（`error run cargo metadata: No such file or directory (os error 2)`）

### 2.3 四联图对比（`compare_parity.py`，`exit_code: 0`）
在独立目录 `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/compare/` 实跑 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（注：NSH 原图沿用改动前 `r223` 真实渲染帧，仅作基线留证，不代表本次改动后重采）：

| 场景 | Flutter 原图 | NSH 原图（来源 `r223`，改动前） | 四联图输出 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` (`1920×1209`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_desktop_dark.png` (`1920×1208`) | `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/compare/following_desktop_dark_4panel.png` | `72.58` | `16.2%` |
| Mobile Dark | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` (`585×1209`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_mobile_dark.png` (`780×1612`) | `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/compare/following_mobile_dark_4panel.png` | `71.68` | `24.9%` |

## 3. 剩余步骤

- [ ] 在可访问 `~/.cargo/bin` nightly `rustc` 与 Zeron IPC 的终端重跑 `nsh check --offline` 与 `nsh test --target macos --offline Nsh79FollowingBar.test.ts`。
- [ ] 更新 `nsh/workbench/Nsh79FollowingBar.test.ts`：
  - 调整 `#2` 中 `lensDisplay` 镜像契约（`isCompact` 亦仅展开选中项并带计数）。
  - 适配 `#2`/`#3`/`#4`/`#5` 中因 `tr(...)` i18n 化导致的字面断言过期。
- [ ] 修复独立 harness（`widgetBoard` mock 合法返回结构消除错误横幅、亮色主题同步注入、移动端尺寸设为 `585×1209`），重采改动后桌面 `1920×1209` 与移动 `585×1209` 暗/亮帧并生成最终四联图。
