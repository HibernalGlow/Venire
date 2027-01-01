# Handoff: group-booruflow -> coordinator (`V29-R240G-HEL-SITE-BOORUFLOW`)

- **任务卡**: `NSH-30`（`backlog/tasks/nsh-30 - 多站点适配-BooruFlow-UI-适配与基准截图验收.md`，ordinal `30000`）
- **轮次标记**: `V29-R240G-HEL-SITE-BOORUFLOW`
- **日期**: 2027-01-01
- **状态**: **`PARTIAL` / `BLOCKED`**（Rust Core 切片已落盘，隔离 Harness `nsh test --target macos --offline` 1/1 通过，10 张新鲜截图与 2 张诊断四联图已生成并目检通过；因 `nsh/migration/screenshots/flutter_latest/booruflow/` 真实 BooruFlow Flutter 基准截图仍缺失，且 `venire_state_core` 存在其他并行任务的 `reader_bindings/mod.rs` 编译阻塞，严格**不标 `VERIFIED`**）

## 1. 变更文件清单（严守隔离边界，零触碰共享热点文件）

1. **Rust Core 纯 Crux 领域切片（新建）**:
   - `core/venire_state_core/src/domain/booruflow_site.rs`：将 BooruFlow (`custom_multi` / `all_prisma`) 全部站点差异参数下沉为框架无关 Rust 状态切片（`BooruFlowSitePreset`、`BooruFlowSourceId`、`BooruFlowDockTabId`、`BooruFlowRating`/`BooruFlowRatingFilter`、`BooruFlowLayoutMode`、`BooruFlowThemeMode`、`BooruFlowViewState`、`BooruFlowEvent` -> `apply()` 单调递增 `revision`、`BooruFlowViewModel` 不可变快照、`clamp_aspect_ratio([0.55, 1.85])`、`dedupe_works_by_md5`、`resolve_booru_card_title` 与 3 组单元测试）。
   - `core/venire_state_core/src/domain/mod.rs`：仅新增 1 行 `pub mod booruflow_site;`。
2. **隔离截图与视觉修复目录（新建，未覆盖原 `group_booruflow/`）**:
   - `nsh/migration/screenshots/group_booruflow_r240g/nsh.json`（零依赖 `resolve.alias` shim 架构，避开 `.nsh` 缓存/锁冲突）
   - `nsh/migration/screenshots/group_booruflow_r240g/tsconfig.json`
   - `nsh/migration/screenshots/group_booruflow_r240g/App.tsx`
   - `nsh/migration/screenshots/group_booruflow_r240g/booruflow_preset.ts`
   - `nsh/migration/screenshots/group_booruflow_r240g/nsh-m3.shim.tsx`（补充 `NavigationRail` / `NavigationRailItem` / `NavigationBar` / `NavigationBarItem` 图标槽位、`LoadingIndicator` / `Carousel` / `CarouselItem` 及 `secondaryContainer` / `tertiaryContainer` 色彩角色）
   - `nsh/migration/screenshots/group_booruflow_r240g/nsh-m3-icons.shim.ts`
   - `nsh/migration/screenshots/group_booruflow_r240g/BooruFlowRealParity.tsx`（修复 4 项目检视觉缺陷：① 顶部工具栏 `瀑布`/`Sage 暗` 改为单行 pill 按钮消除圆形两行换行；② 移动端 `293pt` 来源范围条与 `MD5 去重` 胶囊自动换行消除右侧裁切；③ 移动端卡片底栏 `artistName` `flexShrink: 1` + `♥` 收藏数 `flexShrink: 0` 消除裁切；④ `NavigationRail` / `NavigationBar` 激活胶囊内补齐 `VenireGlyph` 矢量图标）
   - `nsh/migration/screenshots/group_booruflow_r240g/BooruFlowRealParity.test.tsx`
