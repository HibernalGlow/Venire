# V29-R184-HEL-PORT-DIAG-UI Handoff

- **任务**：Flutter→NSH 1:1 `venire_diagnostics` UI 收官（6/6 组件）
- **状态**：已落盘（静态硬规校验通过；`nsh` 二进制在沙箱内无执行权限）

## 精读真源（`flutter/packages/venire_diagnostics/lib/src/`）
- `venire_diagnostics_center_view.dart`
- `venire_feature_fault_boundary.dart` + `venire_feature_fault_hooks.dart`
- `venire_performance_charts.dart`
- `venire_screenshot_host.dart`
- `venire_error_feedback.dart`（核对复制反馈包/截屏调用语义）

## 产物与导出（`nsh/workbench/src/flutter_parity/venire_diagnostics_widgets.tsx`，529 行 <= 580）
接 `./venire_diagnostics_core` 真实实现并导出全部 6 个同名组件及配色辅助函数：
1. `VenireDiagnosticsCenterView`：双 Tab（性能监控中心 / Rust+Flutter 日志），接 `VenirePerformanceMonitor.instance`、`VenireLogHub.instance`，含顶栏返回/一键复制日志/截图+反馈包/同步 Rust、状态横幅、4 KPI、诊断建议与快捷动作、FPS/帧耗时/RSS/RPC 折线图、ImageCache 进度条与异常列表、日志来源过滤/关键词搜索/清空/单条点击复制。
2. `VenireFeatureFaultBoundary`：订阅 `VenireFeatureFaultRegistry`，提供 `guard` / `guardAsync` 静态辅助与隔离回退 UI（支持 `fallbackBuilder` 与重试 remount）。
3. `VenireHealthScoreGauge`：`<Canvas>` 环形健康评分仪表盘（`0.78π` 起、`1.44π` 弧长、圆角描边）。
4. `VenirePerformanceSparklineChart`：`<Canvas>` 平滑三次贝塞尔折线面积图、3 条网格线、可选预警虚线与角标。
5. `VenireSegmentedUsageBar`：按字节占比渲染分段堆叠条与分类图例。
6. `VenireScreenshotHost`：全局截屏边界容器，提供 `registerCaptureHandler` / `isMounted` / `capturePng` / `captureAndSave`。
- 辅助导出：`venireSeverityAccentColor`、`venireSeverityContainerColor` 及全部 `*Props` 类型。

## 硬规与边界核验
- 文件行数：`venire_diagnostics_widgets.tsx` = **529** 行（<=580）；`App.tsx` = **448** 行（未修改）。
- 禁用模式 grep：`numberOfLines` / `accessibilityRole` / `errorContainer` / `\boutline\b` / 箭头函数 `style`/`accessibilityLabel`/`accessibilityState` → **0 匹配**。
- `role="button"`：共 2 处（Tab 切换器、单条日志复制），均附带准确中文 `accessibilityLabel`。
- 未触碰：`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

## 实际验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
2. `wc -l` + `grep` 硬规/导出核验 → `exit_code: 0`（529 行、0 禁用项、6/6 导出齐全）
3. `git status --short nsh/workbench/src/flutter_parity/venire_diagnostics_widgets.tsx nsh/workbench/App.tsx` → `exit_code: 0`（仅新增 `?? venire_diagnostics_widgets.tsx`）
4. `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/.nsh/bin/nsh --version` → `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未授权执行 `~/.nsh/bin/nsh`，已记录精确原因）。
