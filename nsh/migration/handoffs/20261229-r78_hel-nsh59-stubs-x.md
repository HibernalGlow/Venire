---
id: 20261229-r78_hel-nsh59-stubs-x
from: group-nsh59-stubs-x-r78-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R78-HEL：`ptilo_x_page.tsx` `[407, 421, 426, 431]` 未接入提示收口与最小闭环接线说明

- **任务编号**：`V29-R78-HEL-NSH59-STUBS-X`
- **执行模式**：Helium（`--neon-limited`，当前 5h Neon 额度 0%，00:57 重置）
- **基线报告**：`nsh/migration/handoffs/20261229-r77_hel-unwired-stubs.md`（§2.5）
- **当前仓库 HEAD**：`a983c61f`（`2026-12-29 22:58:07 +0800 test(nsh): add R77 bubble, media controls, and tile planner tests`）
- **边界与约束**：
  - `nsh/workbench/App.tsx`：`437` 行（`nsh/workbench/src/App.tsx`：`43` 行），符合 `AGENTS.md` `<= 600` 行红线。
  - 未改动 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。
  - 未执行 `git commit`。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - **沙箱拦截（待宿主复跑）**：`/Users/glow/.nsh/bin/nsh --version` 返回 `Operation not permitted`（`/Users/glow/.nsh/bin` 被沙箱拦截）；环境 `PATH` 中无 `tsc` / `node`，且 `nsh/workbench/node_modules/.bin/tsc` 不存在。`XPageDataWire.test.tsx` 与 `nsh` 类型检查需在宿主侧复跑。
- **验收状态**：已完成最小文案收口与接线核查，未跑宿主 `nsh` test/tsc，**不标为 `VERIFIED`**。

## 1. 逐行处置结果（`nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx`）

依据 `20261229-r77_hel-unwired-stubs.md` §2.5，4 处 `未接入` 均为受 `isUnwired = props.dataSourceReady !== true`（L105）门控的显式状态提示，非静默假数据：

| 行号 | 处置动作 | 当前实现 | 说明 |
| --- | --- | --- | --- |
| `407` | 保留 | `props.emptyTitle ?? (isUnwired ? \`${currentTitle()}未接入数据源\` : \`${currentTitle()}暂无内容\`)` | 区分未接线与真实空列表的 `accessibilityLabel`。 |
| `421` | 保留 | `accessibilityLabel={isUnwired ? "当前分区尚未接入数据源" : "当前分区为空列表"}`（L420 `label={isUnwired ? "待接入数据源" : "空列表"}`） | `Badge` 显式区分状态，`XPageDataWire.test.tsx` 已断言 `"待接入数据源"` / `"空列表"`。 |
| `426` | 保留 | `{props.emptyTitle ?? (isUnwired ? \`${currentTitle()}未接入数据源\` : \`${currentTitle()}暂无内容\`)}` | 空态卡片标题，`XPageDataWire.test.tsx` 已断言 `"主页未接入数据源"` / `"通知未接入数据源"` / `"通知暂无内容"`。 |
| `431` | **最小文案收口** | `"当前分区尚未接入数据源，接入后端数据源后可刷新查看内容。"` | 去掉用户可见文案中暴露的内部 prop 名 `bodySlot`，保留准确未接线语义；`XPageDataWire.test.tsx` 未断言该行字面量，保持兼容。 |

## 2. 实际变更 diff

```diff
--- a/nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx
+++ b/nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx
@@ -428,7 +428,7 @@ export function Tree__PtiloXPageState_build(
                 <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant, textAlign: "center" }}>
                   {props.emptyDescription ??
                     (isUnwired
-                      ? "当前分区尚未接入数据源，请通过 bodySlot 传入视图内容或接入后端数据源后刷新。"
+                      ? "当前分区尚未接入数据源，接入后端数据源后可刷新查看内容。"
                       : "当前分区暂时没有可展示的数据，你可以稍后刷新重试。")}
                 </Text>
```

- 纯字符串字面量修改，不引入任何新类型、新依赖或运行时分支变更。

## 3. 全仓引用与最小闭环接线合同（供后续 `NSH-29` 生产路由接入）

- **全仓检索结果**（`grep -rnE --include="*.ts" --include="*.tsx" "Tree__PtiloXPageState_build|ptilo_x_page|XPageDataWire" nsh/workbench nsh/packages/venire-ui/src`）：
  - `nsh/workbench/XPageDataWireHarness.tsx`
  - `nsh/workbench/XPageDataWire.test.tsx`
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx`
- **生产路由现状**：`nsh/workbench/src/AppWorkspacePages.tsx` 当前路由覆盖 `search`、`discover`、`following`、`library`、`me`、`settings`、`quickReview`、`wulfperl` 与默认 `recommend`，**尚未挂载 X 工作区路由**（`ptilo_x_flare_home` / `ptilo_x_feed` / `ptilo_x_sections` 亦仅见于 harness 与模块内部）。
- **最小闭环接线方案（不越界提前挂载空路由）**：待 `NSH-29` 接入 X 路由及后端数据源时，在 `AppWorkspacePages.tsx` 挂载分支传入：
  ```tsx
  <Tree__PtiloXPageState_build
    activeSection={xSection()}
    dataSourceReady={xBackendReady()}
    loading={xLoading()}
    busy={xBusy()}
    errorCode={xErrorCode()}
    errorMessage={xErrorMessage()}
    bodySlot={xBodyView}
    onSelectSection={(next) => xSection.set(next)}
    onRefresh={refreshXSection}
    onRetry={refreshXSection}
  />
  ```

## 4. 待宿主复跑项

1. 在宿主环境执行 `nsh` 类型检查（确认零 TS error）。
2. 在宿主环境运行 `XPageDataWire.test.tsx`，确认全部断言通过。
