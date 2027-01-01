# V29-R241F-HEL-FEAT-NSH36 — NSH-36 M3E 形状配置下沉 Rust Core、Showcase 修复与验证回执

- **任务标记**：`V29-R241F-HEL-FEAT-NSH36`
- **任务卡**：`backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（`ordinal: 36000`，`dependencies: []`）
- **日期**：`2027-01-01`
- **执行设备**：`glow-air`
- **状态结论**：**PARTIAL（Rust Core `shape_config` + `motion_config` 8/8 单测通过，Showcase `numberOfLines` 残留已修复并补齐适配器单测；`nsh test --target macos --offline` 在 `0.11.1` 与 `0.12.0` 分别被版本不匹配与 `ort-sys` 缺 `libonnxruntime` 阻塞，未能重采新截图与四联图，严禁标为 `VERIFIED`）**

## 1. 本轮代码变更

| 文件 | 变更说明 |
| --- | --- |
| `core/venire_state_core/src/domain/shape_config.rs`（新增） | 框架无关 Rust Core 全局形状配置切片：35 种 `MaterialShapeKind`、31 种 `WIDGET_CONTAINER_POOL`、6 种 `EntityShapeRole`、5 种 `ShapeSurface`、`ShapeRandomTrigger`/`ShapePresetId`、区间钳制 `[5, 300]`、确定性 FNV 哈希 `pick_random_expressive_shape`、`assign_unique_random_shapes`、`ShapeConfigSnapshot` JSON 往返及 3 个单测 |
| `core/venire_state_core/src/domain/mod.rs` | 导出 `pub mod shape_config;` |
| `nsh/packages/venire-ui/src/components/expressive/shape_core_adapter.ts`（新增） | 薄 TSX 适配器：`exportShapeConfigSnapshot`、`parseShapeConfigSnapshot`、`diffShapeSnapshots`，与 Rust Core `ShapeConfigSnapshot` 对齐 |
| `nsh/workbench/ExpressiveShowcase.tsx` | 移除第 157/160 行 `Text.style` 中非法的 `numberOfLines: 1` |
| `nsh/workbench/ExpressiveShowcase.test.tsx` | 新增 `"Rust Core adapters enforce motion GPU redlines and shape snapshot parity"` 单测 |

- **共享热点未修改**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx` 均未改动；未执行 `git commit`。

## 2. 命令与退出码

统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

| # | 命令 | 执行终端 | 退出码 | 结果摘要 |
| --- | --- | --- | ---: | --- |
| 1 | `df -h /Users/glow/Base/Code/Freya/Venire` | `client:run_command` | `0` | 可用 `12Gi`（`420Gi/460Gi`, `98%`） |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `client:run_command` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| 3 | `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib -- shape_config motion_config`（`nightly`） | `client:run_command` | `0` | **`8 passed; 0 failed`**（`motion_config` 5/5、`shape_config` 3/3，`0.01s`） |
| 4 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx` | Paseo（`NSH-36 M3E Expressive R241F` / `nsh36-verify`） | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 5 | `/Users/glow/.nsh/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx`（`nsh 0.12.0 (7b4d3a7)`） | Paseo（`NSH-36 M3E Expressive R241F` / `nsh36-verify`） | `1` | `nsh-app-nsh-m3-4aa20876-describe` 链接失败：`ort-sys` 找不到 `libonnxruntime`（`_OrtGetApiBase` undefined），离线模式无法下载预编译库 |
| 6 | 搜索本机 `libonnxruntime`（`/opt/homebrew/lib`、`/usr/local/lib`、`~/.cache`、`nsh/workbench/target`） | Paseo（`nsh36-verify`） | `0` | 未找到任何预缓存 `onnxruntime` 动态库 |

## 3. 截图与四联图状态

- **既有 NSH 截图（本轮因上述链接阻塞未刷新，保留 2026-12-31 08:17–08:18 原图）**：
  - `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_dark.png`
  - `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_light.png`
  - `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_energy_dark.png`
  - `nsh/migration/screenshots/group_m3e_expressive/expressive_mobile_dark.png`
  - `nsh/migration/screenshots/group_m3e_expressive/expressive_mobile_light.png`
- **四联图（`compare_parity.py`）**：未生成（`MAE` / `Match(<=12)` = **N/A**）。原因：`nsh 0.12.0` 离线链接 `ort-sys` 失败无法重采 NSH 图，且 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 下无同内容 `ExpressiveShowcase` Flutter 基线（严禁跨页混比或伪造四联图）。

## 4. 阻塞路径与剩余步骤

1. **解决 `ort-sys` 离线链接**：在宿主机配置 `libonnxruntime`（`ORT_LIB_PATH` 或 `brew install onnxruntime`）或允许联网构建一次以缓存预编译库，同时统一 `nsh-latest` 指向 `nsh 0.12.0`（`/Users/glow/.nsh/bin/nsh`）。
2. 重跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH" \
     /Users/glow/.nsh/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx
   ```
   确认全部用例（含新增 `Rust Core adapters` 用例）通过并刷新 5 张截图。
3. 补采同尺寸/同主题/同内容 Flutter `ExpressiveShowcase` 基线后，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 生成四联图并记录真实 `MAE` / `Match(<=12)`。
