# V29-R219F-HEL-PARITY-M3E — nsh-m3 0.3.3 Expressive 明暗双主题桌面/移动 4-Panel 对照套件回执

- **任务 ID**：`V29-R219F-HEL-PARITY-M3E`
- **日期**：`2026-12-31`
- **组目录**：`nsh/migration/screenshots/group_m3e_expressive/`
- **状态**：**BLOCKED / PARTIAL（缺同尺寸/同主题/同内容 Flutter 基线，且当前环境无法通过 Zeron agent 会话或本地 `cargo` 驱动重采；不得标为 `VERIFIED`）**
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261231-r219f-hel-parity-m3e.md`；未修改任何源码、`vendor/`、`nsh/migration/ledger/` 或既有截图；未执行 `git commit`。

## 1. 四组 4-Panel 套件核查总览

| 套件 | 目标尺寸 | Flutter 基线 | NSH 既有原图（`group_m3e_expressive/`） | 四联图路径 | MAE | Match(`<=12`) | 阻塞原因 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | **缺失**（`flutter_latest/` 下无 `*expressive*` / `*m3e*` 基线，亦无浅色实机基线） | `expressive_desktop_light.png`（`1920×1440` RGBA，358,924 B，mean_lum=`232.4`） | 未生成 | N/A | N/A | 缺同内容/同主题 Flutter 浅色桌面基线 + 尺寸不匹配（`1920×1440` vs `1920×1209`） |
| 浅色移动 | `585×1209` | **缺失**（无 `*expressive*` / `*m3e*` 或浅色移动基线） | `expressive_mobile_light.png`（`780×1688` RGBA，305,214 B，mean_lum=`225.0`） | 未生成 | N/A | N/A | 缺同内容/同主题 Flutter 浅色移动基线 + 尺寸不匹配（`780×1688` vs `585×1209`） |
| 暗色桌面 | `1920×1209` | **无匹配基线**（仅 `flutter_latest/ptilo/desktop/settings-theme.png` / `settings-appearance.png` 为 `1920×1209` 暗色实机设置页，非 `ExpressiveShowcase`） | `expressive_desktop_dark.png`（`1920×1440` RGBA，366,774 B，mean_lum=`37.7`） | 未生成 | N/A | N/A | 严禁跨尺寸/跨页面混比（`1920×1440` Showcase vs `1920×1209` 设置页） |
| 暗色移动 | `585×1209` | **无匹配基线**（仅 `flutter_latest/ptilo/mobile/settings-theme.png` / `settings-appearance.png` 为 `585×1209` 暗色实机设置页，非 `ExpressiveShowcase`） | `expressive_mobile_dark.png`（`780×1688` RGBA，315,114 B，mean_lum=`46.7`） | 未生成 | N/A | N/A | 严禁跨尺寸/跨页面混比（`780×1688` Showcase vs `585×1209` 设置页） |

> 另存参考图：`expressive_desktop_energy_dark.png`（`1920×1956` RGBA，553,766 B，mean_lum=`25.6`）。本轮严格遵守“严禁跨尺寸/跨主题混比”，未对不匹配的 PNG 调用 `nsh/migration/tools/compare_parity.py`，未生成伪造 MAE / Match(`<=12`) 数值。

## 2. 命令与退出码

| # | 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | ---: | --- |
| 1 | `client:connect_folders`（`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`） | — | `0` | 3 个目录均返回 `NEWLY_CONNECTED` |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Data dir: /Users/glow/.zeron`，`Edge: https://edge.zeron.sh`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 3 | `echo '{"command":"echo ok"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `Venire` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 4 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `Venire` | `0` | `nsh 0.11.1 (9b9260c)` |
| 5 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx` | `nsh/workbench` | `1`（外层 `\|\| true` 返回 `0`） | `error run cargo metadata: No such file or directory (os error 2)`；且 `/Users/glow/.cargo/bin/cargo` 在当前沙盒内不存在 |
| 6 | `python3`（Pillow `13.0.0`）统计 `group_m3e_expressive/*.png` 与候选基线精确尺寸/亮度 | `Venire` | `0` | 输出见第 1、3 节 |
| 7 | `find nsh/migration/screenshots/flutter_latest -type f \( -iname "*expressive*" -o -iname "*m3e*" \)` | `Venire` | `0` | **0 个匹配文件** |
| 8 | `git status -s nsh/migration/screenshots/group_m3e_expressive/` | `Venire` | `0` | 无未提交改动 |

环境附注：`uv` 可用（`/opt/homebrew/bin/uv`），`python3` 已内置 `PIL 13.0.0`。

## 3. 原图路径与精确基线清单

### 3.1 既有 NSH 截图（`nsh/migration/screenshots/group_m3e_expressive/`）

