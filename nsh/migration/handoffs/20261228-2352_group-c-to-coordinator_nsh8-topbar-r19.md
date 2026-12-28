# Handoff: `[V28-CORE-NSH8-TOPBAR-R19]` `PtiloTopBar` / `VenireEnergyHeaderHorizon` / `VenireEnergyOverlapBadge` 审计与 Showcase 断言加固

- **From**: `@group-c`
- **To**: `@coordinator`
- **Task**: `NSH-8`（`backlog/tasks/nsh-8 - Group-C-PtiloTopBar-VenireEnergyHeaderHorizon-OverlapBadge.md`）
- **Status**: `Done`（保留既有 `REAL_ENERGY_VERIFIED`；本次为只审计 + 测试断言加固，未改动三组件实现）
- **Date**: 2026-12-28 23:52

## 1. 审计结果（3 组件全量通读 + `grep_search`）

正则 `<svg|numberOfLines|#5D7A44|#ACD28B|#6B8E42|#[0-9a-f]{3,8}` 扫描结果：

| 文件 | `grep_search` 命中 | `nsh-m3@0.3.3` 复用现状 | 结论 |
|---|---:|---|---|
| `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx` | **0** | 已完整复用 `Badge`、`Button`、`ButtonGroup`（`variant="connected"`）、`Chip`、`Divider`、`Icon`、`IconButton`、`Menu`、`MenuItem` 与 `nsh-m3/icons/rounded` | 全部色值来自 `resolveChromePalette`；无内联 `<svg>`、无 `numberOfLines`、无硬编码绿色/hex |
| `nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx` | **0** | 领域 Canvas 光晕地平线装饰器 | 色值来自 `VENIRE_ENERGY_SPECTRUM`；无内联 `<svg>`、无 `numberOfLines`、无硬编码绿色/hex |
| `nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx` | **0** | 领域 Canvas 4 层几何 `1+1=3` 徽章（非通用 M3 计数 `Badge`） | 色系来自 `VENIRE_ENERGY_FAMILIES`；人工通读确认仅含 2 处刻意光学默认值：`props.foregroundColor ?? "#FFFFFF"`（L36，饱和渐变前景）与玻璃高光边 `rgba(255,255,255,0.42/0.04)`；无内联 `<svg>`、无 `numberOfLines`、无硬编码绿色 |

> 注：`nsh/packages/venire-ui/src/components/chrome/VenireEnergyHeaderHorizon.tsx` 为 53 字节 re-export 垫片。

## 2. 改动文件（严格在白名单内）

- `nsh/workbench/TopBarShowcase.test.tsx`：
  - 补充全屏工作区分段初始断言：`Ptilo`、`BooruFlow`、`Unified`。
  - 补充按 `r` 切换到榜单/工作区后断言（`榜单`、`BooruFlow`、`发现`）。
  - 补充按 `d` 复位后断言（`发现`、`Ptilo`）。
- `backlog/tasks/nsh-8 - Group-C-PtiloTopBar-VenireEnergyHeaderHorizon-OverlapBadge.md`：追加 R19 Progress Notes。
- `nsh/migration/handoffs/20261228-2352_group-c-to-coordinator_nsh8-topbar-r19.md`（本文件，只追加）。

## 3. 命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status 2>&1 || true`
  - **Exit code**: `0`
  - **Stdout**: `Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup RUSTFLAGS="" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless ./TopBarShowcase.test.tsx`（cwd: `nsh/workbench`）
  - **Exit code**: `1`
  - **Stderr**: `error run cargo metadata: No such file or directory (os error 2)`

## 4. 阻塞与后续

- 沙盒内无法运行 `cargo metadata`（`os error 2`），且 Zeron IPC 未监听 `127.0.0.1:27654`。需宿主机终端复跑 `TopBarShowcase.test.tsx` 验证新增的工作区与状态切换断言。

## 5. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
