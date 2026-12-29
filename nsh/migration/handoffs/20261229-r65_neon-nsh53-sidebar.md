# 【V28-R65-NEON-NSH53-SIDEBAR-MODES】横屏常驻详情侧边栏四形态、带图多标签、可排序模块与纵横图自动让位深度闭环交接

- **日期**：2026-12-29
- **关联任务卡**：`NSH-53`（完整标题：`详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回/互动细节闭环`；`dependencies`: `NSH-4`, `NSH-42`；状态保持 `In Progress`，**未标为 `VERIFIED`**）
- **状态**：`PARTIAL`（四形态、内置带图多标签、可排序模块与纵横图自动让位闭环代码精修 + 独立 harness 搭建 + Node 26 纯引擎 233 组断言全 `PASS` + 静态卫生 0 违规；因当前沙盒缺少 `cargo` 且 Zeron IPC 未监听 `127.0.0.1:27654`，宿主机 `nsh test --target macos` 实机截图与 `compare_parity.py` 四联图待补齐）
- **写边界合规**：
  - 未修改 `nsh/workbench/App.tsx`（保持 `436 <= 600` 行）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
  - 独立 harness 隔离存放于 `nsh/migration/screenshots/r65_neon_nsh53_sidebar/`，未覆盖任何并行组目录
  - 未执行 `git commit`

## 1. 精修与闭环改动清单

| 文件 | 行数 | `numberOfLines` / `<svg` | 核心改动 |
| --- | ---: | ---: | --- |
| `nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout.ts` | 546 | 0 | 新增 `computeOrientationYieldSidebarWidth` 与 `autoYieldByOrientation`：纵图（`portrait`）为侧栏保留充裕宽度、横图（`landscape`）与全景图（`panorama`）自动让位收窄侧栏以最大化无遮挡舞台；`fullFloating` 新增 `floatingAnchor: "left" \| "right"` 支持左/右悬浮镜像让位；结果新增 `recommendedSidebarWidth` |
| `nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaStage.tsx` | 147 | 0 | 修复未导入 `<If>` 标签编译隐患（改为标准 NSH JSX 条件渲染），主题色读取改为响应式 `const c = () => theme().colors`，透传 `floatingAnchor` 与 `autoYieldByOrientation` |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx` | 568 | 0 | 新增多标签纯函数状态机 `openOrActivateDetailTab`（去重 + LRU 上限）、`closeDetailTab`（邻近标签回退 + 清空归 `null`）、`reorderDetailTab` 与 `resolveOrderedVisibleModules`；`PtiloDetailSidebarTabStrip` 标准态支持 `tab.subtitle`（如页数/画师名）展示 |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` | 895 | 0 | 清理 `PtiloSidebarResizeHandle` 与 `PtiloFloatingDragHeader` 中未使用的死变量，保持四形态契约与 `expressive_motion` 临界阻尼动效完整 |
| `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | 400 | 0 | 深度闭环升级：接入 `resolveSidebarModePolicy` + `computeSidebarLayoutMetrics`（含 560dp 窄屏自动回退 `floatingCenter`）、`computeResponsiveMediaLayout(autoYieldByOrientation: true)`、`PtiloDetailSidebarTabStrip`（含标签样式循环切换）、`PtiloDetailModuleOrderCustomizer`（含 `~/.freya/` JSON 序列化回调）、`PtiloFloatingDragHeader` 与 `PtiloSidebarResizeHandle`；清除原硬编码 `rgba(0,0,0,0.42)`，100% 走 `useVenireExpressiveTheme()` + `detailHexAlpha` + `nsh-m3@0.3.3` |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.test.tsx` | — | 0 | 新增 `openOrActivateDetailTab` / `closeDetailTab` / `reorderDetailTab` / `resolveOrderedVisibleModules` 单测 |
| `nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout.test.tsx` | — | 0 | 新增 `autoYieldByOrientation` 纵/横/全景让位单测与 `fullFloating` `floatingAnchor: "left" \| "right"` 零重叠与反向避让单测 |
| `nsh/migration/screenshots/r65_neon_nsh53_sidebar/` | 独立目录 | 0 | 搭建零原生 Rust 依赖独立 harness（`nsh.json`、`nsh.lock`、`App.tsx`、`SidebarModesRealParity.tsx`、`SidebarModesRealParity.test.tsx`、`SidebarUnitSuite.test.tsx`），覆盖桌面四形态（`960×604` 对齐 `flutter_latest/ptilo/desktop/detail-{dockedRight,dockedLeft,center,floatingRight}.png`）与移动端窄屏回退（`292×604` 对齐 `flutter_latest/ptilo/mobile/detail-ranking.png`） |

