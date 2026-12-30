# 【V29-R216B-HEL-NSH66-CONTRACT】NSH-66 瀑布流契约与 `cards.*` 设置生效闭环测试

- **日期**：2026-12-30
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261230-r215_hel-nsh66-contract.md`
- **交接方**：`worker (r216b_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（本轮纯契约单测与 `cards.*` 设置闭环校验已通过 `4/4`；未采集双端同尺寸 Flutter↔NSH 四联图，**不标为 `VERIFIED`**）
- **认领与约束检查**：仅修改 `nsh/workbench/src/waterfall_custom_ui_contract.test.ts` 并新增本回执文件；未修改产品源码（`PtiloMasonryGrid.tsx`、`freyaSharedStorePersistence.ts`、`ptiloBackend.ts`）、动态页/首页、共享热点（`nsh/theme.json`、`nsh/migration/ledger/`）或 `backlog/tasks/nsh-66*`；未执行 `git commit`。

## 1. 本轮改动与核对结果

核对 `backlog/tasks/nsh-66*`、`nsh/workbench/src/waterfall_custom_ui_contract.test.ts`、`nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`、`nsh/workbench/src/freyaSharedStorePersistence.ts` 与 `nsh/workbench/src/freyaSharedStoreHelpers.ts`：

1. **补齐 `cards.*` 设置生效闭环契约测试（新增第 4 个用例 `NSH-66 R216B`）**：
   - 覆盖全部 6 项指定设置键的冷启动默认值、读写归一化、边界钳制与别名回退：
     - `cards.cardGridSpacingDp`：默认 `12`，钳制 `[4, 24]`
     - `cards.cardCornerRadiusDp`：默认 `8`，钳制 `[0, 32]`
     - `cards.cardMinWidthDp`：默认 `210`，钳制 `[140, 320]`
     - `cards.densityOffset`：默认 `0`，钳制 `[-1, 2]`
     - `cards.cardAspectMode` / 旧别名 `cards.aspectMode`：写入规范大写（`SQUARE` / `LANDSCAPE`），读取小写；canonical 键优先于旧别名
     - `cards.cardInfoStyle` / 旧别名 `cards.infoStyle`：覆盖 `classic` / `below` / `pure` / `minimal` / `overlay`；canonical 键优先于旧别名
   - 补充 `cards.feedLayoutMode` 归一化（`"grid" → "masonry"` / `"stream"`），并将设置读回值直接传入 `PtiloMasonryGrid.tsx` 的 `resolvePtiloWaterfallColumns`、`computePtiloAspectRatio`、`computePtiloAspectRatioOrNull`、`distributePtiloMasonryColumns` 校验列数（`1280px, minWidth=240, spacing=16, densityOffset=1 → 6` 列）、横图比例（`1.33`）与最小卡片高度钳制（`PTILO_MASONRY_MIN_CARD_HEIGHT = 144`）。
2. **发现并记录测试隔离阻塞（未改产品源码）**：
   - 尝试在 `waterfall_custom_ui_contract.test.ts` 直接导入 `freyaSharedStorePersistence.ts` 执行真实现闭环时，`nsh test --target macos --offline` 失败于：
     `ptiloBackend.ts: venire-ptilo-native is not linked for this target: nsh.json's "dependencies" lists venire-ptilo-native for other "targets".`
   - 原因：`freyaSharedStorePersistence.ts` 顶部静态值导入了 `./ptiloBackend` 的 `encodeSettingValue`，导致纯契约单测目标传递性拉入原生依赖 `venire-ptilo-native`。
   - 处理：本轮遵循不改产品源码约束，在测试内采用与 `freyaSharedStorePersistence.ts` / `freyaSharedStoreHelpers.ts` 一致的纯契约镜像驱动 `PtiloMasonryGrid` 真实导出的布局函数。后续可由认领 `freyaSharedStorePersistence.ts` 的轮次将纯 `cardReaders` / `encodeSettingValue` 抽离为无原生依赖模块，即可实现直连单测。

## 2. 验证命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline waterfall_custom_ui_contract.test.ts`（工作目录 `nsh/workbench`） | `1` | `No such file or directory`（实际路径为 `src/waterfall_custom_ui_contract.test.ts`） |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts`（改前基线） | `0` | `3 tests: 3 passed, 0 failed (80ms)` |
| 同上（尝试直连 `freyaSharedStorePersistence.ts`） | `1` | `ptiloBackend.ts: venire-ptilo-native is not linked for this target` |
| 同上（改后纯契约复跑） | `0` | `4 tests: 4 passed, 0 failed (95ms)` |

## 3. 剩余步骤与阻塞

- **视觉四联图未采集**：本轮任务限定仅改契约测试文件与新增回执，不涉及 UI 渲染与截图，无新原图/四联图路径、`MAE` 或 `Match(<=12)`。
- **建议后续**：
  1. 抽离 `encodeSettingValue` / `createFreyaCardReaders` 与 `ptiloBackend.ts` 的静态依赖，使 `nsh test --target macos` 可直接导入真实 `createFreyaCardReaders`。
  2. 在 UI/截图验证轮次补齐同尺寸桌面与移动端 Flutter↔NSH 瀑布流四联图并满足 `Match(<=12) >= 95%` 后，再将 `NSH-66` 评估为 `VERIFIED`。
