# V29-R241I-HEL-FEAT-NSH5 — Group G · NSH-5 PtiloSearchWorkspace 整页基线交接

- **From**: `group-g`
- **To**: `coordinator`
- **Date**: `2027-01-02T07:10`
- **Task**: `NSH-5` (`backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`, Ordinal `5000`, Priority `high`, Milestone `m-0`)
- **Marker**: `V29-R241I-HEL-FEAT-NSH5`
- **Status**: `PARTIAL / BLOCKED`（**未标为 VERIFIED**：核心视觉差异与 Mock 阻塞已修复，但沙箱内 GUI 截图采样与 `nsh 0.12.0` 运行器均受阻，待具备权限的终端补跑新截图与四联图）

## 一、本轮已完成的代码与 Mock 修复

1. **修复 `小组件布局同步失败 · Invalid widget board export` 顶部红条报错（推高整页 ~60px）**
   - 根因：`nsh/workbench/src/widgetBoardBridge.ts:18` 校验 `typeof result?.json !== "string"`，而 `nsh/migration/screenshots/group_g_search_real/venire-ptilo-native.mock.ts` 缺少 `sync.widget_boards.export` / `sync.widget_boards.import` / `tags.favorites.list` Mock；同时 `venire-state-nshm.mock.ts` 的 `widgetBoard()` 返回空 `items: []`。
   - 修复：
     - `nsh/migration/screenshots/group_g_search_real/venire-ptilo-native.mock.ts`（126 行）：补齐 `sync.widget_boards.export`（返回 `{ json: "{\"widgetBoards\":{}}" }`）、`sync.widget_boards.import`（返回 `{ widgetBoardCount: 1 }`）、`tags.favorites.list`（返回 `{ tags: [] }`）。
     - `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts`（34 行）：`key === "search"` 时返回 `DEFAULT_SEARCH_WIDGET_PLACEMENTS` 的 5 个标准槽位（`search_bar`、`search_preset_bar`、`search_history_pinned`、`search_favorite_tags`、`search_trending_tags`）。

2. **对齐 `搜索小组件看板` 标题栏显隐（匹配 Flutter `tab-search.png`）**
   - 文件：`nsh/workbench/src/PtiloSearchBoardSections.tsx`（853 行）
   - 修改：第 642 行 `hideHeader={!props.customizing}` → `alwaysShowHeader={true}`，确保非编辑态下同样显示 `搜索小组件看板` 与 `[定制布局]` 入口。

3. **挂载桌面端右侧预览侧栏 `SearchBoardPreviewPane`（匹配 Flutter `tab-search.png`）**
   - 文件：`nsh/workbench/PtiloSearchBoardView.tsx`（995 行，保持 `<= 1000` 行红线）
   - 修改：引入并在 `!props.compact && headerMode() !== "local"` 时挂载 `SearchBoardPreviewPane`（空状态显示「尚未选择作品」及收起握把）。

## 二、既有基线与四联图审查结论（未伪造本轮新实测值）

- **参考 Flutter 真机基线**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`（桌面 `1920×1209`，含 `tab-search.png`、`search-edit.png`、`search-filter.png`、`search-local.png`、`search-visibility.png`）。
- **既有 R241C 四联图**（本轮修复前采集，仅供参考）：
  - `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_desktop_dark_4panel.png`（`7740×1265`）
  - `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_mobile_dark_4panel.png`（`2400×1265`，图头实测 `MAE 29.83 | <=12px 41.2%`）
- **尚待后续迭代对齐项**：
  1. `nsh/workbench/search/SearchFilterDialog.tsx`：当前为单列简化版，需按 `search-filter.png` 补齐双栏布局、`已开 N 项` 角标、绿色日期筛选提示、`投稿时间`、`画幅与清晰度`、`作品类别`、`过滤已收藏作品`/`屏蔽疑似违规作品` 开关及 `最终检索词` 预览条。
  2. `search-visibility.png` 对应的 8 源三态显隐配置弹窗（`pixiv`, `all_prisma`, `pawchive`, `kemono`, `coomer`, `danbooru`, `gelbooru`, `e621`）。
  3. `PtiloSearchBoardWidgets.tsx` 移动端 `搜索历史与置顶` 工具条防换行（当前 `清空` 掉至第二行）。
  4. `search-edit.png` 小组件编辑态浮层工具条（外观 / `↑↓` / 尺寸切换）与顶部 `恢复默认` + `完成编辑` 布局。

## 三、验证命令、退出码与阻塞证据

| 命令 | 退出码 | 结果 / 阻塞原因 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`，`Mode: synced` |
| `zeron tool list` | 非 0 | `HTTP 403: bearer token belongs to a different agent process`（`ZERON_RUN_FILE` 绑定父进程） |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（stderr 报错） | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`（沙箱拦截执行） |
| `ls -la /Users/glow/.local/paseo-cli/node_modules/.bin/paseo` | 非 0 | `Operation not permitted` |
| `ls -la /Users/glow/.nsh/bin` | 非 0 | `Operation not permitted` |
| `nsh test --target macos --offline SearchSuiteDesktop.test.tsx`（`build/nsh/nsh-latest/bin/nsh 0.11.1`） | `1` | 60s 超时：`open("./SearchSuiteDesktop.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`com.apple.hiservices-xpcservice` Connection Invalid（沙箱拦截 macOS GUI/XPC） |
| `CARGO_TARGET_DIR=... nsh test --target macos --offline nsh/workbench/search/searchClosure.test.ts` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `wc -l`（本轮改动 4 个文件） | `0` | `PtiloSearchBoardView.tsx`: 995，`PtiloSearchBoardSections.tsx`: 853，`venire-ptilo-native.mock.ts`: 126，`venire-state-nshm.mock.ts`: 34 |
| `df -h / /Users/glow` | `0` | `/dev/disk3s5`: `460Gi` 总容量，`423Gi` 已用，`8.5Gi` 可用（`99%`） |

## 四、剩余步骤（交由无沙箱终端 / 调度者执行）

1. 使用 `nsh 0.12.0`（或升级 `build/nsh/nsh-latest/bin/nsh`）在非沙箱终端 / Paseo 终端中重新运行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target <nsh-0.12.0> test --target macos --offline nsh/migration/screenshots/group_g_search_real/SearchSuiteDesktop.test.tsx`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target <nsh-0.12.0> test --target macos --offline nsh/migration/screenshots/group_g_search_real/SearchSuiteMobile.test.tsx`
2. 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 重新产出桌面与移动端 Dark 四联图并记录修复后 `MAE` / `Match(<=12px)`。
3. 关注磁盘剩余空间仅 `8.5Gi (99%)`，避免无上限冷编译填满磁盘。
4. 按上文第二节继续补齐 `SearchFilterDialog.tsx` 双栏、`search-visibility.png` 8 源显隐弹窗与移动端工具条防换行，直至 `Match(<=12px) >= 95%` 后再标 `VERIFIED`。

## 五、未触碰红线确认

- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- 未触碰 Telegram、远程浏览器或 Quill 会话。
