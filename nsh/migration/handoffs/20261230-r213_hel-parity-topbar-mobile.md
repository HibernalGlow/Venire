# V29-R213-HEL-PARITY-TOPBAR-MOBILE 回执

- **状态**: `CODE_READY / XPC_BLOCKED`（已补齐移动端 `585×1209` 零依赖 shim harness 并核对 `flutter_latest/` 同尺寸真实基线；沙箱 `com.apple.hiservices-xpcservice` 阻断 `nsh-macos-host` 回连，未能实际落盘 `nsh/real_topbar_mobile_585x1209.png` 与 `compare/topbar_mobile_4panel.png`，未伪造截图/MAE/Match，**不标 `VERIFIED`**）。
- **目录**: `nsh/migration/screenshots/group_c_topbar_real/`

## 交付清单（仅改该截图组目录与本回执）
- 新增 `nsh/migration/screenshots/group_c_topbar_real/RealTopBarMobileShim.tsx`：直接挂载真实 `PtiloTopBar`（`layout="mobile"`、`calm_m3e` dark、`#11140E` 背景、`585×1209` 画布），复用组内现有零依赖 `resolve.alias` shim（`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`），未写入 `dependencies: {"nsh-m3": ...}`。
- 新增 `nsh/migration/screenshots/group_c_topbar_real/RealTopBarMobileShim.test.tsx`：以 `width: 585, height: 1209` 启动并采集 `nsh/real_topbar_mobile_585x1209.png`。
- 未触碰：源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未提交。

## 真实基线核查（严禁跨尺寸混比）
- 匹配基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209` RGBA，`529,443` bytes，Expressive `ptiloSage` 深色主题，真实移动端 `发现` 顶栏 + 页面内容）。
- 其他同尺寸移动端基线：`tab-recommend.png`（`585×1209` RGBA，标题为 `Pixiv`）、`tab-ranking.png`、`tab-following.png`、`discover-recommend.png`、`discover-ranking.png`（均为 `585×1209` RGBA）。
- 既有旧四联图：`compare/ptilo_real_topbar_recommend_4panel.png` 为 `7020×128` RGB（2026-12-27 产物，非移动端 `585×1209`）。
- 差异说明（结构性提示）：`tab-discover.png` 为完整移动端页面截图（含 Feed 卡片、标签栏与底部导航栏），而 `RealTopBarMobileShim.tsx` 仅挂载顶部 `PtiloTopBar` 组件，宿主机产出 `compare/topbar_mobile_4panel.png` 后需重点看顶部 `y=0..160` 区域对齐，并注意是否需要与纯顶栏裁剪版或全页版基线区分统计。

## 实测命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`
2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx`（沙箱默认禁用本地 socket）→ exit `1`
   - `open("./RealTopBarShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
3. 同命令放行本地 socket（`RequiresNetworkAccess: true`）→ exit `1`（60s 超时）
   - `IORegisterForSystemPower failed`
   - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
   - `Error received in message reply handler: Connection invalid`

## 宿主机复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarMobileShim.test.tsx

uv run --no-project --with pillow python \
  /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/topbar_mobile_4panel.png" \
  "RealTopBarMobileShim (585x1209 dark) vs flutter_latest/ptilo/mobile/tab-discover.png"
```

## 剩余阻塞项
- 需在非沙箱宿主机（或 `zeron` IPC 可用环境）执行上述两条命令，落盘 `nsh/real_topbar_mobile_585x1209.png` 与 `compare/topbar_mobile_4panel.png`，再回填实际 MAE、`Match(<=12)` 与 Top 5 差异。
