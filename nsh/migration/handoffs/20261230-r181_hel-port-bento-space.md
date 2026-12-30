# V29-R181-HEL-PORT-BENTO-SPACE Handoff

- 目标：`nsh/packages/venire-ui/src/components/detail/bento_spatial_parity.ts`
- 真源：
  - `flutter/packages/venire_bento_detail/lib/src/detail_responsive_layout.dart`
  - `flutter/packages/venire_bento_detail/lib/src/spatial_adaptive_engine.dart`
- 实现模式：纯 TypeScript 数学求解器，零 UI/平台依赖，未修改共享热点、`vendor/`、`theme.json`、`index.ts`、`ledger/` 或 `done_queue.jsonl`。

## 已复刻同名符号

### `detail_responsive_layout.dart`
- `DetailResponsiveMode`（`splitHorizontal` / `stackedHero`）
- `DetailResponsivePlan`
- `MainMediaSafeBounds`
- `computeMainMediaSafeBounds`
- `SidebarTopology`（`lSplitTop` / `multiSpreadTop` / `fullTopStack` / `dualRail`）
- `SidebarSolverResult`
- `fittedImageArea`
- `computeDetailResponsivePlan`
- `solveZeroScrollSidebarLayout`（含 4 套拓扑真实面积/填充率评分求解）
- `resolveScrollBorrowTarget`

### `spatial_adaptive_engine.dart`
- `DetailPresentationStyle`（`sidePanel` / `floatingCenter` / `domeSheet`）
- `DetailSidebarSide`（`left` / `right`）
- `PtiloDetailLayout`（`dockedLeft` / `dockedRight` / `floatingLeft` / `floatingRight` / `center` / `dome`）
- `ptiloDetailLayoutIsDocked` / `ptiloDetailLayoutIsFloatingSide` / `ptiloDetailLayoutIsSidebar`
- `resolveDetailLayout`
- `ImagePresentationStage`（`full` / `peek` / `dock` / `thumbnail`）
- `ResidualRegion`（`imageCore` / `horizontalResidual` / `verticalResidual` / `intersection`）
- `SpatialAxisLock`（`none` / `horizontalX` / `verticalY` / `flipFold` / `openViewer`）
- `SpatialBentoTopology`（`stackedBottom` / `flankingThreeColumn` / `leftHeroDualBento` / `leftHeroSingleBento`）
- `SpatialRect`（含 `zero`、`right`/`bottom`/`centerX`/`centerY`、`copyWith`）
- `SpatialCanvasGeometry`
- `SpatialAdaptiveEngine`（`snapFull`/`snapPeek`/`snapDock`/`snapThumbnail`、`hitTestResidualRegion`、`resolveDirectionLock`、`snapAxisProgress`、`snapFlipProgress`、`shouldTriggerOpenViewer`、`flipTiltDegrees`、`stageFor`、`computeBaseImageRect`、`computeLayout`、`resolveScrollBorrowTarget`）

## 验证状态
- 按任务约束未执行编译/测试/构建/提交，交由宿主机 AGY 兜底验收。
