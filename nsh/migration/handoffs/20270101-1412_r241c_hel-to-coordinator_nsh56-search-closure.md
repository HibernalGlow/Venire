---
id: 20270101-1412_r241c_hel-to-coordinator_nsh56-search-closure
from: r241c_hel
to: coordinator
task: NSH-56
marker: V29-R241C-HEL-FEAT-NSH56
type: implementation
status: open
created: 2027-01-01 14:12
---

## 摘要

执行 `V29-R241C-HEL-FEAT-NSH56`（任务卡 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`）：

1. **纯 Rust Crux 搜索领域切片下沉**：在框架无关核心 `core/venire_state_core/src/domain/search_workspace.rs` 新建完整搜索工作区领域切片（多站点方言、规范 ID、R18/收藏数口径、`users入り`、Booru `tags: Vec<String>` 请求构建、历史/预设分组、时间线分桶、站点范围筛选、搜索筛选与工作区状态机及无状态 JSON 查询入口），并在 `nsh/workbench/ext/venire-state-nshm/src/search_workspace.rs` 暴露薄门面桥接 `StateFacade::search_workspace`。
2. **Rust Core 与桥接单测全部通过**（独立 Paseo 终端实跑 `exit_code: 0`）。
3. **打通搜索页真实截图 harness**：补齐 `nsh-m3-icons.shim.ts` 缺失图标导出（`EXPLORE`、`PERSON`、`ARROW_DOWNWARD`、`ARROW_UPWARD`、`MOOD`），对齐 `SearchSuiteDesktop.test.tsx` / `SearchSuiteMobile.test.tsx` 断言并隔离输出 `r241c_*` 文件名，通过 Paseo 终端使用 `/Users/glow/.nsh/bin/nsh` (`0.12.0`) 成功采集桌面与移动端暗色/浅色四张真实 NSH 截图（`exit_code: 0`）。
4. **严格诚信评级**：因 `nsh/workbench` 的 `nsh-app-nsh-m3-4aa20876-describe` 链接阶段缺 `libonnxruntime`（`ort-sys` `_OrtGetApiBase`）、独立组件截图与全壳 Flutter 基线存在外框/侧栏维度差异（`Match(<=12)` 为 `43.7%` / `41.2%`），且缺少浅色 Flutter 搜索基线，本轮状态标记为 **`PARTIAL`（非 `VERIFIED`）**。

## 1. 本轮实际变更文件

- 新增：`core/venire_state_core/src/domain/search_workspace.rs`（pure Rust，零 Flutter/FRB/UniFFI/UI 依赖，含 7 组单元测试）
- 修改：`core/venire_state_core/src/domain/mod.rs`（导出 `pub mod search_workspace;`）
- 新增：`nsh/workbench/ext/venire-state-nshm/src/search_workspace.rs`（薄门面桥接 + 2 组集成单测）
- 修改：`nsh/workbench/ext/venire-state-nshm/src/lib.rs`（注册 `mod search_workspace;` 与 `StateFacade::search_workspace`）
- 修改：`nsh/migration/screenshots/group_g_search_real/nsh-m3-icons.shim.ts`（补齐 `EXPLORE`、`PERSON`、`ARROW_DOWNWARD`、`ARROW_UPWARD`、`MOOD` 图标导出）
- 修改：`nsh/migration/screenshots/group_g_search_real/SearchSuiteDesktop.test.tsx`（更新为当前真实文案断言，隔离输出 `r241c_search_desktop_{dark,light}.png`）
- 修改：`nsh/migration/screenshots/group_g_search_real/SearchSuiteMobile.test.tsx`（更新为当前真实文案断言，隔离输出 `r241c_search_mobile_{dark,light}.png`）
- 新增：`nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_dark.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_light.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_dark.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_light.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r241c_search_desktop_dark_4panel.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r241c_search_mobile_dark_4panel.png`
- 新增：`nsh/migration/handoffs/20270101-1412_r241c_hel-to-coordinator_nsh56-search-closure.md`

**未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 命令、退出码与阻塞记录

| 检查项 | 执行环境 | 退出码 | 结果 / 关键输出 |
| --- | --- | ---: | --- |
| `df -h / /Users/glow` | `glow-air` | `0` | `/System/Volumes/Data` 可用 `12Gi`（容量 98%） |
| `/Users/glow/.local/zeron-cli/zeron status` | `glow-air` | `0` | `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654` |
| `zeron tool call run_command --stdin` | `glow-air` | `1` | `Error: HTTP 403: bearer token belongs to a different agent process` → 按规范切换独立 Paseo 终端 |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml search_workspace` | Paseo (`nsh56-verify`) | `0` | `EXIT_CARGO=0`（编译并通过） |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml search_workspace` | Paseo (`nsh56-verify`) | `0` | `test result: ok. 2 passed; 0 failed`（`EXIT_BRIDGE=0`） |
| `build/nsh/nsh-latest/bin/nsh test ... Nsh56SearchDialectContract.test.ts` | Paseo (`nsh56-verify`) | `1` | `nsh-core requires nsh 0.12.0; this is nsh 0.11.1` → 改用 `/Users/glow/.nsh/bin/nsh` (`0.12.0`) |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh56SearchDialectContract.test.ts` / `booruCrossSourceContract.test.ts` | Paseo (`nsh56-verify`) | `1` | `nsh-app-nsh-m3-4aa20876-describe` 链接失败：`ort-sys` 缺少 `libonnxruntime` / `_OrtGetApiBase`（离线未配置 `ORT_LIB_PATH`） |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx` | Paseo (`nsh56-verify`) | `0` | `1 passed, 0 failed (1.8s)`（`EXIT_DESK=0`） |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx` | Paseo (`nsh56-verify`) | `0` | `1 passed, 0 failed (2.1s)`（`EXIT_MOB=0`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `glow-air` | `0` | 成功产出桌面与移动端暗色四联对照图 |

