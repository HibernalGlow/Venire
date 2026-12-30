# Handoff: V29-R236-HEL-NSH-17 (`group-coomer` → `coordinator`)

- **Marker**: `[V29-R236-HEL-NSH-17]`
- **Date**: 2026-12-31 07:21
- **Task**: `NSH-17` — `[多站点适配] Coomer UI 适配与 Flutter 基准截图验收`（`ordinal: 17000`, `dependencies: [NSH-13, NSH-14]`）
- **Status**: **`PARTIAL` / `BLOCKED`**（缺真实 `flutter_latest/coomer/` 基准截图与本轮 `nsh test` 退出码 `0`，不得标为 `VERIFIED`）
- **Write Scope Compliance**: 仅新增本只追加交接文件与 `nsh/migration/screenshots/group_coomer/compare/` 下 3 张诊断四联图。未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及其他站点目录。

## 1. 核对结果

- **代码拆分与依赖状态**（`nsh/migration/screenshots/group_coomer/`）：
  - `nsh.json`：已显式声明 `"dependencies": { "nsh-m3": "0.3.3" }`。
  - `CoomerRealParity.tsx`（660 行，已从 R26 的 907 行拆出数据与卡片组件）、`CoomerData.tsx`（228 行）、`CoomerPostCard.tsx`（84 行）、`CoomerRealParity.test.tsx`（123 行）、`App.tsx`（1 行）。
  - 静态代码审计（去除注释后，exit `0`）：
    - `CoomerRealParity.tsx`: `hex=0`, `rgba=0`, `numberOfLines=0`, `svg=0`, `unicode_star=0`, `accessibilityLabel=22`
    - `CoomerData.tsx`: `hex=0`, `rgba=0`, `numberOfLines=0`, `svg=0`, `unicode_star=0`, `accessibilityLabel=0`
    - `CoomerPostCard.tsx`: `hex=0`, `rgba=0`, `numberOfLines=0`, `svg=0`, `unicode_star=0`, `accessibilityLabel=2`
    - `CoomerRealParity.test.tsx`: `hex=0`, `rgba=0`, `numberOfLines=0`, `svg=0`, `unicode_star=0`, `accessibilityLabel=0`
- **现有 NSH 截图尺寸核对**（`nsh/migration/screenshots/group_coomer/nsh/`）：
  - `coomer_desktop_dark_day.png`: `1920×1210`（243364 bytes）
  - `coomer_desktop_dark_following.png`: `1920×1210`（220541 bytes）
  - `coomer_desktop_dark_latest.png`: `1920×1210`（237722 bytes）
  - `coomer_desktop_light_day.png`: `1920×1210`（242040 bytes）
  - `coomer_mobile_dark_latest.png`: `586×1210`（175234 bytes）
  - 缺失：`coomer_desktop_dark_error.png`（本轮因 `nsh test` 环境缺 `cargo` 尚未生成）
- **Flutter 基准核对**：
  - `nsh/migration/screenshots/flutter_latest/coomer/`：**不存在**（`exit 1: No such file or directory`）。
  - 当前 `flutter_latest/` 下仅存在 `anime_pictures`、`ptilo`、`realbooru`、`rule34`、`safebooru`、`wallhaven` 及根级 Ptilo/Venire 截图。

## 2. 本轮可执行验证与命令退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → **exit `0`**
   - `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/.local/zeron-cli/zeron tool list` → **exit `0`**（报错提示）
   - `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`
3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → **exit `0`**
   - `nsh 0.11.1 (9b9260c)`
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline CoomerRealParity.test.tsx` → **exit `1`**
   - `error run cargo metadata: No such file or directory (os error 2)`
   - 原因：当前执行环境未找到 `cargo`/`rustc`（`/Users/glow/.cargo/bin/cargo`、`/opt/homebrew/bin/cargo`、`/Users/glow/.local/share/mise/shims/cargo` 均未命中）。
5. `python3 nsh/migration/tools/compare_parity.py ...`（系统环境无 `uv`，改用内置含 Pillow `13.0.0` 的 `python3`）→ **exit `0`**
   - **仅作诊断参考（参照 NSH-21 AIBooru R17 惯例），非真实 Coomer 基线**：
     - `Coomer NSH vs Ptilo(Ref) Desktop Latest [DIAGNOSTIC ONLY]`: **`MAE=73.66, Match(<=12)=16.9%`**
       - 输出：`nsh/migration/screenshots/group_coomer/compare/coomer_vs_ptilo_ref_desktop_latest_4panel.png`
     - `Coomer NSH vs Ptilo(Ref) Desktop Following [DIAGNOSTIC ONLY]`: **`MAE=60.73, Match(<=12)=23.5%`**
       - 输出：`nsh/migration/screenshots/group_coomer/compare/coomer_vs_ptilo_ref_desktop_following_4panel.png`
     - `Coomer NSH vs Ptilo(Ref) Mobile Latest [DIAGNOSTIC ONLY]`: **`MAE=65.31, Match(<=12)=17.4%`**
       - 输出：`nsh/migration/screenshots/group_coomer/compare/coomer_vs_ptilo_ref_mobile_latest_4panel.png`

## 3. 差异与阻塞项（剩余步骤）

1. **真实 Coomer Flutter 基线缺失（阻塞 AC #1 / #4）**：
   - 需在 `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/` 补齐同尺寸（`1920×1209` / `585×1209`）、同主题、同状态的真实 Coomer Flutter 截图，再重新运行 `compare_parity.py` 验收 `Match(<=12) >= 95%`。
2. **`nsh test` 需宿主机 Cargo 工具链（阻塞新版截图）**：
   - 当前受限运行环境无 `cargo` 与 `ZERON_RUN_FILE`，需在具备 `cargo` 的 `glow-air` Zeron 会话中运行：
     `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline CoomerRealParity.test.tsx`
   - 以补齐 `nsh/coomer_desktop_dark_error.png` 并验证 R37 拆分后的 `CoomerRealParity.test.tsx` 退出码 `0`。
3. **诊断四联图低匹配原因**：
   - 对照图是 Coomer（`creator_archive` 独立 harness，无主站大瀑布流与完整外壳）与 Ptilo（Pixiv 主站）的跨站点诊断对比，故 `MAE` 在 `60.73–73.66`、`Match(<=12)` 在 `16.9%–23.5%`，不代表真实 Coomer 还原度。
4. **共享热点文件待 `coordinator` 合入**：
   - `_gSiteCoomer` Glyph、`site_archetype_config.ts` 中 `coomer` 预设与共享 `@venire/ui` 入口仍待 `coordinator` 统一合入。
