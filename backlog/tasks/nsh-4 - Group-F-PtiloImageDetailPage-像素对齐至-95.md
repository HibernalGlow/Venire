---
id: NSH-4
title: '[Group F] PtiloImageDetailPage 像素对齐至 >=95%'
status: In Progress
assignee:
  - '@group-f'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-f
  - parity
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/detail/
  - nsh/workbench/DetailParityShowcase.tsx
priority: high
ordinal: 4000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（REAL_BASELINE_COMPARED）。Wide Dark 已达 93.5%，Energy Dark/Light 受并发改动回退，需收敛样式与布局使全模式 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Wide Dark、Energy Dark、Energy Light 4-Panel Match(<=12px) 均 >= 95%
- [ ] #2 保持 ~/.freya 真实工具栏与模块顺序默认配置
- [x] #3 DetailShowcase 与 DetailParityShowcase 无头测试全绿
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28 双端与自定义系统升级记录（2026-12-28，状态保持 `In Progress` / `PARTIAL`）

> 诚实状态说明：在获得同尺寸 `4-Panel` `Match(<=12px) >= 95%` 实证前，本卡保持 `In Progress`（不虚标 `VERIFIED`），AC #1 未勾选。

### 已落盘能力与文件
- **自定义纯 TS 契约**：`nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`（595 行，零运行时依赖；含 `~/.freya/` 键名 `PTILO_DETAIL_FREYA_KEYS`、桌面 6 态/移动 3 态、工具栏显隐与排序、模块顺序与隐藏、`VenireControlDial` 绑定、`VenireNonModalSideDrawer` 宽度边界及编解码/钳位纯函数）。
- **核心详情页双端重构**：`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（860 行，≤ 1000 行）
  - 接入 `VenireExpressiveThemeProvider`（`nsh-m3@0.3.3` `ThemeProvider`）与通用 M3 原语（`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`、`Slider`、`Switch`、`nsh-m3/icons/rounded`）。
  - 桌面端（`wideLayout === true`）：挂载 `VenireNonModalSideDrawer` 非模态侧栏（`customize` / `comments` 双面板，实时响应 `desktopInspector (340)` / `landscapeSplit (320)` 与宽度调节）。
  - 移动端（`wideLayout !== true`）：挂载 `VenireControlDial` 扇形转盘（12 个详情动作绑定）与流内零遮罩展开面板。
  - 顶栏 `detail-toolbar` 按 `activeZone().toolbarActions` 过滤并按实时顺序渲染；空评论显式展示「暂无评论」空态；`likes` 缺失显示 `"—"`。
- **独立 Inspector 面板拆分**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx`（349 行）
  - 接入 `nsh-m3@0.3.3` `Slider` 实时调节侧栏宽度（`220`～`440px`，`step={10}`）。
  - 打通 `toolbarActions` 上移/下移/显隐与 `moduleOrder` 上移/下移/显隐交互，含 `detail.toolbarCustomization` 尾注与「重置默认」。
- **硬编码色值清零**：
  - `PtiloImageDetailPage.tsx`、`PtiloDetailInspectorPanel.tsx`、`VenireDetailIdentityActionCard.tsx`（清理 `#3186FF` / `#0096FA`）均已核验 `hex=[]`、`uni=[]`。
  - `DetailLaneBPrimitives.tsx` 增加可选 `spineColor` 语义覆盖并核实 `TextStyle.numberOfLines` 在 `nsh 0.11.1` 为合法属性。
