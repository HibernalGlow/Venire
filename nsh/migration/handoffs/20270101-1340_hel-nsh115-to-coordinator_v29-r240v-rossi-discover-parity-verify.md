---
id: 20270101-1340_hel-nsh115-to-coordinator_v29-r240v-rossi-discover-parity-verify
from: hel-nsh115
to: coordinator
task: NSH-115
type: verification-handoff
status: open
created: 2027-01-01 13:40
---

## 摘要

完成 `NSH-115`（`[V29-R240V-HEL-FEAT-NSH115]`，Rossi 发现页封面工作区与气泡切换）自主验证与真实截图采样。由于 Zeron IPC 未监听（`127.0.0.1:27654`），本轮按规范创建独立 Paseo 会话（`V29-R240V NSH-115 Rossi Discover` / 终端 `nsh115-verify`），在无沙盒环境中实测 `nsh 0.12.0`、`cargo test` 与独立无原生依赖截图 harness（`nsh/migration/screenshots/r240v_hel_nsh115/`）。

**核心验证成果**：
1. **Rust Core 单测全绿**：`cargo test --manifest-path core/venire_state_core/Cargo.toml rossi_pages --offline` → `CORE_TEST_EXIT=0`。
2. **Rossi Bun 单测 23/23 通过**（`rossiIntegration.test.ts`、`rossiContract.test.ts`、`rossiTopBar.test.ts`、`rossiSearchState.test.ts`），并定位了既有 `rossiFeed.test.ts` 2 项失败的精确根因。
3. **NSH 0.12.0 真实截图采集成功（`PARITY_EXIT=0`，`4.7s`）**：在独立无原生依赖 harness 挂载真实 `RossiPageRail` + `RossiPageAvatar`，产出 **7 张 Retina 实拍截图**（桌面 1280×800 / 2560×1600、移动 390×844 / 780×1688、深浅色、折叠圆形/展开竖向书封、分离气泡状态）。
4. **目检发现 1 项真实 UI 布局问题**：`mobile_top_expanded_dark_390x844.png` 中顶部横向书封架的选中态 `connected()` 卡片（`哔咔 · 本周排行`）在 `BubbleDragTarget` 内被压窄，未保持与相邻卡片一致的 `194px` 宽度。
5. **共享气泡轨参考四联图已生成**：`MAE=7.38`、`Match(<=12)=84.2%`（基于 `group_b_bubbles_real` 真实左轨基线对比；因 `nsh/migration/screenshots/flutter_latest/rossi/` 为空，**不代表 Rossi 专属四联图**，故 **未标为 `VERIFIED`**）。

## 命令、退出码与实测结果

| 序号 | 命令 / 场景 | 执行环境 | 退出码 | 结果与发现 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | 本机 | `0` | `Engine: running (pid 69143)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `df -h / /Users/glow/Base/Code/Freya/Venire` | 本机 | `0` | `/System/Volumes/Data` 可用 `25Gi`（使用率 `95%`） |
| 3 | `~/.nsh/bin/nsh --version` / `~/.local/bin/nsh --version` / `./build/nsh/nsh-latest/bin/nsh --version` | Paseo 终端 | `0` | `nsh 0.12.0 (7b4d3a7)` / `nsh 0.12.0 (7b4d3a7)` / `nsh 0.11.1 (9b9260c)` |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml rossi_pages --offline` | Paseo 终端 | `0` | 全部通过（`CORE_TEST_EXIT=0`，`36s`） |
| 5 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ~/.nsh/bin/nsh test --target macos --offline nsh/workbench/RossiChromeContract.test.ts` | Paseo 终端 | `1` | 编译 10 个 Rust crate 后在最终链接失败：`ort-sys` 离线缺少 `ORT_LIB_PATH`（ONNX Runtime `_OrtGetApiBase` 未定义符号） |
| 6 | `/opt/homebrew/bin/bun test nsh/workbench/src/rossiTopBar.test.ts nsh/workbench/src/rossiContract.test.ts nsh/workbench/src/rossiIntegration.test.ts nsh/workbench/pages/rossi/rossiSearchState.test.ts` | 本机 | `0` | `23 pass, 0 fail`（`184 expect()`, `10.65s`） |
| 7 | `/opt/homebrew/bin/bun test nsh/workbench/src/rossiFeed.test.ts` | 本机 | `1` | `5 pass, 2 fail`（`line 124: expected 3 received 2`；`line 154: expected 102 received 101`）。根因：`rossiBackend.ts` 的 `requestComicInfo` 接入 `withPersistentCache({ scope: "rossi.detail", ... })`，导致 `releaseBreezeCard` 与超过 `MAX_CARD_DETAILS=48` 淘汰 `viewportRequests` 后仍命中持久缓存 |
| 8 | `cd nsh/migration/screenshots/r240v_hel_nsh115 && ~/.nsh/bin/nsh test --target macos --offline Nsh115RossiDiscoverParity.test.tsx` | Paseo 终端 | `0` | `2 tests: 2 passed, 0 failed (4.7s)`，成功采集 7 张 Retina 截图 |
| 9 | `cd nsh/migration/screenshots/group_b_bubbles_real && ~/.nsh/bin/nsh test --target macos --offline BubblesRealParity.test.tsx` | Paseo 终端 | `0` | `1 test: 1 passed, 0 failed (795ms)`，确认 `nsh 0.12.0` 截图管线正常 |
| 10 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py .../group_b_bubbles_real/flutter/ptilo_real_left_rail.png .../group_b_bubbles_real/nsh/ptilo_real_left_rail_framed.png .../r240v_hel_nsh115/compare/bubble_rail_reference_4panel.png ...` | 本机 | `0` | `MAE=7.38`, `Match(<=12)=84.2%`（共享气泡轨参考对比） |