## 2. 实跑命令、退出码与结果

1. **Zeron CLI 状态检查**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Mode: synced`、`Auth: signed in`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`
2. **Node 26 四形态 + 跨模块阈值 + 纵横图自动让位 + 全悬浮左右锚定矩阵实跑**：
   - 命令：`/opt/homebrew/bin/node --input-type=module` 导入 `detail_sidebar_modes_contract.ts` 与 `PtiloResponsiveMediaLayout.ts`
   - 退出码：`0`
   - 输出：`{"status":"PASS","policyCount":56,"crossCount":60,"avoidanceCount":96,"yieldWidths":{"portrait":440,"landscape":380,"panorama":340},"floatAnchors":{"leftAvoidX":206,"rightAvoidX":-206}}`
3. **Node 26 多标签状态机与可排序模块持久化单测实跑**：
   - 命令：`python3` 提取 `PtiloDetailSidebarTabsAndOrder.tsx` 10 个纯导出函数交由 `/opt/homebrew/bin/node` 执行
   - 退出码：`0`
   - 输出：`{"status":"PASS","suite":"PtiloDetailSidebarTabsAndOrder","assertions":21}`
4. **静态行数、代码卫生与闭环集成断言**：
   - 命令：`wc -l` + `grep -c "numberOfLines\|<svg"` + Node 26 符号/硬编码色检查
   - 退出码：`0`
   - 输出：`App.tsx=436`、`DesktopDetailSidebarHost.tsx=400`、`PtiloDetailSidebarModes.tsx=895`、`PtiloDetailSidebarTabsAndOrder.tsx=568`、`PtiloResponsiveMediaLayout.ts=546`、`PtiloResponsiveMediaStage.tsx=147`；全量 `numberOfLines`/`<svg` 计数为 `0`；`INTEGRATION_AND_HYGIENE_CHECKS_PASSED`
5. **NSH 原生测试与检查（当前环境阻塞）**：
   - 命令：`build/nsh/nsh-latest/bin/nsh check --offline`（于 `nsh/workbench`）→ 退出码 `1`，stderr：`error run cargo metadata: No such file or directory (os error 2)`
   - 命令：`build/nsh/nsh-latest/bin/nsh test --offline --target macos SidebarUnitSuite.test.tsx`（于 `nsh/migration/screenshots/r65_neon_nsh53_sidebar`）→ 退出码 `1`，stderr：`error run cargo metadata: No such file or directory (os error 2)`（因 `nsh-m3 0.3.3` 为 crates.io 包，NSH 编译链路需宿主机 `cargo`，当前沙盒 `PATH` 与 `/Users/glow/.cargo/bin` 均未暴露可执行 `cargo`）
   - 四联图 `compare_parity.py`：因上述 `cargo` 缺失与 Zeron IPC 未监听阻塞 NSH 截图生成，本轮未产出 NSH 截图与四联图，`MAE` / `Match(<=12)` 待宿主机补采。

## 3. 宿主机剩余验证步骤（完成后方可评估 `VERIFIED`）

```bash
export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target

# 1. 在独立 harness 跑通全部 4 份 NSH 侧边栏单测与 5 张截图采集
cd nsh/migration/screenshots/r65_neon_nsh53_sidebar
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos SidebarUnitSuite.test.tsx
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos SidebarModesRealParity.test.tsx

# 2. 生成桌面四形态与移动端 4-Panel 对比图（缺 PIL 时用 uv）
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
  nsh/migration/screenshots/r65_neon_nsh53_sidebar/nsh/desktop_dockedRight.png \
  nsh/migration/screenshots/r65_neon_nsh53_sidebar/compare/desktop_dockedRight_4panel.png \
  "R65 Desktop dockedRight (ptiloSage Dark)"
# 同理补跑 desktop_dockedLeft / desktop_floatingCenter / desktop_fullFloating 与 mobile_narrow_fallback
```
