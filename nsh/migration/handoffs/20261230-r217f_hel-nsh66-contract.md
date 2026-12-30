# 【V29-R217F-HEL-NSH66-CONTRACT】NSH-66 瀑布流契约与 `cards.*` 设置生效闭环复验

- **日期**：2026-12-30
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261230-r216b_hel-nsh66-contract.md`（未覆盖，按 append-only 规则新建本回执）
- **交接方**：`worker (r217f_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（本轮纯契约单测与 `cards.*` 设置闭环复跑通过 `4/4`；未采集双端同尺寸 Flutter↔NSH 四联图，**不标为 `VERIFIED`**）
- **认领与约束检查**：未修改产品源码、动态页/首页、共享热点或 `backlog/tasks/nsh-66*`；`src/waterfall_custom_ui_contract.test.ts` 已完整覆盖 6 项 `cards.*` 断言，无需重复改动；未执行 `git commit`。

## 1. 本轮复核与新发现

1. **契约覆盖复核**：
   - `nsh/workbench/src/waterfall_custom_ui_contract.test.ts` 已完整包含对 `cards.cardGridSpacingDp`（`[4, 24]`，默认 `12`）、`cards.cardCornerRadiusDp`（`[0, 32]`，默认 `8`）、`cards.cardMinWidthDp`（`[140, 320]`，默认 `210`）、`cards.densityOffset`（`[-1, 2]`，默认 `0`）、`cards.cardAspectMode` / `cards.aspectMode` 与 `cards.cardInfoStyle` / `cards.infoStyle` 的冷启动默认、归一化、边界钳制、旧别名回退与 `PtiloMasonryGrid` 几何闭环断言。
2. **新发现的导入解析优先级不对称（未改产品源码）**：
   - 在 `nsh/workbench/src/freyaSharedStorePersistence.ts` 的 `createFreyaCardReaders` 中，`cards.cardAspectMode` 与 `cards.cardInfoStyle` 均为 **canonical 键优先于旧别名**。
   - 但在 `nsh/workbench/src/freyaSharedStoreHelpers.ts` 的 `parseCustomizersImportPayload` 中：
     - `cardsObj.aspectMode ?? cardsObj.cardAspectMode` 为 **旧别名优先**；
     - `cardsObj.cardInfoStyle ?? cardsObj.infoStyle` 为 **canonical 键优先**。
   - 建议后续在认领 `freyaSharedStoreHelpers.ts` 的轮次统一为 canonical 键优先。

## 2. 验证命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline waterfall_custom_ui_contract.test.ts`（工作目录 `nsh/workbench`） | `1` | `error waterfall_custom_ui_contract.test.ts: No such file or directory (os error 2)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts`（工作目录 `nsh/workbench`） | `0` | `4 tests: 4 passed, 0 failed (124ms)` |

## 3. 剩余步骤与阻塞

- **视觉四联图未采集**：本轮为纯契约测试复验，无新增 Flutter/NSH 原图、四联图路径、`MAE` 或 `Match(<=12)`，缺证据不得标为 `VERIFIED`。
- **后续建议**：
  1. 统一 `parseCustomizersImportPayload` 中 `cardAspectMode` 与 `aspectMode` 的优先级（canonical 优先）。
  2. 抽离 `createFreyaCardReaders` / `encodeSettingValue` 对 `ptiloBackend.ts` 的静态依赖，解除 `venire-ptilo-native` 传递链接阻塞。
  3. 补齐桌面与移动端同尺寸 Flutter↔NSH 瀑布流四联图并满足 `Match(<=12) >= 95%`。
