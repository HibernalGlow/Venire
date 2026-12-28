# R57 Handoff: 【V28-R57-NSH67-DETAIL-REAL-WIRING】

- **时间**：2026-12-28
- **状态**：`PARTIAL`（全功能接线、空态/错误态、静态零硬编码色审计、`tsc --noEmit` 过滤零错误及单测文件已完成；因本地环境未找到 `nsh` 可执行文件且 `zeron` IPC 未监听 `127.0.0.1:27654`，未执行 `nsh check --offline`、`nsh test --offline` 及四联图像素对比，缺证据不标 `VERIFIED`）
- **卡片**：`NSH-67` 详情页动态颜色全量接入与全功能闭环修复
- **禁止路径核对**：未改动 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 逐项核对与补齐矩阵

| 功能项 | 核对结果与接线实现 |
| --- | --- |
| 动态颜色 100% | 扫描 `nsh/packages/venire-ui/src/components/detail/` 全量 87 文件：所有 `.tsx` 业务组件均为 `0` 硬编码 hex（仅 `detail_tokens.ts` 保留静态 fallback 常量，`PtiloImageDetailPage` 经 `detailSchemeFromExpressiveColors(theme().colors, props.isDark())` 实时继承动态色） |
| 收藏 / 关注 / Keep / 稍后看 | 保留并完整透传至 `VenireDetailIdentityActionCard` 与移动端 `VenireControlDial` |
| 多图轮播（复用 `VenireGlobalCarousel`） | `PtiloDetailMediaStage` 多图场景（`pageCount > 1`）改用 `VenireGlobalCarousel`，透传 `onPreloadPageIndices`、`error` + `errorRetryLabel` + `onRetry`、`emptyLabel`、`showArrows`、`showThumbnails`、`indicatorMode="dots"`，保留自定义画布 `renderSlide` 与双击缩放 |
| 缩放 / 旋转 | 新增显式缩放控制条（`−` / `100%` 重置 / `+` / `90°` 旋转），复用 `clampPtiloDetailZoom`、`resolvePtiloDetailDoubleTapZoom`、`stepPtiloDetailRotation` 并补齐 `localRotation` / `onRotationChange` |
| 标签点击与分组折叠 | `case "tags"` 升级复用 `PtiloDetailTagGroups`（按分类折叠、译名/原语与 `isTranslated` 双向联动、多选/复制/合并搜索/批量收藏/批量屏蔽），保留空标签态 `暂无标签` |
| 评论区加载 / 回复 / 点赞 / 发送 | `PtiloDetailCommentsList` 接入 `PtiloDetailCommentsPane`（传交互回调或 `commentsFloors` 时启用完整楼中楼回复展开/加载、点赞、发送、加载更多、加载态、错误态+重试、空态） |
| 画师作品与相关推荐 | `PtiloArtworkDetailData` 新增可选 `artistWorks` / `relatedWorks`；`PtiloDetailMediaModules` 新增 `PtiloDetailArtworkShelf` 并接通 `case "artistMore"` 与 `case "related"`（含点击跳转、空态、错误态+重试） |
| 翻译开关 | 保持身份操作卡翻译开关接线，并与 `PtiloDetailTagGroups` 的 `displayMode`（`translated`/`original`）双向同步 |
| 左右滑动手势 | 当传入 `onStepArtwork` 或 `artworkCount > 1` 时，使用 `PtiloDetailSwipeContainer` 包裹 `mainStage`（左右切换、边界回弹提示、键盘 `ArrowLeft`/`ArrowRight`/`Escape`） |
| 4 形态常驻侧栏与顺序自定义 | 新增 `enableSidebarModes` 接入 `PtiloDetailSidebarModes`（`floatingCenter`/`fullFloating`/`dockedLeft`/`dockedRight` + 展开/收起 + 占位 + 宽度联动）；`PtiloDetailInspectorPanel` 接入 `PtiloDetailModuleOrderCustomizer`（`onPersistModuleOrder` 输出 `~/.freya/` 序列化 JSON） |

## 修改与新增文件清单

| 文件路径 | 行数 | 审计状态 |
| --- | ---: | --- |
| `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts` | 536 | `[OK]`（仅静态 fallback 表含 hex，新增 `DetailRelatedArtworkItem` 与可选字段） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx` | 761 | `[OK]`（`hex=0`, `svg=0`, `numberOfLines=0`） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx` | 383 | `[OK]`（`hex=0`, `svg=0`, `numberOfLines=0`） |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` | 743 | `[OK]`（`hex=0`, `svg=0`, `numberOfLines=0`） |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailWiring.test.tsx` | 159 | `[OK]`（新增 NSH-67 全功能契约单测） |

## 已执行验证与结果

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running`, `IPC: not listening on 127.0.0.1:27654`）
- **静态硬编码色与卫生审计**（python3）：退出码 `0`，3 个业务 `.tsx` 文件 `hex=0` / `svg=0` / `numberOfLines=0`，全部 `<= 1000` 行
- **TypeScript 过滤校验**（`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`）：退出码 `0`，全部修改及复用模块（含 `components/carousel/` 与 `components/detail/`）零报错
- **阻塞项**：`nsh` 二进制在当前 shell PATH 及 `~/.nsh` / `~/.cargo/bin` / `~/.local/bin` 均未找到；`zeron` IPC 未监听。

## 宿主机补跑验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
nsh check --offline
nsh test --offline ../packages/venire-ui/src/components/detail/PtiloImageDetailWiring.test.tsx
# 四联图对比（待宿主机启动 Flutter 与 NSH 并采集同尺寸同主题截图后执行）：
uv run --no-project --with pillow python ../migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_quad.png> "NSH-67 Detail Parity"
```
