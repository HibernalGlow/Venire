# Handoff: V29-R244BD-HEL-IMP-NSH79 (`NSH-79` 关注动态页顶栏/筛选栏对齐迭代与四联图复核)

- **时间**: 2027-01-02 03:38 (-08:00)
- **轮次标记**: `V29-R244BD-HEL-IMP-NSH79`
- **方向**: worker (`@group-following`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`（`ordinal: 79000`，依赖 `[]`）
- **状态**: **`PARTIAL`**（已完成多文件对齐修正、单测断言补齐、静态零残留复核与隔离目录四联图复核；因 `client:run_command` 沙箱拦截 `~/.local/paseo-cli`、`~/.nsh/bin/nsh` 与 `~/.rustup`，且 Zeron IPC 未监听、`build/nsh/nsh-latest` 为 `0.11.1` 不兼容 `nsh-m3` 要求的 `0.12.0`，本轮未能重新采帧或跑通 `cargo test`/`nsh test`，严格**不标 `VERIFIED`**）

## 1. 环境与磁盘检查

- `df -h /System/Volumes/Data` → **`423Gi / 460Gi Used, 6.6Gi Avail, 99%`**（未删除任何大目录）。
- `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`，**`IPC: not listening on 127.0.0.1:27654`**。
- 沙箱限制：`~/.local/paseo-cli/node_modules/.bin/paseo` 与 `~/.nsh/bin/nsh` 返回 `Operation not permitted`；`cargo test` 报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。

## 2. 本轮实际代码变更

1. `nsh/workbench/pages/ptilo_following_page_sections.tsx`
   - 桌面端 `following-sort-toggle` 补齐右侧 `chevronDown` `trailingIcon`（`排序 ⌄`），1:1 对齐 `tab-following.png`。
   - 桌面端 `following-layout-mode-toggle` 增加 `<View accessibilityState={{ selected: props.layoutMode() === "stream" }}>` 包裹，与移动端保持一致。
   - 双端 `following-layout-mode-toggle` 在 `stream` 激活态切换为 `variant="filled"` + `pal().onPrimary` 前景色（非激活态保持 `tonal`），对齐 Flutter 原版 `信息流` 激活高亮。
   - 保留原有 `FollowingTonalPill`、`ButtonGroup variant="connected"`、单一筛选入口 `following-filter-button` 及 `34px`/`32px` 高度与 `8px`/`6px` 间距。
2. `nsh/workbench/Nsh79FollowingBar.test.ts`
   - 在 `NSH-79 #5` 追加 `chevronDown`、`accessibilityState`、`onPrimary` 断言。
3. **既有 Rust Crux 切片复用确认**：
   - `core/venire_state_core/src/domain/following_bar.rs`（`FollowingBar` / `FollowingBarRuntime` / `Revisioned<FollowingBarView>`，含 3 条单测）及 TS 镜像 `nsh/workbench/pages/ptilo_following_bar_state.ts` 已就位，本轮未做多余重复造轮子。

## 3. 执行命令、退出码与实测 MAE/Match

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `df -h /System/Volumes/Data` | `0` | **`6.6Gi Avail`（99%）** |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654` |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Desktop） | **`0`** | **`MAE=22.31, Match(<=12)=57.1%`**（Flutter 裁切 vs R244G NSH `topbar_desktop_dark.png`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Mobile） | **`0`** | **`MAE=26.54, Match(<=12)=55.1%`**（Flutter 裁切 vs R244G NSH `topbar_mobile_dark.png`） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib following_bar --offline` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |

## 4. 隔离目录产物与原图/四联图路径

- Flutter 原图：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png`（`585×1209`）
- 本轮裁切基准与四联图（`nsh/migration/screenshots/r244bd_hel_nsh79_following_parity/`）：
  - `flutter_desktop_topbar_crop.png` / `compare/r244bd_following_desktop_ref_4panel.png`（`MAE=22.31, Match(<=12)=57.1%`）
  - `flutter_mobile_topbar_crop.png` / `compare/r244bd_following_mobile_ref_4panel.png`（`MAE=26.54, Match(<=12)=55.1%`）

## 5. 待无沙箱终端补跑步骤

1. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib following_bar --offline`
2. 升级 `build/nsh/nsh-latest` 至 `0.12.0` 后跑通 `cd nsh/workbench && nsh test --target macos --offline Nsh79FollowingBar.test.ts`。
3. 重新在 `nsh 0.12.0` 独立 harness 采帧并对齐裁切高度与控件高度（Flutter 实测按钮高度约 `38–40px`，NSH 当前 `34px`），推进 `Match(<=12)` 至 `>= 95%`。

## 6. 边界核查

- 未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`。
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
