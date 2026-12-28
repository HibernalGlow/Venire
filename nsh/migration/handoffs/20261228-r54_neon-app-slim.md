# R54 Handoff — `nsh/workbench/App.tsx` 安全拆分瘦身（V28-NEON-APP-SLIM-R54）

- **日期**：2026-12-28
- **目标**：将 `nsh/workbench/App.tsx`（原 `1,283` 行，超过 `1,000` 行红线）安全拆分瘦身至 `<= 600` 行，抽离 `DesktopDetailSidebarHost`、回退示例数据 `FALLBACK_*`、`PtiloExpressiveSlimRail`、顶栏/导航辅助、工作区页面路由与 Rust 后端流控制器到 `nsh/workbench/src/` 独立子模块，保持全部既有行为与 `App.tsx` 导出（`export function App()` + `mount(App)`）不变。
- **瘦身结果**：`nsh/workbench/App.tsx` 从 **`1,283` 行降至 `403` 行**（净减 `880` 行 / `-68.6%`，满足 `<= 600` 行目标与 `<= 1,000` 行红线）；所有子模块均 `<= 333` 行。
- **边界遵守确认**：严格保持原源码认领边界，未修改 `vendor/`、`flutter/`、`nsh/workbench/ext/venire-ptilo-native/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。

## 1. 拆分模块清单与行数

| 文件路径 | 行数 | 职责与核心导出 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | **403**（原 1,283） | 顶层壳层装配、响应式断点切换、`VenireExpressiveThemeProvider` 注入、侧栏/悬浮 Dock/Popover/顶栏定制弹窗宿主；保留 `export function App()` 与 `mount(App)` |
| `nsh/workbench/src/appFallbackData.ts` | 111 | 回退示例数据与封面资源：`FALLBACK_COVERS`、`INITIAL_BUBBLES`、`FALLBACK_TRENDING_TAGS`、`FALLBACK_ARTWORKS` |
| `nsh/workbench/src/PtiloExpressiveSlimRail.tsx` | 108 | 窄版 Expressive 橄榄绿桌面导航轨：`PtiloExpressiveSlimRail`、`PtiloExpressiveSlimRailProps` |
| `nsh/workbench/src/appNavHelpers.ts` | 151 | 顶栏与导航辅助：`PtiloShellNavId`、`TOP_CUSTOMIZER_ACTION_METAS`、`normalizeNavId`、`toFeedTabKey`、`resolveShellPageTitle`、`buildShellTopBarActions` |
| `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | 165 | 桌面端详情侧栏/浮窗宿主与通用详情视图宿主：`DesktopDetailSidebarHost`、`PtiloDetailViewHost`（全程保持 NSH 细粒度信号响应，无顶层一次性求值） |
| `nsh/workbench/src/AppWorkspacePages.tsx` | 183 | 桌面/移动共用工作区页面路由分发组件：`AppWorkspacePages`、`RemoteSearchOptions`（使用 JSX 内联条件分支保持 `selectedNav()` 细粒度响应式切换） |
| `nsh/workbench/src/appBackendController.ts` | 333 | Rust 原版后端启动、Feed/推荐标签拉取、远程图片缓存水合、收藏/关注/Keep/详情加载与远程搜索控制器：`createAppBackendController` |

## 2. 验证命令、退出码与阻塞明细

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| 行数统计 | `wc -l nsh/workbench/App.tsx nsh/workbench/src/*.ts*` | `0` | `App.tsx = 403`（`<= 600`），其余 6 模块 `108`–`333` 行 |
| Bun TSX 转译与导出校验 | `bun -e 'new Bun.Transpiler({ loader: "tsx" })...'`（7 文件） | `0` | **7/7 全部通过**，`App.tsx` 导出 `[App]`，全部子模块导出完整 |
| 静态导入/响应式审计 | Python 脚本核对相对导入、行数与 `class={() =>` 禁用模式 | `0` | `STATIC_AUDIT_ALL_OK= True`，`missing_imports=[]`，`bad_class=0` |
| NSH 离线全量检查 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline`（nightly toolchain，Cwd `nsh/workbench`） | `1` | **外部并行改动阻塞（非本任务范围）**：`venire-novel-nshm` 通过（4.8s），但在 `venire-ptilo-native` 阶段因既有未提交改动报错退出：`nsh/workbench/ext/venire-ptilo-native/src/lib.rs:94:8 error[E0063]: missing field 'storage_mode' in initializer of 'AndroidFreyaEnvPlan'`，导致尚未进入 TypeScript 阶段 |

## 3. 状态结论与剩余步骤

- **状态结论**：本次重构本身静态/转译/导出/行数全部达标；但因跨组并行改动导致的 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs:94` 编译失败阻塞了 `nsh check --offline` 进入 TypeScript 检查阶段，且本轮未采集真实 Flutter/NSH 四联图对比，**不标为 `VERIFIED`**。
- **剩余步骤（供调度者/对应 Rust 认领组跟进）**：
  1. 修复 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs:94` 缺失的 `AndroidFreyaEnvPlan.storage_mode` 字段。
  2. 在 `nsh/workbench/` 补跑 `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline` 确认 **0 错误**，并补跑 `nsh test App.test.tsx`。
