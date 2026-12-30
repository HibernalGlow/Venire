# V29-R215-HEL-CLEAN-DOWNLOADS 回执

- **日期**：2026-12-30
- **任务**：【V29-R215-HEL-CLEAN-DOWNLOADS】下载中心禁用 NSH API 清零
- **状态**：静态复核零残留，**未标记 VERIFIED**（未跑真实 Flutter/NSH 截图四联图对比、未跑 `nsh test`、未执行 `git commit`）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（Engine running `pid 695`，IPC `not listening on 127.0.0.1:27654`）

## 目录核查说明

- 按任务描述扫描 `nsh/workbench/pages/` 下 `ptilo_download*`：**0 个匹配文件**（下载中心 UI 实际位于 `nsh/packages/venire-ui/src/components/downloads/`）。
- 完整扫描 `nsh/packages/venire-ui/src/components/downloads/` 全部 35 个文件：
  - 先前同日回执 `20261230-r209_hel-clean-downloads-each.md` 与 `20261230-r210_hel-clean-downloads-view.md` 已清零 `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `accessibilityRole` / `outline` / JSX `id=` / 非 `string` `accessibilityLabel`。
  - 本轮检出剩余 4 个文件仍导入并使用 `<Show>`（`from "nsh"`），已全部替换为条件三元表达式并移除 `Show` 导入。
  - `ptilo_download_models.ts` 中 `errorContainer` / `onErrorContainer`（6 行：接口类型字段与 `PTILO_DOWNLOAD_SCHEME_DARK`/`LIGHT` 常量值）未改动：经 `grep` 核实整个 `downloads/` 目录均无引用（避免破坏导出类型契约），属于纯 TS 数据模型而非 NSH `theme().scheme` 调用。
  - `PtiloDownloadHistoryAdapter.tsx` 与 `PtiloDownloadPathPlannerAdapter.tsx` 中的 `<Input>` 导入自 `"nsh/base"`，不属于禁用 API。

## 本轮修改文件（4 个）

| # | 文件 | 行数 | 清理前 `<Show>` 命中 | 本轮改动 | 清理后残留 |
| ---: | --- | ---: | ---: | --- | ---: |
| 1 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools_parts.tsx` | 362 | 15（导入 + 7 组 `<Show>`） | 移除 `Show` 导入，替换为条件三元（`errorText()` / `props.onOpenDetail` / `props.onOpenInRossi` / `props.onTogglePause` / `props.onCancelTask` / `props.onRetry` / `props.onRedownload`） | 0 |
| 2 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx` | 372 | 15（导入 + 7 组 `<Show>`） | 移除 `Show` 导入，替换为条件三元（`props.onOpenDetail` / `sourceLabel()` / `item()?.nativeId` / `sizeBytes()` / `timeLabel()` / `downloadCount` / `fileExists && destFilePath`） | 0 |
| 3 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx` | 314 | 7（导入 + 3 组 `<Show>`） | 移除 `Show` 导入，替换为条件三元（`sel() !== null` / `rawOpen()` / `customOpen()`） | 0 |
| 4 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets_parts.tsx` | 246 | 3（导入 + 1 组 `<Show>`） | 移除 `Show` 导入，替换为条件三元（`props.icon !== undefined`） | 0 |

`git diff --stat`：`4 files changed, 40 insertions(+), 44 deletions(-)`

## 静态自检结果

- 检测项：`<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `<Show>` / `accessibilityRole` / `errorContainer` / `onErrorContainer` / 裸 `outline`（排除 `outlineVariant` 等）/ JSX `id=` / `key=` / `fit=` / 非 `string` `accessibilityLabel`
- 4 个修改文件：**0 命中**
- 整个 `nsh/packages/venire-ui/src/components/downloads/` 目录：**仅剩 `ptilo_download_models.ts` 中 6 行未使用本地导出字段定义**（其余 34 个文件 0 命中）

## 已执行验证与阻塞

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. Python 静态正则扫描（上述 13 项）
   - 退出码：`0`
   - 结果：4 个修改文件 0 残留；`nsh/workbench/pages/` 下 0 个 `ptilo_download*` 文件
3. `which nsh`
   - 结果：`nsh not found`（`/Users/glow/.nsh/bin/` 下无 `nsh` 命令）
4. `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.test.ts`
   - 退出码：`1`
   - 阻塞原因：`error: Cannot find module 'nsh/test'`（需在 NSH 运行时中执行，不能直接用 Bun 裸跑）

## 边界核查

- 仅修改上述 4 个下载中心文件并新增本回执 `nsh/migration/handoffs/20261230-r215_hel-clean-downloads.md`
- 未修改 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 未执行 `git commit`

## 剩余步骤

- 需在具备 `nsh` 运行时与 Zeron IPC 的环境中执行下载中心组件单测及 Flutter/NSH 同尺寸同主题四联图（`compare_parity.py`）对比；缺视觉与运行时单测证据前保持非 `VERIFIED` 状态。
- 若需同步移除 `ptilo_download_models.ts` 中未被引用的 `errorContainer` / `onErrorContainer` 字段定义，可由后续批次确认无外部消费方后清理。
