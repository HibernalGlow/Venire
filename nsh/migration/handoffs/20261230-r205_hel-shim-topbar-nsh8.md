# V29-R206-HEL-SHIM-TOPBAR-NSH8 回执

- **状态**: `CODE_READY / XPC_BLOCKED`（零依赖 shim 打包启动通过，沙箱 `com.apple.hiservices-xpcservice` 阻断 `nsh-macos-host` 回连；未空等，未伪造截图/MAE）。
- **目录**: `nsh/migration/screenshots/group_c_topbar_real/`

## 交付清单
- 复制零依赖 shim（来自 `group_settings_shell_real/`）：`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`
- 新增 `shim.nsh.json`（仅 `resolve.alias`，无 `nsh-m3` `dependencies`）
- 更新 `nsh.json`（移除 `"dependencies": { "nsh-m3": "0.3.3" }`，切换为零依赖 `resolve.alias`）
- 新增 `RealTopBarShim.tsx`：直接挂载真实 `PtiloTopBar` + `VenireEnergyHeaderHorizon` + `VenireEnergyOverlapBadge`（`960x220` Energy 深/浅双态 + `toggle-theme` 切换器，6 枚 Energy 徽标 + 地平线光带）
- 新增 `RealTopBarShim.test.tsx`：产出 `nsh/real_topbar_shim_dark.png` 与 `nsh/real_topbar_shim_light.png`
- 保留未动：旧 `TopBarRealParity.*`、`RealTopBarImported.*`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 实测结果
- 沙箱内无网络：`open("./RealTopBarShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
- Zeron CLI：`zeron status` 在线，但缺少 `ZERON_RUN_FILE` grant 无法经 `run_command` 派发
- 沙箱放行本地 socket（`--target macos --headless --offline`）：exit 1（60s 超时）
  - `IORegisterForSystemPower failed`
  - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
  - `Error received in message reply handler: Connection invalid`
- 未产出 `nsh/real_topbar_shim_{dark,light}.png`，故未伪造 4-Panel 与 MAE/Match。

## 基线核查
- `flutter/ptilo_real_topbar_recommend.png`: `1740x72` RGBA（`calm_m3e` dark，无对应 light 基线）
- `flutter_latest/ptilo_topbar_energy_dark.png`: `1920x440` RGBA（`energy` dark showcase，匹配 `960x220 @ 2x`）
- `flutter_latest/ptilo_topbar_energy_light.png`: `1920x440` RGBA（`energy` light showcase，匹配 `960x220 @ 2x`）

## 宿主机复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx

# 4-Panel 与 MAE/Match 对比
python3 ../../tools/compare_parity.py \
  flutter/ptilo_real_topbar_recommend.png \
  nsh/real_topbar_shim_dark.png \
  compare/real_topbar_shim_vs_recommend_4panel.png \
  "RealTopBarShim (dark) vs flutter/ptilo_real_topbar_recommend"

python3 ../../tools/compare_parity.py \
  ../flutter_latest/ptilo_topbar_energy_dark.png \
  nsh/real_topbar_shim_dark.png \
  compare/real_topbar_shim_dark_4panel.png \
  "RealTopBarShim (dark) vs flutter_latest/ptilo_topbar_energy_dark"

python3 ../../tools/compare_parity.py \
  ../flutter_latest/ptilo_topbar_energy_light.png \
  nsh/real_topbar_shim_light.png \
  compare/real_topbar_shim_light_4panel.png \
  "RealTopBarShim (light) vs flutter_latest/ptilo_topbar_energy_light"
```
