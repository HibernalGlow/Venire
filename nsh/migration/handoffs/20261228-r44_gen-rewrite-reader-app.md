# V28-GEN-REWRITE-READER-APP-R44 — Reader 与 App 全部 11 个 `.gen.tsx` 原地重写

- **日期**: 2026-12-28
- **状态**: `In Progress` / `PARTIAL`（本机沙盒仍拦截 `/Users/glow/.local/bin/nsh` 与 Zeron IPC `127.0.0.1:27654`，未采集运行态截图与四联图 MAE，已完成全部 11 文件源码重写、静态审计与 `tsc --noEmit` 校验）
- **禁区核查**: 未执行 `git commit`，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`。

## 1. 重写文件清单（11 / 11）

| 文件 | 重写前行数 | 重写后行数 | 消除 `⟦nX⟧` 数 | 保留导出与关键功能还原 |
|---|---:|---:|---:|---|
| `nsh/packages/reader-kit/src/reader/ptilo_feed_navigation_controls.gen.tsx` | 187L | **239L** | 21 | 完整保留全部 9 个 `Tree_*` 导出；还原续看横幅卡片、关闭状态、`PagerScope` 包装与带页码校验的快速跳页弹窗 |
| `nsh/packages/reader-kit/src/reader/ptilo_manga_reader_view.gen.tsx` | 81L | **252L** | 5 | 保留 `Tree__PtiloMangaReaderViewState_build` / `_buildFallbackReader`；还原 Rossi 宿主插槽、翻页/条漫双模式、上下页导航、`safeAreaBottom` 避让与图片翻译提示 |
| `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.gen.tsx` | 112L | **320L** | 17 | 保留 `Tree_showPtiloNovelMergeStudioSheet` / `Tree__NovelDownloadStudioState_build`；还原单本/按系列/逐篇合并模式、`skipFailed` 筛选、目录/书名输入、勾选全选与线性进度条 |
| `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.gen.tsx` | 70L | **216L** | 7 | 保留 `Tree__PtiloNovelReaderViewState_build` / `_buildFallbackReader`；还原 Fushi 宿主插槽、字号 `A-/A+` 调节、分段排版、`Each` 函数 `key`、章节切换与安全区避让 |
| `nsh/packages/reader-kit/src/reader/ptilo_novel_series_workspace_host.gen.tsx` | 169L | **244L** | 13 | 保留全部 3 个 `Tree_*` 导出；还原本地 TXT 导入弹窗、系列选择列表、空态引导与批量合并入口 |
| `nsh/packages/reader-kit/src/reader/ptilo_novel_workspace_view.gen.tsx` | 66L | **217L** | 1 | 保留 `Tree__PtiloNovelWorkspaceViewState_build`；还原加载/错误重试/正文回退与右上角悬浮操作胶囊（收藏切换、下载、更多菜单） |
| `nsh/packages/reader-kit/src/reader/ptilo_reader_handoff.gen.tsx` | 26L | **177L** | 0 | 保留全部 3 个 `Tree_*` 导出；还原 `PtiloRossiHandoffContext`（直接使用 NSH `Context` accessor API）与 Rossi/Fushi 交接宿主卡片 |
| `nsh/packages/reader-kit/src/reader/ptilo_resume_progress_banner.gen.tsx` | 27L | **91L** | 1 | 保留 `Tree__PtiloResumeProgressBannerState_build`；还原可关闭的继续浏览进度锚点横幅与「继续浏览」「清除进度锚点」回调 |
| `nsh/workbench/src/app/main.gen.tsx` | 65L | **222L** | 1 | 保留全部 4 个 `Tree_*` 导出；还原独立应用壳、启动失败恢复页（含可滚动堆栈与重试）与 Android 存储权限弹窗 |
| `nsh/workbench/src/app/ptilo_app.gen.tsx` | 24L | **143L** | 0 | 保留全部 3 个 `Tree_*` 导出；还原主工作台、独立窗口工作台与嵌入面板（`topInset`/`titleBarStyle`）三态挂载 |
| `nsh/workbench/src/app/ptilo_locale_host.gen.tsx` | 16L | **79L** | 0 | 保留 `Tree_PtiloLocaleHost_build`；还原 `PtiloLocaleContext`（`zh-CN`/`en-US`/`ja-JP`），支持受控与非受控 locale |
| **合计** | **843L** | **2,200L** | **66** | 全部单文件严格 `<= 1,000` 行（最大 320L） |

## 2. 校验结果

- **静态规范扫描（11 文件）**：
  - `grep -En '⟦n[0-9]+⟧|bulk_emit\.py|key="index"|props\.scope\?|#[0-9A-Fa-f]{3,8}|numberOfLines|<svg|data:image/svg'` → **`ZERO_VIOLATIONS`**
  - `grep -En 'onErrorContainer|errorContainer|useContext|colors\.scrim'` → **`ZERO_INVALID_TOKENS`**
- **TypeScript 校验**：
  - `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `src/app/`、`reader-kit/src/reader/` 与环境级 `nsh-m3/icons/rounded` paths 噪音）→ **`ZERO_R44_WORKBENCH_TSC_ERRORS`**
  - 已修正 `main.gen.tsx` 的 `VenireResolvedColors` token（改为 `surfaceContainerHigh` / `surfaceContainerHighest` / `error`）及 `ptilo_locale_host.gen.tsx` / `ptilo_reader_handoff.gen.tsx` 的 NSH `Context` 调用方式（`PtiloLocaleContext()` / `PtiloRossiHandoffContext()`）。
- **主题与组件规范**：全部 11 文件均采用 `nsh-m3` 语义组件与 `useVenireExpressiveTheme()` 动态语义色，无旧硬编码色值、无假数据兜底遮盖逻辑。

## 3. 阻塞说明与剩余步骤

- `zeron status` 输出：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
- `nsh` CLI 在当前沙盒环境中不可用（此前已确认 `Operation not permitted`），因此本轮无法在沙盒内执行真实渲染截图与 `compare_parity.py` 四联图 MAE 对比，未标记为 `VERIFIED`。
- 待 IPC / 宿主机终端恢复后：
  1. 为 `nsh/packages/reader-kit/` 补充独立测试 harness 并运行 `nsh test`；
  2. 采集原版 Flutter 与 NSH 同尺寸/同主题/同状态截图，调用 `nsh/migration/tools/compare_parity.py` 生成四联图并回填 MAE 与 `Match(<=12)`。