- **独立预览沙盒与回归测试**：
  - `nsh/workbench/DetailCustomizerPreviewShowcase.tsx`（634 行，已补齐 `mount(DetailCustomizerPreviewShowcase);` 与 `preset="emeraldMist"`）。
  - `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（149 行，含契约默认值/钳位/round-trip 单测与双端切换回归）。
  - `nsh/workbench/DetailParityShowcase.test.tsx`（补齐 `sideDrawer` 显隐/宽度切换、移动 `VenireControlDial` 交互与 `toolbarActions` 排序 round-trip 断言）。

### 总控复验与未完缺口
- 总控已确认：`detail_customizer_contract.ts`、`PtiloImageDetailPage.tsx`、`VenireDetailIdentityActionCard.tsx`、`PtiloDetailInspectorPanel.tsx` 与 `DetailCustomizerPreviewShowcase.tsx` 全仓 `nsh check --offline` **`0 errors, 0 warnings`**；`DetailShowcase`、`DetailRealShowcase`、`DetailParityShowcase`、`DetailCustomizerPreviewShowcase` 已有全绿回归基线（`V28-DETAIL-ORDER-R3` 与 `V28-DETAIL-R2-DEEP` 新增用例待总控最后统一复跑确认）。
- 未完缺口（AC #1 仍待补齐）：
  - 需完成 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` 同尺寸 `4-Panel` `Match(<=12px) >= 95%` 实测（含 Wide Dark、Energy Dark、Energy Light）。
  - 需接入 `nsh/workbench/src/ptilo/imageDetail.ts` 真实会话状态机（懒加载窗口、`retryImage`、`comments: Load` 失败重试态）。
  - `detail_real/` 中剩余 4 个文件的 Unicode 伪图标与 `PtiloRealDetailPreviewCards.tsx` 硬编码色值待后续 Wave 收敛。

### 相关 handoffs
- `nsh/migration/handoffs/20261228-1255_group-page-me-to-coordinator_v28-prep-detail-neon-r1.md`
- `nsh/migration/handoffs/20261228-1311_group-page-me-to-coordinator_v28-detail-prep-clean-r2.md`
- `nsh/migration/handoffs/20261228-1329_group-page-me-to-coordinator_v28-detail-schema-r5.md`
- `nsh/migration/handoffs/20261228-1335_group-page-me-to-coordinator_v28-detail-preview-r6.md`
- `nsh/migration/handoffs/20261228-1339_group-page-me-to-coordinator_v28-detail-fix1line-r7.md`
- `nsh/migration/handoffs/20261228-1344_group-page-me-to-coordinator_v28-detail-mount-r8.md`
- `nsh/migration/handoffs/20261228-1352_group-page-me-to-coordinator_v28-detail-prevtest-r9.md`
- `nsh/migration/handoffs/20261228-1354_group-page-me-to-coordinator_v28-detail-fixtest-r10.md`
- `nsh/migration/handoffs/20261228-1405_group-page-me-to-coordinator_v28-neon-detail-r1.md`
- `nsh/migration/handoffs/20261228-1408_group-page-me-to-coordinator_v28-detail-r2-deep.md`
- `nsh/migration/handoffs/20261228-1412_group-page-me-to-coordinator_v28-detail-order-r3.md`
- `nsh/migration/handoffs/20261228-1416_group-page-me-to-coordinator_v28-detail-card-r4.md`

## V28-CORE-DETAIL-R2 布局边界与排版打磨（2026-12-28，状态保持 `In Progress` / `PARTIAL`）

- **`PtiloImageDetailPage.tsx`（864 行）**：
  - 桌面端 `VenireNonModalSideDrawer` 的 `width` 改为直接传入钳位值 `drawerWidth()`（原直接传未钳位 `currentConfig().sideDrawer.width`），保证外部或异常持久化配置下仍严守 `220..440px` 与 `maxContainerWidth` 边界。
  - 顶栏 `detail-toolbar` 增加标题容器 `flexShrink: 1, minWidth: 0` 与标题 `textOverflow: "ellipsis"`，右侧操作区加 `flexShrink: 0`；移动端窄屏 `Chip` 精简为 `${artwork.pageCount}P`（桌面端保留 `${artwork.pageCount}P · ${artwork.resolution}`），防止 390px 窄屏顶栏拥挤溢出。
  - 移动端 `VenireControlDial` 安全边距由 `left-[8px] bottom-[8px]` 微调为 `left-[12px] bottom-[16px]`。
- **`DetailLaneBPrimitives.tsx`（414 行）**：
  - `LaneBMiniPill` 紧凑化：`paddingVertical: 3→2`、`lineHeight: 16→14`。
  - `LaneBBentoSurface` 提取 `const bentoStyle = () => resolveDetailBentoStyle(...)` 消除重复计算。