当前该目录仅含 5 张 Dec 28 由 `nsh/workbench/ExpressiveShowcase.test.tsx` 产出的截图，尚未建立零依赖 shim harness（无 `nsh.json`、`assets/`、`flutter/`、`nsh/`、`compare/` 子目录）：
- `expressive_desktop_dark.png` — `1920×1440` RGBA，366,774 B，mean_lum=`37.7`
- `expressive_desktop_light.png` — `1920×1440` RGBA，358,924 B，mean_lum=`232.4`
- `expressive_desktop_energy_dark.png` — `1920×1956` RGBA，553,766 B，mean_lum=`25.6`
- `expressive_mobile_dark.png` — `780×1688` RGBA，315,114 B，mean_lum=`46.7`
- `expressive_mobile_light.png` — `780×1688` RGBA，305,214 B，mean_lum=`225.0`

### 3.2 候选 Flutter 实机基线（均非 `ExpressiveShowcase` 同页面基线）

- 桌面暗色（`nsh/migration/screenshots/flutter_latest/ptilo/desktop/`）：
  - `settings-theme.png` — `1920×1209` RGBA，242,947 B，mean_lum=`29.6`
  - `settings-appearance.png` — `1920×1209` RGBA，331,674 B，mean_lum=`34.8`
  - `tab-discover.png` — `1920×1209` RGBA，1,774,468 B，mean_lum=`101.8`
- 移动暗色（`nsh/migration/screenshots/flutter_latest/ptilo/mobile/`）：
  - `settings-theme.png` — `585×1209` RGBA，158,316 B，mean_lum=`41.2`
  - `settings-appearance.png` — `585×1209` RGBA，173,638 B，mean_lum=`45.2`
  - `tab-discover.png` — `585×1209` RGBA，529,443 B，mean_lum=`95.6`

## 4. M3E 组件、Motion 与视觉核查（Top 5 差异/问题）

经直接检视 `expressive_desktop_dark.png`、`expressive_desktop_light.png`、`expressive_mobile_dark.png`、`expressive_mobile_light.png` 与 `nsh/workbench/nsh.json`（`"nsh-m3": "0.3.3"`）、`ExpressiveShowcase.tsx`：

1. **M3E 组件与多主题实际生效（正向确认）**：`nsh-m3 0.3.3` 标题、8 预设主题芯片、6 种实体语义形状（`bun` / `circle` / `triangle` / `ghostish` / `cookie12Sided` / `cookie9Sided`）、`VenireExpressiveAvatar` 5 类头像（`person` / `group` / `channel` / `forum` / `saved`，含 `AC` 在线绿点与选中切换 `checked: on`）、`VenireSettingsToggleList` 邻接圆角联动列表与 `Switch` 均在桌面/移动明暗双主题中正确渲染，主题切换同步更新 `surface`（暗色 `#11140eff` / 浅色 `#f9faefff`）。
2. **Motion 档位与 `reducedMotion` 逻辑生效（正向确认）**：`ExpressiveShowcase.tsx` 通过 `VenireMotionScope`、`resolveVenireMotionSpec("navTab", ...)` 与 `VENIRE_CRITICAL_SPRINGS.defaultSpatial`（`ζ=1.000`）驱动动效；桌面默认显示 `navTab: tier=rich · dur=240ms · spatial=true · sharedFlight=false`，移动端（`reducedMotion: true`）自动降级为 `sysReduced=true`、`tier=off · dur=0ms · spatial=false · sharedFlight=false`。但**缺少动效关键帧 filmstrip（`t=0..300ms`）实拍验证**。
3. **NSH 截图尺寸与 Flutter 目标基线尺寸不一致**：现有 NSH 截图为桌面 `1920×1440`（`960×720@2x`）、移动 `780×1688`（`390×844@2x`），均未对齐任务指定的 `1920×1209` / `585×1209`，且 `expressive_desktop_energy_dark.png` 为 `1920×1956`。
4. **组目录缺少独立零依赖 shim harness 与 Flutter 基线**：`group_m3e_expressive/` 内尚未参照 `group_b_bubbles_real/` 模板建立 `nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`M3EParity.test.tsx` 及 `flutter/`、`nsh/`、`compare/` 目录。
5. **移动端头部副标题截断与内容高度裁切**：`expressive_mobile_dark.png` / `expressive_mobile_light.png` 副标题显示 `nsh-m3 0.3.3 复用 + 缺失表现力薄适配 · ζ=1.0...`（被截断），且第 4 节「周期形状轮换」及后续 Dock / Bento 卡片被视口底部裁切，需滚动或调整视口/测试采集策略。

## 5. 宿主机剩余步骤

1. 在 `nsh/migration/screenshots/group_m3e_expressive/` 下按 `nsh/migration/tools/README_harness_template.md` 补建零依赖 shim harness，将桌面/移动视口精确对齐为 `1920×1209` / `585×1209`（含 Retina DPR 校验）。
2. 为 `ExpressiveShowcase`（或目标 M3E 组件页）补采**同内容、同尺寸、同主题**的 Flutter 基线（浅色桌面 `1920×1209`、浅色移动 `585×1209`、暗色桌面 `1920×1209`、暗色移动 `585×1209`）。
3. 在具备可用 `cargo` 与非沙盒 macOS GUI 的宿主机终端（或有效 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_m3e_expressive
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <M3ETest>.test.tsx
   ```
4. 四组同尺寸/同主题原图齐全后，分别执行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```
   产出四联图并回填真实 `MAE` / `Match(<=12)` 后再评估是否标为 `VERIFIED`。