## 3. 原图、四联图与 MAE / Match(<=12) 实测

| 场景 | Flutter 原图 | NSH 原图（本轮实采） | 四联对照图 | MAE | Match(<=12) | 差异分析 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`) | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_dark.png` (`1920×1210`) | `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_desktop_dark_4panel.png` | `23.82` | `43.7%` | 1) 独立组件 harness 不含全壳左侧导航栏与右侧预览面板；2) `venire-state-nshm.mock.ts` 未 mock `widget_board`，顶部多出红字报错横幅 `小组件布局同步失败 · Invalid widget board export` 导致主搜索卡整体下移约 40px；3) 搜索框/图源胶囊/预设/历史青色卡片配色与圆角结构已高度一致 |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`) | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_dark.png` | `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_mobile_dark_4panel.png` | `29.83` | `41.2%` | 同上：`widget_board` mock 缺失导致报错横幅占高并挤占历史卡片首屏高度；图源/媒体胶囊与绿色搜索卡结构已对齐 |
| 桌面浅色 | 缺失 | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_light.png` | 未产出 | N/A | N/A | 缺真实 Flutter 浅色搜索基线，不跨主题混比 |
| 移动浅色 | 缺失 | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_light.png` | 未产出 | N/A | N/A | 缺真实 Flutter 浅色搜索基线，不跨主题混比 |

## 4. 剩余阻塞与下一步建议

1. **宿主 `nsh/workbench` 链接 `ort-sys`**：需配置 `ORT_LIB_PATH` 或开启 `download-binaries` / `disable-linking`，再重跑 `Nsh56SearchDialectContract.test.ts` 与 `search/booruCrossSourceContract.test.ts`。
2. **截图 harness mock 完善**：在 `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts` 中补齐 `widget_board` 响应以消除红色同步错误横幅，并对齐全壳侧栏/预览面板或裁剪基线到纯内容区后重算 `MAE/Match(<=12)`。
3. **TS 侧切换直连 Rust `StateFacade::search_workspace`**：待 `nsh/workbench` 构建打通后，将 `searchBackend.ts`、`searchBackendHelpers.ts` 与 `PtiloSearchBoardWidgets.tsx` 的纯函数逐步替换为调用 `StateFacade.search_workspace`。
4. **补齐浅色 Flutter 搜索基线**：便于完成暗/浅双主题四联图闭环。
