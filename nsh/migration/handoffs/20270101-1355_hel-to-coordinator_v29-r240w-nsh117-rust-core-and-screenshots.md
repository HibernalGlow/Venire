# V29-R240W-HEL-FEAT-NSH117 Handoff

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-01 13:55
- **Task**: `NSH-117` — Rossi 漫画详情首屏布局与独立设置 (`ordinal: 116000`, `dependencies: []`, `status: In Progress`)
- **Unique Tag**: `[V29-R240W-HEL-FEAT-NSH117]`
- **Verdict**: **IN PROGRESS / NOT VERIFIED**（已完成 Rust Crux 领域切片下沉、桥接暴露、薄适配改造、以及全部 5 张 macOS 真实 NSH 截图 + 四联状态差异图实测；因 `flutter_latest/rossi/` 仍无真实 Flutter 基线 PNG，暂不标 `VERIFIED`，保留 AC #4 未勾选）

## 1. 本轮代码变更（多文件闭环，未触碰共享热点）

1. **新增纯框架无关 Rust Core 切片**：`core/venire_state_core/src/domain/rossi_detail_layout.rs`
   - 零 UI/Flutter/NSH/存储引擎依赖，包含 `RossiDetailLayout`、`RossiDetailLayoutPatch`、`RossiDetailSourceRecord`、`RossiDetailLayoutSnapshot`（含单调递增 `revision`）、`RossiDetailWritePlan`、`RossiDetailLayoutState`。
   - 完整实现：
     - 默认值 `fullscreen: false, preview_percent: 28, tags_first: false`
     - `clamp_preview_percent` 钳制 `15..=60`（非有限值回退 `28`）
     - `rossi_preview_height(height, strip, percent)` 计入缩略条预算并保底短窗操作高度（`145px` 预留、`60px` 最小主体）
     - `rossi_source_key(plugin_id)` 对齐 JS `encodeURIComponent(id).replaceAll(".", "%2E")`
     - `plan_set_independent` 首次开启复制整站配置、关闭后保留上次私有值
     - `plan_update_layout` / `plan_reset_layout`（`detached: true` 保留 `fullscreen`）
   - 内置 4 项单元测试全部通过。
2. **导出域切片**：`core/venire_state_core/src/domain/mod.rs`（新增 `pub mod rossi_detail_layout;`）。
3. **桥接暴露**：`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
   - 在 `RossiQuery` 新增 7 个只读投影/规划操作：`detail_layout_resolve`、`detail_layout_clamp_percent`、`detail_layout_preview_height`、`detail_layout_source_key`、`detail_layout_set_independent`、`detail_layout_update`、`detail_layout_reset`。
4. **TS 改为薄适配委托**：`nsh/workbench/src/rossiDetailLayouts.ts`
   - 优先委托 `runRossiQuery` 调用 Rust Crux 切片维护 `revision` 与写计划；仅在无原生 `StateFacade` 的纯 JS/shim 测试环境下回退最小逻辑。
5. **修复隔离截图测试与 shim**：
   - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh-m3.shim.tsx`：补齐 `Switch` 的 `label` 与 `{ checked }` 事件签名、`Slider` 的 `{ value }` / `onChangeEnd` 签名。
   - 新增确定性状态入口：`StateTagsFirstDark.tsx`、`StateLightSingleDetached.tsx`、`StateMobileDark.tsx`、`StateMobileLight.tsx`，并更新 `Nsh117RossiDetailParity.test.tsx` 改用 `open("./App.tsx")` 与正确的 `nsh/test` 断言 API。

## 2. 执行环境、命令与实测结果

- **磁盘空间**：`df -h / /Users/glow` → 可用 **`23Gi`**（95% 容量，未触发 `no space left on device`）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；但 `zeron tool list` 返回 `HTTP 403: bearer token belongs to a different agent process`。
- **Paseo 独立终端兜底**：已按 `paseo-cli` 规范创建独立会话 `NSH-117 Rossi Detail Verification (R240W)` / 终端 `nsh117-verify`（项目 `Venire`），在真实 macOS WindowServer 环境下完成全部构建、单测、截图与四联图。
- **NSH 版本核查**：`build/nsh/nsh-latest/bin/nsh --version` = `nsh 0.11.1 (9b9260c)`；`~/.nsh/bin/nsh --version` = `nsh 0.12.0 (7b4d3a7)`。

| 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_detail_layout -- --nocapture` | `0` | **`4 passed; 0 failed`** (`0.01s`) |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib` | `0` | **`25 passed; 0 failed`** (`0.03s`) |
| `cd nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail && .../build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh117RossiDetailParity.test.tsx` | `0` | **`4 tests: 4 passed, 0 failed`** (`3.4s`)，产出 5 张 Retina PNG |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | `MAE=4.56, Match(<=12)=88.3%`（**NSH 状态差异图**：Read-First 28% vs Tags-First 40%） |

## 3. 截图与四联图路径

- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_dark_1280x800.png` (287K, 2560×1600)
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_dark_tags_first_1280x800.png` (291K, 2560×1600)
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_light_single_detached_1280x800.png` (274K, 2560×1600)
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/mobile_narrow_dark_390x844.png` (197K, 780×1688)
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/mobile_narrow_light_390x844.png` (128K, 780×1688)
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/compare/nsh_state_diff_read_vs_tags_1280x800.png` (649K, 10300×1656，4× 差异图清晰显示高度 `158px->254px`、滑块 `28%->40%`、`阅读在前/标签在前` 选中态切换及两行位置互换)

## 4. 自查发现的视觉细节与剩余阻塞

1. **浅色 shim 渲染小瑕疵**：检视 `desktop_wide_light_single_detached_1280x800.png` 可见单话紧凑行 (`开始阅读 | 单行本全一话 | 下载`) 与悬浮台隐藏 `当前页全屏` 开关均已正确生效，但 `nsh-m3.shim.tsx` 的 `currentIsDark` 信号在首帧切换浅色前就被 `Switch` 标签与 `Chip` 读取，导致 `此漫画源单独设置` 文字过淡、`Chip` 背景偏深。真实 `nsh-m3` 宿主无此 shim 问题，后续更新 shim 时可改为响应函数读取主题色。
2. **缺失真实 Flutter Rossi 基线 PNG**：`nsh/migration/screenshots/flutter_latest/rossi/` 与 `rossi_latest/macos/` 仍为空，本轮只能产出 NSH 实采 5 态图与 NSH 状态差异四联图，**不得**将其冒充 Flutter-vs-NSH `VERIFIED`。
3. **下一步**：补采真实 Flutter Rossi 漫画详情桌面/窄屏浅深色基线图至 `nsh/migration/screenshots/flutter_latest/rossi/` 后，用 `compare_parity.py` 实测双端 `MAE/Match(<=12) >= 95%` 再勾选 AC #4。
