---
id: 20270101-1830_hel-to-coordinator_v29-r243b-nsh12-host-sweep-inventory
from: hel
to: coordinator
task: NSH-12
round: V29-R243B-HEL-VERIFY-NSH12
type: handoff
status: open
created: 2027-01-01 18:30
---

# [V29-R243B-HEL-VERIFY-NSH12] Host-Sweep 静态盘点：zeron CLI 连接口径、宿主入口与 NSH-1/2/6/7 证据缺口

## 结论（只读盘点 · 零构建 · 未标 `VERIFIED`）

- 本轮严格遵守只读盘点与磁盘保护门禁（本机 `/` 仅剩 **`4.9Gi`**）：**未执行任何 `cargo` / `nsh` 构建、未执行截图采样、未修改业务源码或共享热点文件、未重启应用或打开新标签、未触碰 Telegram / Quill 会话**。
- **`NSH-1` / `NSH-2` / `NSH-6` / `NSH-7` / `NSH-12` 均不得标为 `VERIFIED`**。当前存在两层硬阻塞：
  1. **环境层**：`/` 可用空间 `4.9Gi`（`<5Gi` 禁建门禁，`nsh/workbench/target` 已占 `28G`）；`zeron` 引擎在跑（`pid 69143`）但 **`IPC: not listening on 127.0.0.1:27654`**；沙盒访问 `/Users/glow/.local/paseo-cli/` 返回 `Operation not permitted`。
  2. **证据与回归层**：`NSH-1/2/6` 仍留存 R237V 实测失败用例与主题回归，`NSH-1` Expressive 4 态 / `NSH-6` 最新 44px / `NSH-7` 卡片仍缺真实 Flutter 独立基线，`group_b_bubbles_real/` 为 `0 PNG`，且 `nsh/workbench/App.tsx` 行数已回涨至 **`711` 行**（超过 `<=600` 行目标线，仍 `<=1000` 硬上限）。

## 1. 磁盘与宿主构建入口盘点（只读实测）

| 项目 | 实测路径 / 命令 | 实测结果 | 状态 / 风险 |
| --- | --- | --- | --- |
| 根分区可用空间 | `df -h /` | `Size 460Gi / Used 13Gi / Avail 4.9Gi (73%)` | **低于 5Gi 禁建门禁** |
| 统一 Cargo target | `nsh/workbench/target` | **`28G`**（`du -sh`） | 禁写禁清（仅盘点，未经授权不删） |
| NSH 测试入口 | `build/nsh/nsh-latest/bin/nsh` | 存在，`87,965,952` bytes，修改时间 `Dec 26 15:42` | 仅确认二进制存在，本轮未运行 |
| Rust describe 锁 | `nsh/workbench/.nsh/rust/.describe.lock` | 存在，`0` bytes，修改时间 `Dec 27 18:56` | 并行运行需防锁争用 |
| 顶层壳层行数 | `nsh/workbench/App.tsx` | **`711` 行**（R237V 时为 `555` 行） | **告警**：超出 `<=600` 行目标线（+156 行） |
| 四项测试文件行数 | `Sidebar/Bubbles/LocalRanking/TagArticleCards` | `382 / 592 / 184 / 103` 行 | 均 `<=1000` 行 |

## 2. `zeron` CLI 连接口径盘点

- 命令：`/Users/glow/.local/zeron-cli/zeron status` → **`EXIT=0`**
  - `Data dir`: `/Users/glow/.zeron`
  - `Edge`: `https://edge.zeron.sh`
  - `Mode`: `synced`
  - `Auth`: 已登录（`workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH`）
  - `Engine`: **`running (pid 69143)`**
  - `IPC`: **`not listening on 127.0.0.1:27654`**（较 R237V 的 `pid 695 / listening on 127.0.0.1:27654` 已失联）
- 目录内容（仅列元数据，不读取私密文件）：`/Users/glow/.local/zeron-cli/` 含 `zeron`（1236B 包装脚本）与 `zeron-engine`（101.8MB）。
- 当前会话可见的 Zeron 相关环境变量名（不输出值）：`ZERON_EDGE_URL`、`ZERON_DATA_DIR`、`ZERON_MANAGED_ENGINE`、`ZERON_IPC_PORT`、`ZERON_APP`、`ZERON_ORIGIN`、`ZERON_WORKOS_CLIENT_ID`、`ZERON_RUN_FILE`。
- 调用口径结论：
  - `zeron tool call run_command` 无状态调用依赖 `ZERON_RUN_FILE` 或 `ZERON_MCP_URL` + token；在非 Zeron 内部会话下无法直接生效。
  - `custom_local_mcp__zeron:run_command` 依赖 `127.0.0.1:27654` IPC；当前未监听，需宿主机恢复 IPC 后再启用。
  - Paseo 备用路径 `/Users/glow/.local/paseo-cli/` 在当前沙盒下返回 `Operation not permitted`。

## 3. NSH-1 / NSH-2 / NSH-6 / NSH-7 / NSH-12 证据缺口矩阵

> 实测截图目录盘点（只读）：`flutter_latest/ptilo/desktop/` = `84 png`、`flutter_latest/ptilo/mobile/` = `73 png`（均为整页截图，无独立组件裁切基线）；`compare_r237v_nsh12/` = `12 png`（合计 `8.8MB`，`Dec 31 08:27`）；`group_b_bubbles_real/` = **`0 png`**。

