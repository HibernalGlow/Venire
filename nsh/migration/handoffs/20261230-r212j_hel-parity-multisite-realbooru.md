---
from: group-realbooru-r212j
to: coordinator
date: 2026-12-30 05:21
scope: NSH-25
status: blocked
---

# Handoff: [V29-R212J-HEL-PARITY-MULTISITE-REALBOORU] Realbooru 多站点真实截图与 4-Panel（group_multisite_realbooru_real）

- **Task**: `NSH-25`（`[多站点适配] Realbooru UI 适配与 Flutter 基准截图验收`，`ordinal: 25000`，依赖 `NSH-13`、`NSH-14`）
- **Status**: `BLOCKED` / `PARTIAL`（**未标 `VERIFIED`**）
- **目录**: `nsh/migration/screenshots/group_multisite_realbooru_real/`

## 1. 零依赖 Shim 切换改动（仅限对应截图组目录）

- 从相邻 `group_multisite_danbooru_real/` 复制以下零依赖 shim 文件至 `group_multisite_realbooru_real/`：
  - `nsh-m3.shim.tsx`
  - `nsh-m3-icons.shim.ts`
  - `venire-ptilo-native.mock.ts`
  - `nsh.lock`（`{"version": 2, "packages": []}`）
- 更新 `group_multisite_realbooru_real/nsh.json`：移除 `"dependencies": { "nsh-m3": "0.3.3" }`，改为零依赖 `resolve.alias` 映射（避免 `.describe.lock`）：
  - `"venire-ptilo-native": "./venire-ptilo-native.mock.ts"`
  - `"nsh-m3": "./nsh-m3.shim.tsx"`
  - `"nsh-m3/icons/rounded": "./nsh-m3-icons.shim.ts"`

## 2. 执行命令与退出码

| 命令 | 环境 / 目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire/` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `Venire/` | `0`（stderr 报错） | `Error: could not read ZERON_RUN_FILE (...No such file or directory)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `group_multisite_realbooru_real/` | `1` | `nsh-m3.shim.tsx` `glyphMap` `Glyph`/`string` 类型不匹配（L369-373, L376），且 `tsconfig.json` 未映射 `nsh-m3` 声明（`PtiloCardMotion.ts`, `expressive_motion.tsx`, `expressive_theme.tsx`, `PtiloSiteHomeView.tsx` 报 TS2307） |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealbooruRealParity.test.tsx`（无网络权限） | `group_multisite_realbooru_real/` | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| 同上（`RequiresNetworkAccess: true`） | `group_multisite_realbooru_real/` | `9`（超时终止） | `nsh-macos-host` 启动后 60s 未连接：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `paseo --host 127.0.0.1:6767 workspace ls --json` | `Venire/` | `0`（shell 报错） | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`（未关联该目录） |
| `python3` PIL 尺寸盘点 | `Venire/` | `0` | 完整读取现有 NSH 截图与邻近基线像素尺寸（见下表） |

## 3. 原图、基线与尺寸对照（严禁跨站点/跨尺寸混比）

### Realbooru Flutter 真实基线状态
- `nsh/migration/screenshots/flutter_latest/realbooru/desktop/`：**0 PNG**（空目录）
- `nsh/migration/screenshots/flutter_latest/realbooru/mobile/`：**0 PNG**（空目录）
- **结论**：缺真实同构 Realbooru Flutter 基线截图，故未运行 `compare_parity.py`，未生成四联图，**MAE / Match(<=12) / Top 5 差异均不伪造**。

### 现有 NSH 截图与参考尺寸对照表

| 路径 | 像素尺寸 | 模式 | 文件大小 | 备注 |
| --- | --- | --- | --- | --- |
| `group_multisite_realbooru_real/nsh/realbooru_desktop_dark_latest.png` | `1920x1208` | `RGBA` | 559,344 B | 2026-12-28 00:24 产出；比桌面基线目标 `1920x1209` 少 1px 高 |
| `group_multisite_realbooru_real/nsh/realbooru_desktop_dark_score.png` | `1920x1208` | `RGBA` | 485,835 B | 2026-12-28 00:24 产出 |
| `group_multisite_realbooru_real/nsh/realbooru_desktop_light_score.png` | `1920x1208` | `RGBA` | 488,416 B | 2026-12-28 00:24 产出 |
| `group_multisite_realbooru_real/nsh/realbooru_mobile_dark_latest.png` | `780x1548` | `RGBA` | 380,800 B | 2026-12-28 00:24 产出；与移动基线目标 `585x1209` 尺寸不一致 |
| 参考（非 Realbooru，未混比）`flutter_latest/safebooru/desktop/safebooru_dark_latest.png` | `1920x1209` | `RGBA` | — | 同原型不同站点基线 |
| 参考（非 Realbooru，未混比）`flutter_latest/safebooru/mobile/safebooru_dark_latest.png` | `585x1209` | `RGBA` | — | 同原型不同站点基线 |
| 参考（非 Realbooru，未混比）`flutter_latest/ptilo/desktop/discover-latest.png` | `1920x1209` | `RGBA` | — | Ptilo 桌面基线参考 |
| 参考（非 Realbooru，未混比）`flutter_latest/ptilo/mobile/discover-latest.png` | `585x1209` | `RGBA` | — | Ptilo 移动基线参考 |

- 四联图路径：无（缺同构 `flutter_latest/realbooru/{desktop,mobile}/` 基线）
- MAE / Match(<=12) / Top 5 差异：未执行（严禁跨站点、跨尺寸混比）

## 4. 阻塞与剩余步骤

1. **宿主无沙盒运行器不可用**：当前会话内 Zeron IPC（`127.0.0.1:27654`）未监听且无 `ZERON_RUN_FILE`；Paseo CLI 目录未关联；macOS 沙盒阻止 `nsh-macos-host` 连接 WindowServer/XPC。需在无沙盒 macOS 终端或已开启 IPC 的 Zeron 会话中复跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_realbooru_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealbooruRealParity.test.tsx
   ```
2. **缺失真实 Realbooru Flutter 基线**：需采集真实 App `Realbooru` 桌面（`1920x1209`）与移动（`585x1209`）截图落盘至 `flutter_latest/realbooru/{desktop,mobile}/`，并在尺寸对齐后执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成四联图。
3. **可选清理**：`group_multisite_realbooru_real/nsh-m3.shim.tsx` 复用了相邻组 `glyphMap` 写法，若需让 `nsh check --offline` 零报错，可在组内调整 `glyphMap` 类型并在组内 `tsconfig.json` 补 `paths`（不影响零依赖 `resolve.alias`）。

## 5. 边界确认

- 仅修改 `nsh/migration/screenshots/group_multisite_realbooru_real/`（`nsh.json`、`nsh.lock`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`）并新增本只追加回执。
- 未触碰源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`。