3. **本交接文件（追加）**:
   - `nsh/migration/handoffs/20270101-1230_group-booruflow-to-coordinator_v29-r240g-hel-site-booruflow.md`
4. **未触碰**: `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`、`src/domain/reader_bindings/mod.rs`；未执行 `git commit`。

## 2. 实测验证命令与退出码（Paseo 专用会话：`NSH-30 BooruFlow R240G Verification` / 终端 `verify-r240g`）

- **磁盘空间检查 (`df -h`)**: `/System/Volumes/Data` 可用 `35Gi`（容量 92%），未触发 `<1Gi` 磁盘阻塞。
- **Zeron 状态 (`/Users/glow/.local/zeron-cli/zeron status`)**: `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`；沙箱 `client:run_command` 拦截 `~/.rustup` (`os error 17`)，已按规范切至专用 Paseo 终端 `verify-r240g` 完成全部验证。
- **NSH 测试与截图采集**:
  - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_booruflow_r240g && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BooruFlowRealParity.test.tsx`
  - 退出码：**`0`**（`✓ 1 test: 1 passed, 0 failed (6.3s)`，零色彩角色告警）
- **Rust Core 单测**:
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib booruflow_site --offline`
  - 退出码：**`101`**（非本文件错误：`core/venire_state_core/src/domain/reader_bindings/mod.rs:245,256` 报错 `no variant named InvalidTransition found for enum revision::StateError`；`booruflow_site.rs` 零报错。严守边界未改动他人 WIP 文件）
- **四联对照图生成（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）**:
  - **Desktop**（vs `flutter_latest/ptilo/desktop/tab-search.png` **参考图，非 BooruFlow 真实基线**）: `exit_code: 0`，**`MAE=37.82, Match(<=12)=46.4%`**
    - 输出：`nsh/migration/screenshots/group_booruflow_r240g/compare/booruflow_vs_ptilo_search_desktop_4panel.png`
  - **Mobile**（vs `flutter_latest/ptilo/mobile/search-local.png` **参考图，非 BooruFlow 真实基线**）: `exit_code: 0`，**`MAE=74.90, Match(<=12)=19.9%`**
    - 输出：`nsh/migration/screenshots/group_booruflow_r240g/compare/booruflow_vs_ptilo_search_mobile_4panel.png`

## 3. 新鲜截图清单（10 张，`nsh/migration/screenshots/group_booruflow_r240g/nsh/`）

- `booruflow_desktop_sage_dark.png` (332,308 B, 1920×1208)
- `booruflow_desktop_sage_light.png` (260,050 B, 1920×1208)
- `booruflow_desktop_energy_dark.png` (289,985 B, 1920×1208)
- `booruflow_desktop_energy_light.png` (285,231 B, 1920×1208)
- `booruflow_desktop_sage_dark_empty.png` (169,544 B, 1920×1208)
- `booruflow_desktop_sage_dark_error.png` (170,370 B, 1920×1208)
- `booruflow_mobile_sage_dark.png` (176,413 B, 586×1208)
- `booruflow_mobile_sage_light.png` (170,186 B, 586×1208)
- `booruflow_mobile_energy_dark.png` (184,733 B, 586×1208)
- `booruflow_mobile_energy_light.png` (179,825 B, 586×1208)

## 4. 阻塞与后续步骤

1. **真实基线缺失**：`nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/` 仍不存在；本次四联图仅与 Pixiv 搜索页（`tab-search.png` / `search-local.png`）做诊断对照，故 `MAE/Match` 不代表 BooruFlow 真实还原度。
2. **共享 Rust 编译阻塞**：待 `reader_bindings/mod.rs` 修复 `StateError::InvalidTransition` 后，重跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib booruflow_site --offline`。
3. **待 `coordinator` 合入**：在统一合入阶段将 `booruflow_site.rs` 绑定至 NSH 运行时桥接并补齐真实 BooruFlow 桌面/移动基线截图后，再验收 `Match(<=12px) >= 95%`。
