# 【V29-R219B-HEL-NSH66-CONTRACT】NSH-66 瀑布流契约测试复验与增量补齐

- **日期**：2026-12-31
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`，priority: `high`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md`、`nsh/migration/handoffs/20261230-r216b_hel-nsh66-contract.md`（未覆盖，按 append-only 规则新建本回执）
- **交接方**：`worker (r219b_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（纯契约单测基线与增量补齐复跑均为 `6/6 passed, exit 0`；缺同尺寸 Flutter↔NSH 真实截图与四联图，**不标为 `VERIFIED`**）
- **认领与约束检查**：仅修改 `nsh/workbench/Nsh66MasonryStyleContract.test.ts` 与新建本回执；未修改任何产品源码、共享热点或任务卡；未执行 `git add` / `git commit`。

## 1. 环境与工具链核对

- `/Users/glow/.local/zeron-cli/zeron status`：`exit 0`；`Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- 默认 `client:run_command` 沙盒环境变量缺失 `CARGO_HOME` / `RUSTUP_HOME` 且 `PATH` 未包含 rustup nightly，直接运行返回 `exit 1`（`error run cargo metadata: No such file or directory`）；传入 `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH"` 后使用统一内部 SSD 目标目录 `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target'` 成功构建并执行测试。

## 2. 本轮增量补齐（仅 `nsh/workbench/Nsh66MasonryStyleContract.test.ts`）

1. **`FREYA_PTILO_DEFAULTS.cards` 23 键全量契约**
   - 从仅断言 `Object.keys(c).length === 23` 与 12 个字段，升级为校验排序后的完整 23 个 canonical 键名列表，并补齐其余 11 个字段默认值断言（`cardDragFollow`、`masonryHorizontalMode`、`masonryHoverMagnifier`、`masonrySwipeStepScroll`、`mergeSingleImagePosts`、`recommendationHistoryFeedLayout`、`recommendedArtistPreviewCount`、`socialFeedMinWidthDp`、`socialHorizontalMode`、`socialMultiColumnThresholdDp`、`socialSwipeStepScroll`）。
2. **`PtiloMasonryGrid` 导出与空输入守卫**
   - 新增直接导入 `PtiloMasonryGrid`，断言 `typeof PtiloMasonryGrid === "function"` 与 `items: []` 时返回 `null`。
   - 将 `PTILO_WATERFALL_MIN_WIDTH_DEFAULT` / `PTILO_WATERFALL_SPACING_DEFAULT` 绑定核对至 `FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp` / `cardGridSpacingDp`。
3. **`resolvePtiloGridSpacing` 与 `resolvePtiloWaterfallColumns` 边界矩阵**
   - `resolvePtiloGridSpacing` 补齐精确边界 `0 → 4`、`4 → 4`、`24 → 24`。
   - `resolvePtiloWaterfallColumns` 补齐：省略 `cardMinWidthDp` 回退至自适应断点（`390→2`、`720→3`、`1024→4`、`1280→5`、`1920→6`）、`layoutMode: "stream"` 忽略 `cardMinWidthDp` 与 `densityOffset` 恒返回 `1`、`width: 299 → 1` vs `width: 300 → 2` 边界、`densityOffset` 与钳制 `spacing` 联动断言。
4. **`distributePtiloMasonryColumns` 装箱与守卫**
   - 补齐列高间距累计断言（首卡无前置间距，仅卡间计入 `spacing`）、空数组 `items: []` 返回 `columnCount` 个空列（`height: 0`）、`columnCount <= 0` 安全钳制为 `1` 列，以及固定 `aspectMode: "square"` 覆盖原始宽高。

## 3. 实跑命令、退出码与用例数

工作目录：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench`

| 阶段 | 命令（摘要） | 退出码 | 结果 / 用例数 |
| --- | --- | ---: | --- |
| 工具链检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening` |
| 基线（补 env 前） | `CARGO_TARGET_DIR='.../nsh/workbench/target' .../nsh test --target macos --offline Nsh66MasonryStyleContract.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| 基线（stable rustup） | 同上，`PATH=.../stable-aarch64-apple-darwin/bin` | `1` | 报 `-Z` / `jobs-frontend` 仅支持 nightly |
| 基线（nightly 无 CARGO_HOME） | 同上，`PATH=.../nightly-aarch64-apple-darwin/bin` | `1` | `--offline` 下无法定位 `/Users/glow/.cargo`（报尝试下载 `brotli v9.1.6`） |
| **基线实跑（通过）** | `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH=.../nightly.../bin CARGO_TARGET_DIR='.../nsh/workbench/target' .../nsh test --target macos --offline Nsh66MasonryStyleContract.test.ts` | **`0`** | **`6 tests: 6 passed, 0 failed`**（含冷构建 9 crates `10m 18s` + macOS dev host `9m 55s`，总计 `10m 1s`） |
| **增量补齐后复跑（通过）** | 同上（复用已预热 `nsh/workbench/target`） | **`0`** | **`6 tests: 6 passed, 0 failed (44.0s)`**（含等待 `.describe.lock`；crates `31.7s` + host `38.1s`） |

## 4. 已通过契约 vs 仍需真实截图的视觉验收项

### 已通过的纯契约项（本轮实测 `6/6`）
- `FREYA_PTILO_DEFAULTS.cards` 完整 23 键名称与默认数值契约；
- `PtiloMasonryGrid` 常量对齐、函数导出及 `items: []` 空列表守卫；
- `resolvePtiloGridSpacing`（`[4, 24]`）、`resolvePtiloWaterfallColumns`（自适应断点、`stream` 单列、`cardMinWidthDp` 钳制、`width 299/300`、`densityOffset`）；
- `computePtiloAspectRatio` / `computePtiloAspectRatioOrNull`（竖图 `0.60`、横图 `0.32` 阻尼与 `1.25` 上限、未知尺寸 `0.85`/`null`）；
- `distributePtiloMasonryColumns`（最短列贪心装箱、间距仅计卡间、`boundedHeight` vs `minHeight: 144`、空列表/非正列数守卫）；
- `PtiloOverlayArtworkCardProps` / `PtiloArtworkBadgeRowProps` 编译期属性契约及 R82 `showTitle` 未接线缺口锁定；
- 动态主题表面色矩阵（Expressive dark/light、Energy dark/light）HEX6、WCAG >= 4.5 与 AMOLED 覆写。

### 仍需真实截图的视觉验收项（未通过 / 未执行）
- 桌面端与移动端 **同尺寸、同主题、同状态、同时间** 的 Flutter 最新真实页面 vs NSH 瀑布流原图采集（现有 `flutter_latest/ptilo/{desktop,mobile}/settings-cards.png` 与 `group_d_cards_real/nsh/ptilo_feed_cards_*.png` 尺寸与状态未对齐）；
- `nsh/migration/tools/compare_parity.py` 生成四联图（Flutter、NSH、50% 叠图、4× 差异），核验 `MAE` 与 `Match(<=12) >= 95%`；
- 圆角/间距/信息样式（`overlay` / `classic` / `pure`）、多图与 AI 角标、标签显示、悬浮/选中态及动效帧条的真实渲染像素对齐；
- 已知待跟进代码项（非本轮认领范围）：`parseCustomizersImportPayload` 中 `aspectMode` vs `cardAspectMode` 优先级统一（见 `r217f`），以及 `PtiloOverlayArtworkCardProps` 扩展开关（如 `showTitle`）接线。
