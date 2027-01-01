# Handoff: `[V29-R239V-HEL-FEAT-DYNCOLOR]` 详情页动态颜色全面接入

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-01
- **Task ID**: `V29-R239V-HEL-FEAT-DYNCOLOR`
- **Status**: `PARTIAL (UNVERIFIED — 待隔离环境 / nsh 0.12.0 实跑与四联图门禁)`

## 1. 变更清单（零热点文件冲突）

| 文件 | 类型 | 行数 / 说明 |
| --- | --- | --- |
| `core/venire_state_core/src/domain/detail_dynamic_color.rs` | 新增 | 框架无关 Rust Core 独立切片：覆盖 `comic` / `illust` / `video` 三类详情页，纯 Rust RGBA/Hex 封面色相桶定量打分取色、中性灰/透明像素回退、单调 `revision: u64`、非法/过期事件原子拒绝与单元测试。 |
| `core/venire_state_core/src/domain/mod.rs` | 仅追加 1 行 | 导出 `pub mod detail_dynamic_color;`（未改动其他并行任务行）。 |
| `nsh/packages/venire-ui/src/components/detail/detail_dynamic_color.ts` | 新增（343 行） | 薄适配层 & 主题桥接：镜像 Rust 取色契约，经 `buildVenireM3ThemeOptions` → `resolveVenireM3ThemeSafe` → `resolveVenireThemeColors` → `detailSchemeFromExpressiveColors` 复用 `nsh-m3 0.3.3`；提供 `createDetailDynamicColorController`。 |
| `nsh/packages/venire-ui/src/components/detail/DetailDynamicColorScope.tsx` | 新增（220 行） | `venire-ui` TSX 组件（**0 个硬编码 hex**）：`DetailDynamicColorScope`（包裹漫画/插画/视频详情页并下发动态 `VenireExpressiveThemeProvider`）、`DetailDynamicColorSwatchBar`（复用 `nsh-m3` `Chip`/`Switch` 展示封面色板与取色来源）、`DetailDynamicColorSectionFrame`（区块背景/强调色/边框绑定）。 |
| `nsh/packages/venire-ui/src/components/detail/DetailDynamicColorScope.test.tsx` | 新增（131 行） | 单元/契约测试：封面主色提取、灰度回退、漫画/插画/视频与 AMOLED 切换、控制器 item 作用域防串台、TSX 零硬编码 hex 检查。 |
| `nsh/workbench/DetailDynamicColorScope.test.tsx` | 新增（1 行） | `nsh/workbench` 测试发现包装入口。 |

未触碰热点文件：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/*`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`。未触碰 Telegram / 远程浏览器 / Quill 会话。

## 2. 执行命令与实测结果

| 命令 | 退出码 | 结果 / 备注 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`Mode: synced`；`IPC: not listening on 127.0.0.1:27654`。 |
| `python3` 静态结构与硬编码色值校验 | `0` | `DetailDynamicColorScope.tsx: 220 lines`, `detail_dynamic_color.ts: 343 lines`, `DetailDynamicColorScope.test.tsx: 131 lines`, `TSX hardcoded hex count: 0 []`, `CHECK_OK`。 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`。 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh67DynamicColorContract.test.ts`（cwd: `nsh/workbench`） | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/DetailDynamicColorScope.test.tsx` | `1` | 阻塞：`no app around it (an App.tsx or nsh.json)`（已补 `nsh/workbench/DetailDynamicColorScope.test.tsx` 包装入口）。 |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib detail_dynamic_color --offline` | `1` | 阻塞：沙箱内 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，无网络同步 toolchain。 |
| `ls -la /Users/glow/.nsh/bin/` | `0` | `Operation not permitted`（沙箱限制读取 `/Users/glow/.nsh/bin/`）。 |

## 3. 未验证范围与原因（禁止标为 VERIFIED）

1. **Rust 单元测试实跑**：当前沙箱内 `rustup`/`cargo` 受 home 目录权限与离线限制阻塞，需在非受限终端执行。
2. **NSH 离线测试实跑**：项目内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 当前依赖 `nsh 0.12.0`；`/Users/glow/.nsh/bin/` 在当前沙箱不可读取。
3. **真实对照截图与 `compare_parity.py` 四联图（MAE / Match）**：已确认 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下存在 `detail-*.png` 基线与 `nsh/migration/tools/compare_parity.py` 工具；但按 `AGENTS.md` 后台隔离红线，当前用户桌面不可确认隔离，未启动任何 GUI / `--headless` 宿主采集 NSH 截图，因此无本轮新四联图 MAE/Match 数值。

## 4. 后续在隔离环境 / Coordinator 侧可立即执行的验收命令

```bash
# 1. Rust Core 单元测试
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path core/venire_state_core/Cargo.toml --lib detail_dynamic_color --offline

# 2. NSH 0.12.0 测试（新增 + 既有动态色回归）
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test --target macos --offline DetailDynamicColorScope.test.tsx
/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh67DynamicColorContract.test.ts

# 3. 隔离环境真实截图采集与四联图比对
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  <flutter_detail.png> <nsh_detail.png> <out_quad.png> "V29-R239V Detail Dynamic Color"
```

## 5. 建议总控合入项（不自动修改热点）

- 如需在 `@venire/ui` 根入口统一导出 `DetailDynamicColorScope` / `DetailDynamicColorSwatchBar` / `DetailDynamicColorSectionFrame` 与 `detail_dynamic_color.ts`，请由 `coordinator` 统一合入 `nsh/packages/venire-ui/src/components/detail/index.ts` 与 `nsh/packages/venire-ui/src/index.ts`。
- 如需接入 `venire-state-nshm` 原生桥接，可在 `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 暴露轻量 `detail_dynamic_color(raw: &str) -> String` 薄转发（结构同 `detail_panel.rs`）。
