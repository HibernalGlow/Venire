# V28-IMPL-NSH9-ME-DECOMPOSE-R43 — Group E Library/Me 公共卡片辅助下沉与双页 `<= 1,000` 行拆解

- **日期**: 2026-12-28 17:53
- **发起**: Group E（NSH-9）
- **状态**: `In Progress` / `PARTIAL`（本机沙盒仍拦截 `nsh` CLI 与 IPC，未执行真实截图/运行态 MAE，仅完成代码拆解、断言补充与静态/`tsc` 核验）
- **禁区核查**: 未执行 `git commit`，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`*.gen.tsx`。

## 1. 公共辅助下沉

- 新建 `nsh/packages/venire-ui/src/components/me/me_card_helpers.ts`（68 行），集中承载两页复用的纯辅助函数与类型：
  - `MeGradientPalette`
  - `resolveMeFallbackGradients`
  - `truncateMeLabel`
  - `resolveMeSafeAreaTop`
  - `resolveMeGridColumns`
  - `chunkMeIntoColumns`
- 在 `nsh/packages/venire-ui/src/components/me/index.ts`（77 行）统一 re-export。

## 2. 双页拆解结果（全部严格 `<= 1,000` 行）

| 文件 | 拆解前 | 拆解后 | 职责 |
|---|---:|---:|---|
| `nsh/packages/venire-ui/src/components/me/me_card_helpers.ts` | — | **68L** | 两页共享渐变/截断/安全区/网格列数纯辅助 |
| `nsh/packages/venire-ui/src/components/me/index.ts` | — | **77L** | `components/me/` 统一导出与 re-export |
| `nsh/workbench/pages/PtiloMePage.tsx` | 1,587L | **933L** | 主状态编排、头部与共享 `boardProps` 调度 |
| `nsh/workbench/pages/ptilo_me_page_parts.tsx` | — | **361L** | 图标常量、数据转换工具与快捷入口/直达磁贴子组件 |
| `nsh/workbench/pages/ptilo_me_page_board.tsx` | — | **490L** | `MePhoneBoard`、`MeDesktopCompactBoard`、`MeExpandedWidgetsBoard`、`MeControlGroupStrip` |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | 1,782L | **941L** | 书库主状态、左侧栏、头部、筛选条、批量栏与瀑布流网格 |
| `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` | — | **392L** | 默认夹具、排序/时间标签、格式化函数与 `LibraryArtworkCard` |
| `nsh/workbench/pages/ptilo_library_page_sections.tsx` | — | **605L** | 镜像控制卡、画单、保险箱、历史、缓存与站点标签面板工厂 `createLibraryExtractedSections` |

## 3. 测试断言补充

- `nsh/workbench/MeShowcase.test.tsx`：追加 R43 回归段，在 `1280×860` 桌面视口下验证 `NEXT_STATE`×2 后 `TOGGLE_ALL_WIDGETS` 展开/收起往返（核验 `插画卡片 · 瀑布流`、`快速回顾`、`跟随系统`、`收藏 30`）。

## 4. 验证记录

- **行数检查 (`wc -l`)**: 8 个关联文件合计 3,867 行，单个文件最大 941 行，全部 `<= 1,000` 行上限。
- **静态规范扫描 (`grep -En '#[0-9A-Fa-f]{3,8}|numberOfLines|<svg|data:image/svg|rounded-filled'`)**: 零活跃违规（仅 `PtiloLibraryPage.tsx:62` 一行注释说明规避 `nsh-m3/icons/rounded-filled`）。
- **TypeScript 校验 (`tsc --noEmit -p nsh/workbench/tsconfig.json`, 过滤环境级 `nsh-m3/icons/rounded` paths 噪音)**: **`ZERO_R43_TSC_ERRORS`**。
- **运行态阻塞说明**: 沙盒中 `/Users/glow/.local/bin/nsh --version` 返回 `Operation not permitted`，Zeron IPC 未监听；请在宿主机终端运行实机测试与截图核验。

## 5. 宿主机实跑命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && \
  /Users/glow/.local/bin/nsh test ./MeShowcase.test.tsx ./MeStripParityShowcase.test.tsx
```