## 截图与四联对照图路径

### NSH-115 实拍截图（`nsh/migration/screenshots/r240v_hel_nsh115/nsh/`）

- `desktop_left_collapsed_dark_1280x800.png`（`2560×1600`，231K）：桌面左侧折叠圆形封面轨 + 固定首页/Reader + 底部切换/分离/关闭
- `desktop_left_expanded_dark_1280x800.png`（`2560×1600`，191K）：桌面左侧展开竖向书封卡片 + 站点简称 + 选中高亮
- `desktop_left_expanded_light_1280x800.png`（`2560×1600`，189K）：桌面左侧展开浅色主题
- `desktop_left_expanded_detached_light_1280x800.png`（`2560×1600`，202K）：桌面左侧分离 1 个标签为气泡后（`TABS:4|BUBBLES:2`）
- `mobile_top_collapsed_dark_390x844.png`（`780×1688`，133K）：移动顶部横向折叠圆形轨
- `mobile_top_expanded_dark_390x844.png`（`780×1688`，152K）：移动顶部横向展开书封架（**发现 `connected()` 选中卡片宽度被压窄**）
- `mobile_top_expanded_light_390x844.png`（`780×1688`，148K）：移动顶部横向展开浅色主题

### 四联对照图（`nsh/migration/screenshots/r240v_hel_nsh115/compare/`）

- `bubble_rail_reference_4panel.png`：共享气泡轨参考对比（`Flutter ptilo_real_left_rail.png` vs `NSH ptilo_real_left_rail_framed.png`，`MAE=7.38`，`Match(<=12)=84.2%`）
- **Rossi 专属发现页四联图**：`N/A`（`nsh/migration/screenshots/flutter_latest/rossi/` 与 `nsh/migration/screenshots/rossi_latest/macos/` 均为空）

## 源码行数与边界核查

- `nsh/workbench/App.tsx`：`711` 行（超出 `<= 600` 目标线，未超过 `<= 1000` 硬上限；本轮未修改）
- `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx`：`217` 行
- `nsh/workbench/pages/rossi/RossiPageRail.tsx`：`315` 行
- `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx`：`672` 行
- 复用边界：`RossiPageRail`、`RossiPageAvatar` 与 `VenireExpressiveThemeProvider` 均直接从生产目录挂载验证

## 新增/涉及文件

- `nsh/migration/screenshots/r240v_hel_nsh115/nsh.json`
- `nsh/migration/screenshots/r240v_hel_nsh115/nsh-m3.shim.tsx`
- `nsh/migration/screenshots/r240v_hel_nsh115/nsh-m3-icons.shim.ts`
- `nsh/migration/screenshots/r240v_hel_nsh115/App.tsx`
- `nsh/migration/screenshots/r240v_hel_nsh115/Nsh115RossiDiscoverParity.tsx`
- `nsh/migration/screenshots/r240v_hel_nsh115/Nsh115RossiDiscoverParity.test.tsx`
- `nsh/migration/screenshots/r240v_hel_nsh115/nsh/*.png`（7 张）
- `nsh/migration/screenshots/r240v_hel_nsh115/compare/bubble_rail_reference_4panel.png`
- `nsh/migration/handoffs/20270101-1340_hel-nsh115-to-coordinator_v29-r240v-rossi-discover-parity-verify.md`（本独立交接文件）

未修改任何共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）、`vendor/`、`flutter/`；未修改系统设置、未重启应用、未触碰 Telegram / Quill 会话。

## 剩余阻塞 / 后续步骤

- [ ] **修复 `RossiPageRail.tsx` 顶部横向架选中态 `connected()` 卡片宽度压缩**：`mobile_top_expanded_dark_390x844.png` 中 `rossi-connected-t1` 在 `<BubbleDragTarget>` 内被压缩到约 68px，需保证横向模式下 `width: 194`（或 `minWidth` + `flexShrink: 0`）正确透传并复拍确认。
- [ ] **补齐 Rossi Flutter 真实基准图与专属四联图**：`flutter_latest/rossi/` 为空，待采集真实 Flutter Rossi 发现页桌面/移动端基准图后，用 `compare_parity.py` 完成 Rossi 专属 `MAE` / `Match(<=12)` 验收并核销 AC #3。
- [ ] **对齐 `rossiFeed.test.ts` 与 `withPersistentCache` 契约**：确认 `releaseBreezeCard` 是否应同步清理 `rossi.detail` 持久缓存，或更新该单测预期以区分内存请求池与持久缓存。
- [ ] **解决 `nsh/workbench` 离线 `ort-sys` 链接问题**：配置 `ORT_LIB_PATH` 或按需特征开关，使 `nsh/workbench` 内 `nsh test --target macos --offline` 可直接通过。
- [ ] **推进 `App.tsx` 瘦身**：当前 `711` 行，持续拆回 `<= 600` 行目标线。
