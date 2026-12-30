# R184-HEL-PORT-UI-PARITY 回执（venire_ui_parity 14/14）

- **任务**：`V29-R184-HEL-PORT-UI-PARITY`（Flutter→NSH 1:1 `venire_ui_parity`）
- **真源**：
  - `flutter/packages/venire_ui_parity/lib/src/parity_trace_schema.dart`
  - `flutter/packages/venire_ui_parity/lib/src/parity_diff_engine.dart`
  - `flutter/packages/venire_ui_parity/lib/src/layout_health_audit.dart`
  - `flutter/packages/venire_ui_parity/lib/src/flutter_parity_recorder.dart`
- **产出**：`nsh/workbench/src/flutter_parity/venire_ui_parity.ts`（**568 行**，<=580 行上限）

## 导出清单（1:1 同名真实现）

1. **Trace Schema**：`NormalizedRect`、`NodeGeometrySnapshot`、`ParityAction`、`ParityCheckpoint`、`ParityTrace`（含全部 getter、`toJson()`、`toPrettyJson()`、`fromJson()`）。
2. **Diff Engine**：`ParityDiffCategory`、`ParitySeverity`（采用 `as const` 对象 + 同名 type 联合，同时兼容 `strict` TS、NSH Bundler 与 Node v26 strip-only）、`ParityDiffIssue`、`ScenarioParityResult`（`passed`/`errorCount`/`warningCount`）、`ParityDiffTolerances`、`ParityDiffEngine`（`compare()` 完整 6 项校验 + `renderMarkdownReport()`）。
3. **Layout Health Audit**：跨框架树适配器接口（`ParitySize`/`ParityOffset`/`ParityRect`/`ParityRenderKind`/`ParityRenderObject`/`ParityElement`/`ParityFinder`/`ParityGesture`/`ParityWidgetTester`）+ `SquishedTextViolation`、`auditSquishedText()`、`expectNoSquishedText()`、`ToolbarLayoutViolation`、`auditToolbarLayout()`、`expectNoToolbarLayoutIssues()`、`expectHealthyLayout()`。
4. **Recorder**：`FlutterBehavioralParityRecorder`（`virtualTimeMs`、`recordAction`、`advanceClock`、`tapTarget`、`longPressTarget`、`dragTarget`、`dragHalfwayAndReverse`、`sampleAnimationLifecycle`、`captureCheckpoint`、`buildTrace`、`writeTraceToFile`）。

## 约束检查

- 单文件行数：`568` 行（<=580）。
- 禁规扫描（`numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`）：`FORBIDDEN_PATTERNS_NONE`。
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`done_queue.jsonl`。

## 实际验证命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Engine: running (pid 695)`）
- `wc -l nsh/workbench/src/flutter_parity/venire_ui_parity.ts` → `exit_code=0`（`568` 行）
- `/opt/homebrew/bin/node --input-type=module -e "..."`（全量 4 模块 smoke test：`NormalizedRect`/`ParityTrace` JSON 往返、`ParityDiffEngine` PASS/FAIL + Markdown 报告、`auditSquishedText` CJK 面条字检出、`auditToolbarLayout` 重复溢出菜单检出、`FlutterBehavioralParityRecorder` 5 帧虚拟时钟采样）→ `exit_code=0`，输出 `ALL_SMOKE_TESTS_PASS {"okErrors":0,"badErrors":6,"squishedCount":1,"toolbarCount":1,"recCheckpoints":5,"virtualTimeMs":200}`