| 任务 | Ordinal | 卡片状态 | 源码/测试静态核对发现 | 既有最新四联图（R237V）与缺口 |
| --- | --- | --- | --- | --- |
| `NSH-1` | `1000` | `In Progress` | `SidebarShowcase.test.tsx` L27/74/80/149 仍硬断言 `"Ptilo ★"`（R237V 实测屏幕为 `"Ptilo"`）；L167/182 `R32` 直接调用 `M3.theme(opts)`，在 `--target macos` 下不可用 | 8 组 Energy 四联图均 `<=93.5%`（1x NSH vs 2x Flutter DPR）；Expressive 4 态缺 Flutter 基线；Motion Filmstrip 未复核 |
| `NSH-2` | `2000` | `In Progress` | `BubblesShowcase.test.tsx` L400–430 `R32` 断言失败（`#F2F3F5` vs `#F2F3F5`）；`切换到 Re:Zero 第八章` 匹配 2 个视图 | `group_b_bubbles_real/` 为 **`0 png`**；R237V Energy Light 回归为暗色（`MAE=182.60`, `0.3%`），Energy Dark `87.6%` |
| `NSH-6` | `6000` | `In Progress` | `LocalRankingShowcase.test.tsx` L155 断言期望 `"筛选"`，R237V 实测仍为 `"筛选 (2)"` | 缺真实导入 Dart 44px 最新基线；旧基线对比严重错位（Dark `MAE=31.97` / `11.8%`，Light `MAE=33.81` / `66.7%`） |
| `NSH-7` | `7000` | `In Progress` | `PtiloSpotlightArticleCard.tsx` L103–104 向 `nsh-m3` `<Badge>` 传入 `theme().colors.tertiaryContainer` / `onTertiaryContainer`（hex 值而非 `ColorRole`），产生 4 条 warning | 测试 R237V 通过（1/1，`EXIT=0`），但缺真实 Flutter 卡片基线（仅 NSH `540×380`） |
| `NSH-12` | `12000` | `In Progress` | 依赖 `NSH-1/2/6/7` 全部达标；当前 `App.tsx` 回涨至 `711` 行 | 宿主 IPC 断开 + 磁盘 `4.9Gi` 禁建，无法重跑统一验收 |

## 4. 可执行但零构建的验收方案与依赖

在磁盘释放至安全水位（建议 `>=15Gi`）与 Zeron IPC 恢复前，仅可执行以下 **零构建 / 只读** 验收步骤：

1. **静态测试契约预审（零构建）**：
   - `NSH-1`（`@group-a`）：确认 `SidebarShowcase.test.tsx` 应断言 `"Ptilo"` 还是恢复 `"Ptilo ★"`；把 `R32` 的 `M3.theme(opts)` 替换为 `resolveVenireM3ThemeSafe(opts)`（同文件 L307 `V28-R61` 已使用该安全封装）。
   - `NSH-2`（`@group-b`）：定位 `BubblesShowcase.tsx` Light 主题未生效的根因（为何 `nsh2_bubbles_energy_light.png` 渲染成深色），并修正重复匹配选择器与 `R32` 断言。
   - `NSH-6`（`@group-ranking`）：核对 `LocalRankingShowcase.test.tsx` L155 点击筛选按钮后的状态更新链路与主题色映射。
   - `NSH-7`（`@group-tag-article`）：把 `PtiloSpotlightArticleCard.tsx` L103–104 的 `containerColor` / `contentColor` 改为合法 `ColorRole`（`"tertiaryContainer"` / `"onTertiaryContainer"`），消除 4 条运行时 warning。
2. **既有产物与结构审计（零构建）**：
   - 直接复核 `nsh/migration/screenshots/compare_r237v_nsh12/` 下已落盘的 12 张四联图（`8.8MB`），作为回归基线比对依据，避免重复消耗磁盘。
   - 对 `nsh/workbench/App.tsx`（`711` 行）做模块拆分评估，回收至 `<=600` 行目标线。
3. **解除阻塞后的重跑前置依赖（按顺序）**：
   1. 宿主机清理磁盘（确保 `/` `>=15Gi`，优先评估是否清理或迁移 `nsh/workbench/target` `28G` 缓存）。
   2. 恢复 Zeron Engine IPC 监听（`127.0.0.1:27654`），或授权非沙盒 Paseo 终端。
   3. 合入上述 4 张卡的断言/主题/ColorRole 修复，并确认 `.nsh/rust/.describe.lock` 无并发占用。
   4. 统一 2x Retina DPR（对齐 NSH 与 Flutter 截图尺寸），补采 `NSH-1` Expressive 4 态、`NSH-2` `group_b_bubbles_real`、`NSH-6` 最新 44px、`NSH-7` 真实 Flutter 卡片基线。
   5. 使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 与 `build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx` 串行重跑四项测试，再用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 输出新目录四联图并回填 MAE/Match。

## 5. 本轮产物

- 唯一新增文件：`nsh/migration/handoffs/20270101-1830_hel-to-coordinator_v29-r243b-nsh12-host-sweep-inventory.md`
- 既有四联图目录（只读引用，未改动）：`nsh/migration/screenshots/compare_r237v_nsh12/`（12 张 PNG）
- 本任务唯一标记：`[V29-R243B-HEL-VERIFY-NSH12]`
