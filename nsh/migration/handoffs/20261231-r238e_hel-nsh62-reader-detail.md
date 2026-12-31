---
id: 20261231-r238e_hel-nsh62-reader-detail
from: group-hel-nsh62-r238e
to: coordinator
task: NSH-62
type: handoff
status: open
created: 2026-12-31 10:15
tag: V29-R238E-HEL-NSH-62
---

## 摘要

承接 `[V29-R238E-HEL-NSH-62]`（`NSH-62`：Reader 图片详情页交互接入，桌面可调侧边栏 + 移动全屏 Predictive Back）。已完成前置结构核对、静态规范审查、既有契约单测验证，以及独立零依赖截图/契约 Harness 搭建与实跑：

- **纯契约单测（bun）**：`22/22 pass, 0 fail, 164 expect() calls`（涵盖 `rossi_reader_detail_contract.test.ts` 与 `rossi_reader_contract.test.ts`）。
- **官方 `nsh test --target macos --offline`（零依赖 Harness）**：`Nsh62ContractRunner.test.ts`（调用 `PtiloReaderDetailAdapter.test.tsx`）**`6/6 passed, 0 failed (634ms)`**。
- **桌面/移动截图与四联图**：因沙盒阻断 `nsh-macos-host` WindowServer XPC（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 未连接），**未能产出真实 NSH 截图与四联图，结论状态保持 `PARTIAL`（不得标为 `VERIFIED`）**。
- **红线约束**：未修改 `nsh/workbench/App.tsx`（实测 `555` 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 既有实现核对（NSH-61 / NSH-53 / NSH-62）

| 模块文件 | 行数 | 静态规范检查 | 核心职责 |
|---|---:|---|---|
| `nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx` | 211 | 零 `numberOfLines` / `<svg` / 硬编码 hex | 组合 `RossiReaderView` 与 `PtiloReaderDetailAdapter`：点图打开详情、桌面 4 形态侧边栏、移动全屏 Predictive Back、收藏同步、跳页与精确视口恢复 |
| `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx` | 302 | 复用 `nsh-m3` + 动态主题 | 顶栏/底栏互斥（`inspectorOpen`）、`syncRestoredViewport()` 恢复页码与旋转角度并重触发预取 |
| `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` | 364 | 隔离缩放/平移信号 | 图片右下角详情入口 `rossi-page-detail-btn-${pageIndex}` 发射 `buildReaderDetailImagePayload` |
| `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx` | 453 | 零 `numberOfLines` / `<svg` / 硬编码 hex | 桌面复用 `PtiloDetailSidebarModes`（`dockedLeft`/`dockedRight`/`floatingCenter`/`fullFloating`）；移动全屏叠加并接 `VenireFloatingBackButton` |
| `nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts` | 368 | 零 NSH 依赖纯 TS 状态机 | 视口快照、缩放/旋转/页码 clamp、元数据行构建、`resolveReaderDetailBackStep` 预测性返回链、后续可直接下沉 `venire_state_core` |
| `nsh/workbench/App.tsx` | 555 | `<= 600` 行红线通过 | 未改动 |

## 2. 本轮新增隔离 Harness（`nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/`）

- `nsh.json`（零原生依赖，`resolve.alias` 映射本地 shim）
- `nsh-m3.shim.tsx`、`venire-ptilo-native.mock.ts`（复用 `r237q_hel_nsh53_detail`）
- `nsh-m3-icons.shim.ts`（补齐 `CHEVRON_LEFT`、`DASHBOARD`、`OPEN_IN_NEW`、`REMOVE`、`RESTART_ALT`、`SORT`、`SWAP_HORIZ`、`VIEW_AGENDA`）
- `App.tsx`、`Nsh62ContractRunner.test.ts`（直接运行 `PtiloReaderDetailAdapter.test.tsx`）
- `Nsh62ReaderDetailParity.tsx`（真实挂载 `VenireExpressiveThemeProvider` + `RossiReaderWithDetail`）
- `Nsh62ReaderDetailParity.test.tsx`（桌面 `1920×1209` 四形态 + 移动 `585×1209` 全屏 Predictive Back 截图测试）

## 3. 实测命令与退出码

| 检查项 | 命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: local only`, `Engine: not running`, `IPC: not listening on 127.0.0.1:27654`（沙盒读取 `/Users/glow/.zeron/ipc-token` 报 `Operation not permitted`） |
| `bun test` 契约验证 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`22 pass, 0 fail, 164 expect() calls`** |
| 静态卫生与行数 | `wc -l ... && grep -rnE "numberOfLines\|<svg\|#[0-9a-fA-F]{6}" ...` | `0` | `App.tsx` 为 `555` 行；NSH-62 三核心文件零违规命中 |
| 官方 `nsh test` 契约 | `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh62ContractRunner.test.ts` | `0` | **`6 tests: 6 passed, 0 failed (634ms)`** |
| 官方 `nsh test` 截图（无回环网络） | 同上 `Nsh62ReaderDetailParity.test.tsx`（`RequiresNetworkAccess: false`） | `1` | 编译零报错；`open("./Nsh62ReaderDetailParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 官方 `nsh test` 截图（允许回环网络） | 同上 `Nsh62ReaderDetailParity.test.tsx`（`RequiresNetworkAccess: true`） | 超时终止 | `nsh-macos-host` 60s 未连接：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| Flutter 基准尺寸核对 | `python3` 读取 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` IHDR | `0` | 桌面 `detail-{dockedRight,dockedLeft,center,floatingRight}.png` 均为 `1920×1209`；移动 `detail-comments.png` 为 `585×1209` |

## 4. 原图 / 四联图 / 指标

- 本轮 NSH 原图：`nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/`（空，待非沙盒宿主终端采集）。
- 四联图与 `MAE` / `Match(<=12)`：未产生（`N/A`）。

## 5. 宿主终端（非沙盒）一键剩余步骤

1. 采集桌面四形态与移动全屏截图：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r238e_hel_nsh62_reader_detail
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh62ReaderDetailParity.test.tsx
```
2. 生成四联图并记录 `MAE` / `Match(<=12)`：
```bash
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
  nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedRight_1920x1209.png \
  nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedRight_4panel.png \
  "NSH-62 Reader Detail dockedRight 1920x1209"
```
（对其余 `dockedLeft`、`floatingCenter`、`fullFloating` 及移动端 `585×1209` 同理执行。）
3. 截图与四联图通过后再将任务卡更新为 `VERIFIED`。
