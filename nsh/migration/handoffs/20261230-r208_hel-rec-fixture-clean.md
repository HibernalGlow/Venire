# [V29-R208-HEL-REC-FIXTURE-CLEAN] 推荐页夹具底图去烤入 UI 回执

- **任务**: `V29-R208-HEL-REC-FIXTURE-CLEAN`
- **状态**: `ASSETS_CLEANED_PENDING_HOST_RECAPTURE`（未修改任何 `nsh/workbench/` 或 `venire-ui/` 源码，未运行 `nsh` dev server）
- **根因依据**: `20261230-r207_hel-rec-text-ghost.md` 实证 `group_recommend_shell_real/assets/{rank_*,work_*}.png` 直接裁切自 Flutter 截图并烤入徽章/标题/标签；经检查 `flutter_latest/ptilo/desktop/` 亦仅含带 UI 整页截图，故采用局部谐波扩散修补 + 底部羽化延拓去除烤入 UI，保持原文件名、尺寸及 `RGBA` 模式不变。

## 1. 处理明细（14 张已清理，2 张原已纯净保留不动）
- **`rank_1.png ~ rank_3.png` (`184x220`, RGBA)**：去除左上 `#1~#3` 绿标（`x:2..60, y:0..50`）与底部标题行（`y:184..220`）。
- **`rank_4.png` (`184x220`, RGBA)**：去除左上 `#4` 深色 pill（`x:6..60, y:2..50`）与左下 `🎄`（`x:6..38, y:182..220`）。
- **`rank_5.png ~ rank_8.png` (`184x220`, RGBA)**：去除左上 `#5~#8` 深色 pill（`x:6..60, y:2..50`）与底部标题行（`y:184..220`）。
- **`work_2.png` (`262x268`, RGBA)**：去除左上 `1/3P` pill（`x:8..88, y:8..48`）及底部 `空崎ヒナ` + 绿色 `#空崎阳奈（蔚蓝档案）` pill（`y:218..268`）。
- **`work_3.png` (`330x318`, RGBA)**：去除底部截断标题 `What if: Married to Dra...`（`y:292..318`）。
- **`work_4.png` (`330x428`, RGBA)**：去除底部标题 `千夏サービス?`（`x:8..178, y:392..426`）。
- **`work_5.png` (`330x223`, RGBA)**：去除左下标题 `26/12/15`（`x:6..118, y:192..223`）。
- **`work_7.png` (`272x315`, RGBA)**：去除左上 `1/2P` pill（`x:8..88, y:8..48`）与右侧多图 peek 分割条/残片（`x:255..272, y:0..315`）。
- **`work_8.png` (`264x390`, RGBA)**：去除左上 `1/2P` pill（`x:8..88, y:8..48`）与左下标题 `メイド`（`x:6..112, y:356..389`）。
- **`work_1.png` (`328x388`)、`work_6.png` (`330x363`)**：原图无烤入 UI，保持字节不变。

## 2. 执行与核验说明
- **工具说明**：Zeron CLI (`127.0.0.1:27654`) 在线，但 `zeron tool call run_command --stdin` 返回 `could not read ZERON_RUN_FILE`；改用本机托管 `python3`（`Pillow` + `numpy`）完成修补、尺寸/模式校验与前后对比图目视复核。
- **边界核对**：未改动 `nsh/workbench/`、`nsh/packages/venire-ui/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`vendor/`、`App.tsx` 等禁止/热点文件。

## 3. 宿主机重采与 4-Panel 复算命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_recommend_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RecommendShellRealParity.test.tsx
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/desktop_content.png nsh/recommend_desktop_dark.png compare/recommend_desktop_dark_4panel.png "PtiloRecommendPage Desktop Dark (1440x966)"
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/desktop_content.png nsh/recommend_desktop_light.png compare/recommend_desktop_light_4panel.png "PtiloRecommendPage Desktop Light (1440x966)"
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/mobile_tab_recommend.png nsh/recommend_mobile_dark.png compare/recommend_mobile_dark_4panel.png "PtiloRecommendPage Mobile Dark"
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/mobile_tab_recommend_960.png nsh/recommend_mobile_dark_960.png compare/recommend_mobile_dark_960_4panel.png "PtiloRecommendPage Mobile Dark (960)"
```
