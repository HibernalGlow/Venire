# 【V28-R61-NSH53-SIDEBAR-MODES-MATRIX】NSH-53 侧边栏四形态尺寸矩阵与多标签切换单测交接

- **日期**：2026-12-28
- **关联任务卡**：`NSH-53`（`dependencies`: `NSH-4`, `NSH-42`；状态保持 `In Progress`，未标为 `VERIFIED`）
- **状态**：`PARTIAL`（新增矩阵与多标签切换单测 + Node 26 纯引擎 220 组断言全部 `PASS`；受沙盒缺少 `cargo` 与 Zeron IPC 未监听阻塞，待宿主机运行 `nsh test` 与四联图 `compare_parity.py`）
- **写边界遵守**：
  - 仅新增 `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarMatrix.test.tsx`（391 行）与本 handoff
  - 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
  - 未执行 `git commit`

## 1. 新增测试文件

| 文件 | 行数 | `numberOfLines` / `<svg` | 覆盖内容 |
| --- | ---: | ---: | --- |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarMatrix.test.tsx` | 391 | 0 | 4 种侧边栏形态（`dockedRight` / `dockedLeft` / `floatingCenter` / `fullFloating`）尺寸矩阵、竖图/横图/方图/全景自动让位矩阵、跨模块窄屏阈值一致性、悬浮拖拽钳制与边缘吸附矩阵、多标签切换状态机与样式宽度矩阵 |

### 覆盖用例明细（6 个 `test`）

1. **size matrix: 7 viewports × 4 sidebar modes × expanded/collapsed**：覆盖 `390×844`（phone）、`768×1024`（tablet）、`979×720`（阈值前）、`980×720`（阈值点）、`1280×800`、`1440×900`、`1920×1209`（共 56 组），校验 `effectiveWidth` / `backgroundWidth` 守恒、常驻态判定、回退至 `floatingCenter` 与折叠占位条件。
2. **layout metrics symmetry and bounds across landscape viewports**：校验 4 个宽屏视口下 `dockedLeft` / `dockedRight` 镜像对称、调宽握把与遮罩透明度、`floatingCenter` 居中、`fullFloating` 拖拽栏与视口边距约束。
3. **cross-module narrow fallback threshold consistency**：校验 `detail_sidebar_modes_contract.ts`（`needsNarrowWidthFallback`）与 `PtiloResponsiveMediaLayout.ts`（`needsNarrowSidebarFallback`）在 5 个侧栏宽度（`280`..`820`）× 12 个视口宽度（`390`..`1920`）共 60 组组合下完全一致。
4. **auto-avoidance matrix: portrait/landscape/square/panorama × 4 modes × 6 viewports**：共 96 组，校验零裁切（`mediaRect` 严格位于 `stageRect` 内）、非全景宽高比保持、非居中形态与 `stageRect` 零重叠（`rectsOverlap === false`）及避让偏移符号正确性。
5. **floating drag clamping and edge dock snap matrix**：覆盖 4 个横屏尺寸的左/右越界钳制与自动停靠吸附（`dockedLeft` / `dockedRight`）及居中免吸附。
6. **multi-tab switching state machine and tab style width matrix**：覆盖 4 种 `PtiloDetailTabStyle` × 6 个 `maxTabWidth`（`32`..`400`）宽度钳制、多标签切换/新增激活/关闭非当前与当前标签回退/关闭不存在标签幂等，以及模块顺序自定义配置在 4 种侧栏形态切换下的往返持久化；并核对 `PtiloDetailSidebarTab` 真实字段（`id` / `title` / `iconLabel` / `thumbnail` / `subtitle`）。

## 2. 执行结果与退出码

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`、`Auth: signed in`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`）。
- **静态卫生检查**：`wc -l` + `grep -c "numberOfLines\|<svg"` → 退出码 `0`（`391` 行，违规计数 `0`）。
- **Node 26 纯引擎矩阵断言实跑**：`/opt/homebrew/bin/node --input-type=module` 直接导入 `detail_sidebar_modes_contract.ts` 与 `PtiloResponsiveMediaLayout.ts` 执行矩阵校验 → 退出码 **`0`**，输出：
  `{"status":"PASS","policyCount":56,"symmetryCount":4,"crossCount":60,"avoidanceCount":96,"snapCount":4}`
- **NSH 单测运行阻塞**：
  - `build/nsh/nsh-latest/bin/nsh test --offline nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarMatrix.test.tsx` → 退出码 `1`（`no app around it (an App.tsx or nsh.json)`）。
  - `build/nsh/nsh-latest/bin/nsh test --offline nsh/workbench/` → `error run cargo metadata: No such file or directory (os error 2)`（当前终端 `PATH` 未包含 `cargo`）。
- **TypeScript 校验**：`npx tsc --noEmit -p nsh/workbench/tsconfig.json` 在 1m 内超时（`REMOTE_TOOL_TIMEOUT`）。

## 3. 剩余步骤（未标 `VERIFIED`）

1. 在具备 `cargo` 与 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 的宿主机执行 `nsh test --offline nsh/workbench/`（含 `PtiloDetailSidebarMatrix.test.tsx`）与完整 `tsc --noEmit`。
2. 在 Zeron IPC 恢复监听后采集真实 Flutter 与 NSH 桌面/移动端同尺寸同主题截图，调用 `nsh/migration/tools/compare_parity.py` 生成四联图并核验 `MAE` 与 `Match(<=12px) >= 95%`。