- **静态核查**：`PtiloImageDetailPage.tsx`、`DetailLaneBPrimitives.tsx`、`PtiloDetailInspectorPanel.tsx` 均 `hex=0`、`uni=0`、括号配平（exit `0`）。
- **阻塞（未标 `VERIFIED` 原因）**：沙箱无 `cargo metadata`，待宿主机复跑 `nsh check --offline`、`DetailShowcase`/`DetailParityShowcase`/`DetailCustomizerPreviewShowcase` 及同尺寸 `4-Panel` `Match(<=12px) >= 95%` 对比。
- **详单**：`nsh/migration/handoffs/20261228-1540_group-page-me-to-coordinator_v28-core-detail-r2.md`。

## V28-CORE-NSH4-DETAIL-R23 双端钳位/无障碍/空态审计与边界测试（2026-12-28，状态保持 `In Progress` / `PARTIAL`）

- **`PtiloImageDetailPage.tsx`（888 行）**：
  - 静态扫描 **`code_hex=0, nol=0, svg=0, a11y=6`**；桌面端 `VenireNonModalSideDrawer` 使用钳位值 `width={drawerWidth()}`，顶栏 `detail-toolbar` 具备 `flexShrink: 1, minWidth: 0`、`textOverflow: "ellipsis"` 与移动端精简 `Chip`；移动端 `VenireControlDial` 位于 `left-[12px] bottom-[16px]` 并配合 `pb-[72px]` 避让。
  - 新增 `tags` 模块空态保护：`artwork.tags.length === 0` 时展示「暂无标签」，与「暂无评论」及缺失封面占位卡片对齐。
- **`detail_customizer_contract.ts`（595 行）**：静态扫描 **`code_hex=0, nol=0, svg=0`**，`wideBreakpointPx` 钳位 `[640, 1600]`，`maxContainerWidth` 钳位 `[480, 3840]`，`sideDrawer.width` 钳位 `[220, clamp(maxContainerWidth * 0.52, 220, 440)]`。
- **`nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`**：新增 `sideDrawer width clamping, wideBreakpointPx bounds & empty/error fallback guards (NSH-4 R23)`，覆盖窄容器（`200→480px`, 抽屉 `400→250px`）、下界（`80→220px`）、`wideBreakpointPx`（`300→640px`）、空 `radialActions` 回退、`NaN` 半径/超大按钮尺寸钳位及缺失 `contextOverrides` 回退至 `globalZone`。
- **详单**：`nsh/migration/handoffs/20261228-1705_worker-to-coordinator_core-nsh4-detail-r23.md`。
- **阻塞与状态**：沙箱无 `nsh` CLI（未伪造 `nsh check` / `nsh test`），仍保持 **`In Progress` / `PARTIAL`**。

## V28-BIG-NSH4-DETAIL-R28 全闭环深化（2026-12-28，状态保持 `In Progress` / `PARTIAL`）

- **`detail_customizer_contract.ts`（667 行）**：新增纯函数 `clampPtiloDetailSideDrawerWidth(requestedWidth, maxContainerWidth)` 与 `resolvePtiloDetailToolbarOverflow(actions, containerWidthPx, isWide)`，统一桌面侧栏宽度钳制与窄屏工具栏 `primary`/`overflow` 重排边界。
- **`DetailLaneBPrimitives.tsx`（527 行）**：为 `LaneBBentoSurface` 补充 `accessibilityLabel`；新增语义化可访问 `LaneBStatusNotice` 原语（支持 `neutral` / `error` 双态、图标与可选重试动作）。
- **`PtiloImageDetailPage.tsx`（970 行，≤ 1000 行）**：
  - 接入 `sessionError` / `onRetrySession` 会话级错误重试横幅、`isCommentsLoading` / `commentsError` / `onRetryComments` 评论加载与失败重试态、以及 `coverLoadError` / `onRetryCover` 缺失封面占位卡片（复用 `nsh-m3@0.3.3` `<Button variant="tonal">` 与 `<LoadingIndicator>`）。
  - 桌面端 `drawerWidth()` 接入 `clampPtiloDetailSideDrawerWidth`；顶栏 `detail-toolbar` 接入 `resolvePtiloDetailToolbarOverflow` 防止窄屏裁剪核心动作；移动端 `VenireControlDial` 外层补齐 `accessibilityLabel`。
  - 静态核验：**零硬编码 hex / `rgba(` / `numberOfLines` / `<svg`**，`accessibilityLabel` 由 `6` 增至 **`11`**（`DetailLaneBPrimitives.tsx` 为 **`5`**）。
