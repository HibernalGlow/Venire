# 【V29-R217K-HEL-NSH66-CONTRACT】NSH-66 瀑布流契约与 `cards.*` 设置生效闭环测试

- **日期**：2026-12-30
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261230-r213c_hel-nsh66-waterfall.md`
- **交接方**：`worker (r217k_hel / r216b_hel)` → `coordinator`
- **结论状态**：`PASS (contract tests only)`；整体 `NSH-66` 仍保持 `In Progress`（缺同尺寸 `840×840` Flutter 基准原图与四联图，**不标为 `VERIFIED`**）
- **约束检查**：仅修改 `nsh/workbench/src/waterfall_custom_ui_contract.test.ts` 与新增 `nsh/workbench/src/cards_settings_closure_contract.test.ts`；未修改产品源码、动态页、首页、共享热点文件或任务卡；未执行 `git add` 或 `git commit`。

## 1. 核对范围

- 任务卡：`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`（status: `In Progress`，deps: `NSH-32`、`NSH-35`）
- 目标契约测试：`nsh/workbench/src/waterfall_custom_ui_contract.test.ts`
- 目标源码只读核对：
  - `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
  - `nsh/workbench/src/freyaSharedStorePersistence.ts`
  - `nsh/workbench/src/freyaSharedStoreHelpers.ts`

说明：`freyaSharedStorePersistence.ts` 与 `freyaSharedStoreHelpers.ts` 均静态依赖 `./ptiloBackend`（进而引入未在 `nsh test --target macos` 链接的 `venire-ptilo-native`），因此两份纯契约测试继续通过纯函数镜像对齐其 clamp/normalization 规则，并直接将结果输入 `PtiloMasonryGrid.tsx` 导出函数闭环验证。

## 2. 本轮改动（仅测试文件）

1. **`nsh/workbench/src/waterfall_custom_ui_contract.test.ts`**
   - 在 `NSH-66 R216B: cards.* settings clamps, legacy aliases & PtiloMasonryGrid closure` 中补齐：
     - 非有限数值（`NaN`、`+Infinity`、`-Infinity`）与空字符串回退至 `FREYA_PTILO_DEFAULTS.cards`（`12 / 8 / 210 / 0 / masonry / overlay`）断言；
     - `cardCornerRadiusDp`、`cardMinWidthDp`、`densityOffset` 浮点四舍五入（`13.6 → 14`、`224.4 → 224`、`1.6 → 2`）及 `aspectMode` / `infoStyle` 空白与大小写归一化断言（`"  Landscape  " → "landscape"`、`"  BELOW  " → "below"`）。
2. **`nsh/workbench/src/cards_settings_closure_contract.test.ts`**（新增独立契约测试，3 用例）
   - `aspectMode` 阻尼与钳制边界：`0.60`（极竖）、`0.32` 阻尼与 `1.25` 上限（极横）、未知尺寸 `0.85` / `null` 语义，以及 `square`/`portrait`/`landscape` 固定比例覆盖；
   - `distributePtiloMasonryColumns` 最短列贪心装箱、首卡无前置间距、`spacing` 仅计入列内卡间，以及 `boundedHeight: true`（跳过 `144` 下限）vs `boundedHeight: false`（强制 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144`）；
   - `densityOffset` + `cardMinWidthDp` 在 `260/390/720/1024/1280/1920` 视口宽度下的列数矩阵、`nextPtiloFeedLayoutMode` 切换、`normalizePtiloFeedLayoutMode("grid") → "masonry"` 及 `infoStyle` 分桶（`overlay` / `classic` / `pure`）。

## 3. 实跑命令、退出码与用例数

> 注：参数路径相对于 `Cwd = /Users/glow/Base/Code/Freya/Venire/nsh/workbench` 需带 `src/` 前缀（无前缀 `waterfall_custom_ui_contract.test.ts` 返回 `exit 1: No such file or directory`）。

| 命令 | 退出码 | 用例数 / 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline waterfall_custom_ui_contract.test.ts` | `1` | `No such file or directory`（实际路径在 `src/` 下） |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts`（改前基线） | `0` | **`4 tests: 4 passed, 0 failed (334ms)`** |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/cards_settings_closure_contract.test.ts` | `0` | **`3 tests: 3 passed, 0 failed (245ms)`** |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts`（改后复跑） | `0` | **`4 tests: 4 passed, 0 failed (338ms)`** |

合计：**7/7 pure contract tests passed（0 failed）**。

## 4. 截图与四联图状态（未标 `VERIFIED`）

- 本轮仅新增/补齐纯逻辑契约单测，未改动任何 UI 组件代码。
- 沿用前序 `R213C` 实测结论：`nsh/migration/screenshots/group_d_cards_real/flutter/` 下缺少与 NSH `840×840` 对应的同尺寸 Flutter 原图，本轮未产出新的四联图、`MAE` 与 `Match(<=12)`，故 `NSH-66` 保持 `In Progress`，不标为 `VERIFIED`。
- 剩余步骤：补齐同尺寸 Flutter↔NSH 瀑布流基准原图并执行 `compare_parity.py`；另需跟进 `R213C` 记录的 `FeedCardsMobileParity.test.tsx` 首屏断言与 `FreyaWaterfallDefaults.test.tsx` 工作台全量链接超时问题。
