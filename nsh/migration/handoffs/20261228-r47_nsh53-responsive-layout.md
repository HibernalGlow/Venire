# R47 Handoff — NSH-53 横屏/悬浮模式纵横图自适应响应式布局引擎

- **任务编号**：`V28-NSH53-RESPONSIVE-LAYOUT-R47`
- **关联卡片**：`NSH-53`（AC #3：横屏/悬浮模式下纵图与横图均能自动计算让位与响应式比例，无裁切遮挡）
- **日期**：2026-12-28
- **状态**：纯布局引擎、容器组件、单测与 TS/Node 实跑校验通过（待真实 Flutter 基线与 4 联图视觉对比，**不**标为 `VERIFIED`）
- **写边界遵守**：
  - 仅新增 `nsh/packages/venire-ui/src/components/detail/` 下 3 个文件
  - 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
  - 未执行 `git commit`

## 新增文件与规模

| 文件 | 行数 | 硬编码 Hex | `numberOfLines` | 内联 `<svg>` | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| `PtiloResponsiveMediaLayout.ts` | 487（修后 494） | 0 | 0 | 0 | 纯布局计算引擎，零 UI 依赖 |
| `PtiloResponsiveMediaStage.tsx` | 145 | 0 | 0 | 0 | 薄舞台容器，接入 `useVenireExpressiveTheme()` 动态语义色 |
| `PtiloResponsiveMediaLayout.test.tsx` | 237 | 0 | 0* | 0* | `nsh/test` 单元测试（覆盖 4 分类 × 4 侧栏形态矩阵及边界） |

*\* 注：`PtiloResponsiveMediaLayout.test.tsx` 中 `nl=1` / `svg=1` 仅为 `expect(src).not.toContain(...)` 的断言字符串字面量，与现有 `PtiloDetailSidebarTabsAndOrder.test.tsx` 一致。*

## 对照原版 Dart 与核心设计

对照只读源文件 `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart`：

1. **宽高比自动分类（`classifyMediaOrientation`）**：
   - `panorama`（全景）：`ratio >= 2.2`
   - `landscape`（横图）：`1.15 < ratio < 2.2`
   - `square`（方图）：`0.85 <= ratio <= 1.15`
   - `portrait`（纵图）：`ratio < 0.85`
   - 任意维度非有限或 `<= 0` 时安全回退为 `{ orientation: "square", aspectRatio: 1 }`（已在 Node 实跑中捕获并修复单边为 0 时的误判 bug）。
2. **侧边栏形态与窄屏回退（对齐 Dart 阈值）**：
   - 常量 `PTILO_DETAIL_MIN_BACKGROUND_WIDTH = 560`（对应 `kPtiloDetailMinimumBackgroundWidth = 560.0`）
   - 停靠侧栏宽度夹紧 `[280, 820]`（默认 `420`）；全悬浮侧栏宽度夹紧 `[320, 480]`；居中浮层外边距 `14`（手机端 `0`）。
   - 支持 `floatingCenter` / `fullFloating` / `dockedLeft` / `dockedRight` 四种形态；`isPhone` 或 `viewportWidth < sidebarWidth + 560`（开启 `autoAdaptNarrowWidth` 时）自动回退至 `floatingCenter`。
3. **几何输出与防遮挡不变量（`computeResponsiveMediaLayout`）**：
   - 输出 `stageRect`、`sidebarRect`、`mediaRect`、`avoidanceOffset`、`safeMargins`、`recommendedScale`、`fitMode`（`contain-height` / `contain-width` / `fit-both` / `panorama-scroll-x`）、`stageCoverage` 与 `requiresHorizontalPan`。
   - 保证 `mediaRect` 严格落于 `stageRect` 内（零裁切），且 `dockedLeft` / `dockedRight` / `fullFloating` 下 `rectsOverlap(stageRect, sidebarRect) === false`（零遮挡）。

## 校验结果

1. **静态卫生审计**（`python3` 扫描 3 个文件）：
   - 生产文件 `PtiloResponsiveMediaLayout.ts` 与 `PtiloResponsiveMediaStage.tsx`：`hex=0`、`nl=0`、`svg=0`、均 `<= 1000` 行。
2. **TypeScript 类型检查**：
   - 命令：`npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `PtiloResponsiveMediaLayout|PtiloResponsiveMediaStage`）
   - 退出码：`0`
   - 输出：`ZERO_TS_ERRORS_IN_R47_FILES`
3. **Node 26 纯引擎矩阵断言实跑**：
   - 命令：`node --input-type=module` 直接导入 `PtiloResponsiveMediaLayout.ts` 执行 4 方向 × 4 形态共 16 组矩阵 + 窄屏回退 + 手机端 + `allowUpscale` + 全景横滚 + 宽度夹紧断言
   - 首次运行捕获 `classifyMediaOrientation(0, 1000)` 返回 `{ orientation: 'portrait', aspectRatio: 0 }` 的边界 bug，已立即修复；
   - 修复后复跑退出码：`0`
   - 输出：`ALL_PURE_ENGINE_ASSERTIONS_PASSED matrix_cases=16`
4. **NSH 原生测试命令**：
   - 命令：`/Users/glow/.local/bin/nsh test nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout.test.tsx`
   - 阻塞结果：`/bin/sh: /Users/glow/.local/bin/nsh: Operation not permitted`（沙盒未授权该路径）。

## 未完成与阻塞说明

- `/Users/glow/.local/bin/nsh` 受沙盒权限限制（`Operation not permitted`），尚未在 NSH 运行时内执行 `PtiloResponsiveMediaLayout.test.tsx` 渲染校验与真机/桌面截图。
- 真实 Flutter 基线截图与 `nsh/migration/tools/compare_parity.py` 4 联图视觉对比待后续在具备截图基线的环境补齐，当前**未**标为 `VERIFIED`。