- **测试扩充**：
  - `DetailCustomizerPreviewShowcase.test.tsx`（264 行）：新增 `R28 sideDrawer clamp helper & toolbar reflow boundaries across Dark/Light/Energy`。
  - `DetailParityShowcase.test.tsx`（143 行）：新增 `R28 DetailParityShowcase covers Dark/Light/Energy schemes & dual desktop/mobile reflow`。
- **实测校验**：
  - `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 5 个目标文件）：**`NO_DETAIL_TSC_ERRORS`**（exit `0`）。
  - `nsh test --offline --target macos DetailCustomizerPreviewShowcase.test.tsx DetailParityShowcase.test.tsx`：**`error File exists (os error 17)`**（`EXIT_CODE=1`）。
- **详单**：[`20261228-0040_group-detail-to-coordinator_nsh4-detail-r28.md`](../../nsh/migration/handoffs/20261228-0040_group-detail-to-coordinator_nsh4-detail-r28.md)。

## V28-BIG-NSH4-DETAIL-ERR-R30 会话错误重试与全目录审计（2026-12-28，状态保持 `In Progress` / `PARTIAL`）

- **`nsh/packages/venire-ui/src/components/detail/` 全量手写组件审计**：16 个手写文件（排除 `detail_tokens.ts` 令牌表与 `.gen.tsx`）硬编码 hex / `rgba(` / `<svg` / `numberOfLines` 扫描结果为 **`0`**（`ZERO_VIOLATIONS_EXCL_TOKENS`）。
- **`nsh/workbench/src/ptilo/imageDetail.ts`（189 行）**：
  - 修复 `install()` 在 `pageCount === 0` 时可能算出 `page = -1` 的边界缺陷。
  - 修复 `loadDetail().catch()` 对 `data()!` 的非空断言风险。
  - `retryImage(index)` 增加负索引/整数守卫与 `queue` 去重。
  - 新增 `retrySession()` / `retryComments()` 与 `PtiloImageDetailPageProps` 1:1 对齐的派生接口：`sessionError`、`isCommentsLoading`、`commentsError`、`coverLoadError`。
- **单测新增**：`nsh/workbench/DetailImageSession.test.tsx` 覆盖详情失败重试、评论失败重试与空评论 `[]`、封面加载失败重试、无效索引守卫及 `close()` 后过期异步响应丢弃。
- **实测校验**：`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `imageDetail|DetailImageSession`（见 R30 handoff）；`nsh test --offline --target macos DetailImageSession.test.tsx` 受宿主 `error File exists (os error 17)` 阻塞。
- **详单**：[`20261228-0052_group-detail-to-coordinator_nsh4-detail-err-r30.md`](../../nsh/migration/handoffs/20261228-0052_group-detail-to-coordinator_nsh4-detail-err-r30.md)。

## 2026-12-31 工作台图片详情接入（PARTIAL）

- 按 Flutter 自适应布局接入真实工作台，复用详情媒体组件和卡片。Crux 管理页码、相邻页预载窗口与标签，宿主处理缓存、重试和关联作品。
- 无头 `DetailShowcase`、`DetailParityShowcase` 共 9/9 通过，`DetailImageSession` 6/6 通过。macOS 原生 `ImageInspectorShowcase` 5/5 通过。Rust 状态与桥接测试共 21 项通过。
- [原生截图](../../nsh/migration/screenshots/group_f_inspector/) 使用本地样图。尚未核验完整工具栏偏好与三主题同图 95% 门槛，保留 In Progress。详见[交接记录](../../nsh/migration/handoffs/20261231-0207_group-f-to-coordinator_nsh4-image-inspector.md)。
