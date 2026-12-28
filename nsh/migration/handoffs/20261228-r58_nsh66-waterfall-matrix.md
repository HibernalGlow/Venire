# NSH-66 交接：Freya 瀑布流默认配置与动态主题矩阵测试（R58）

- **任务**: `V28-R58-NSH66-WATERFALL-MATRIX` / `backlog/tasks/nsh-66`
- **状态**: `In Progress`（矩阵单测文件已编写并静态核对导入/签名；因本会话沙箱未关联 `nsh` 所在目录且无 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，未实际运行 `nsh check --offline` / `nsh test --offline`，且双端四联图待采集，**不标为 `VERIFIED`**）
- **约束检查**: 未修改 `vendor/`、未修改 `nsh/workbench/App.tsx`、未执行 `git commit`。

## 1. 新增产物

- `nsh/workbench/WaterfallFreyaMatrix.test.tsx`：基于 `nsh/test` 规范编写，覆盖 4 组完整矩阵断言：
  1. **`FREYA_PTILO_DEFAULTS.cards` 默认值对齐**：核对 `cardCornerRadiusDp=8`、`cardGridSpacingDp=12`、`cardMinWidthDp=210`、`cardInfoStyle="overlay"`、`cardAspectMode="MASONRY"`、`feedLayoutMode="masonry"`、`cardShowTags=true`、`cardTagDisplayMode="FAVORITES_ONLY"`、`cardShowAiBadge=true`、`cardCompactBookmarkCount=true`、`masonryMultiImageCarousel=true`、`masonryHorizontalMode=false`、`masonrySwipeStepScroll=false`。
  2. **圆角 / 间距 / 列宽钳制与分桶矩阵**：验证 `resolvePtiloGridSpacing`（`[4, 24]`）、`parseCustomizersImportPayload` 边界钳制（圆角 `[0, 32]`、间距 `[4, 24]`、最小列宽 `[140, 320]`）、多视口列数（`280` / `390` / `585` / `1024` / `1280` / `1920` / `2800`）与 `PTILO_MASONRY_MIN_CARD_HEIGHT=144`。
  3. **`overlay` / `classic` / `pure` 样式、标签显隐、AI 角标与宽高比矩阵**：覆盖 `overlay`、`classic`、`below`、`pure`、`minimal` 与未知回退；`cardShowTags` × `FAVORITES_ONLY`/`ALL`；`cardShowAiBadge` × `showMultiImageBadge`；`compactBookmarkCount`（`842`/`2.8k`/`1.3w`）；`square`/`portrait`/`landscape`/`masonry` 宽高比。
  4. **动态主题（暗 / 亮 / AMOLED / Energy）及全笛卡尔持久化矩阵**：覆盖 `ptiloSage` 暗/亮/AMOLED、`energy` 暗/亮/AMOLED 共 7 种主题态的 `#RRGGBB` 合法性、WCAG 对比度下限、AMOLED 纯黑仅作用于暗色表面、Energy 无硬编码旧绿（`#5D7A44`/`#47672E`/`#ACD28B`/`#314E19`/`#C9EEA7`）泄漏，并与 5 组瀑布流配置预设做 `7 × 5 = 35` 组 `createFreyaSharedStore` hydration + reactive update + canonical `cards.*` KV 写入校验。

## 2. 执行命令、退出码与阻塞说明

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `nsh check --offline`（`nsh/workbench`） | `127` | **阻塞**：本会话仅关联 `Venire`、`.zeron-cli`、`.zeron`；`/Users/glow/.local/bin` 与 `/Users/glow/.nsh/bin` 被会话沙箱拒绝访问（`Operation not permitted`），无法定位 `nsh` 可执行文件 |

## 3. 剩余步骤

1. 在已挂载 `nsh` 工具链且具备 APFS 构建目录的环境（或 Zeron agent session）运行：
   - `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target RUSTUP_TOOLCHAIN=nightly-aarch64-apple-darwin nsh check --offline`
   - `nsh test --offline WaterfallFreyaMatrix.test.tsx`
   - `nsh test --offline FreyaWaterfallDefaults.test.tsx`
2. 采集真实 Flutter 与 NSH 同尺寸/同主题/同状态截图，使用 `nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE`、`Match(<=12)` 与差异分析后再决定是否标为 `VERIFIED`。
