# Handoff: V29-R240G-HEL-SITE-PAWCHIVE (`NSH-15` Pawchive 多站点适配与基准截图验收)

- **时间**: 2027-01-02 04:56 (+09:00)
- **轮次标记**: `V29-R240G-HEL-SITE-PAWCHIVE`
- **方向**: worker (`@group-pawchive`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-15 - 多站点适配-Pawchive-UI-适配与基准截图验收.md`（`ordinal: 15000`，依赖 `NSH-13` / `NSH-14`）
- **状态**: **`PARTIAL`**（严格**不标 `VERIFIED`**）

## 1. 变更与隔离产物清单

本轮产物严格隔离在独立目录，未覆盖 `group_pawchive/`、`group_pawchive_r236/` 或 `group_pawchive_r238b/`，未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 等共享热点文件，未执行 `git commit`：

1. **纯 Rust Crux 站点配置切片（新增）**:
   - `core/venire_state_core/src/domain/pawchive_site.rs`（703 行）
     - 1:1 对齐 Flutter 源码：`ptilo_site_archetype.dart`（`creator_archive` 原型、`default_home_tab_name: "SEARCH"`、`accent_color_argb: 0xFFC05621`、`allowsTabName` / `tabLabel` 语义门控）、`ptilo_pawchive_creators_view.dart`（`booru:pawchive:<service>:<id>` 解析与 `width >= 1040 ? 3 : width >= 600 ? 2 : 1` 响应式列数）、`ptilo_pawchive_account_card.dart`（`Cookie / Password` 登录模式、同步关注/导入收藏/回推/登出/重试状态机）。
     - `PawchiveEvent` → `PawchiveState::apply`（单调递增 `revision`，no-op 不递增）→ `PawchiveViewModel` 不可变快照及完整单元测试。
   - `core/venire_state_core/src/domain/mod.rs`：追加导出 `pub mod pawchive_site;`。
2. **R240G 隔离验证套件**:
   - `nsh/migration/screenshots/group_pawchive_r240g/`
     - `nsh.json`（独立 AppID `io.github.hibernalglow.venire.pawchive.r240g`）
     - `pawchive_core_snapshot.ts`（Rust Core `pawchive_site.rs` 只读契约镜像）
     - `PawchiveM3SiteHome.tsx`（839 行，接入 `pawchive_core_snapshot.ts`，`0` 硬编码 hex、`0` `numberOfLines`、`0` 内联 `<svg>`，全量复用 `nsh-m3@0.3.3` 组件）
     - `nsh-m3.shim.tsx`（补充隔离测试所需的 `LoadingIndicator`、`Carousel`、`CarouselItem` 最小 shim 导出）
     - `PawchiveM3Parity.test.tsx`（桌面端与移动端全状态矩阵测试）
3. **本轮新采 NSH 实机截图（7 张）**:
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_desktop_dark_latest.png` (496,052 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_desktop_dark_day_date.png` (455,030 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_desktop_dark_creators.png` (222,820 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_desktop_light_latest.png` (415,419 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_mobile_dark_latest.png` (191,232 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_mobile_dark_day.png` (152,606 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/nsh/pawchive_m3_mobile_light_latest.png` (192,128 B)
4. **四联对照图（诊断对照 Ptilo `tab-following.png` 参考）**:
   - `nsh/migration/screenshots/group_pawchive_r240g/compare/pawchive_r240g_vs_ptilo_following_ref_desktop_4panel.png` (5,156,932 B)
   - `nsh/migration/screenshots/group_pawchive_r240g/compare/pawchive_r240g_vs_ptilo_following_ref_mobile_4panel.png` (1,621,885 B)
5. **本交接文件**:
   - `nsh/migration/handoffs/20270102-0456_worker-to-coordinator_v29-r240g-hel-site-pawchive.md`

## 2. 执行命令、退出码与实测指标

| 命令 / 通道 | 退出码 | 结果 |
| --- | --- | --- |
| `df -h / /System/Volumes/Data` | `0` | 可用 `35Gi`（容量 92%）；`/Volumes/VenireBuild` / `/Volumes/BOX` 可用 `152Gi` |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| Paseo 独立会话 `V29-R240G Pawchive (NSH-15) Verification` → `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline PawchiveM3Parity.test.tsx` | **`0`** | **`2 tests: 2 passed, 0 failed (7.8s)`**，7 张新鲜截图全部落盘 |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Desktop 诊断对照） | **`0`** | **`MAE=64.00, Match(<=12)=23.2%`** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Mobile 诊断对照） | **`0`** | **`MAE=66.30, Match(<=12)=19.8%`** |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml pawchive_site -- --nocapture`（Paseo 终端） | `101` | 本切片 `pawchive_site.rs` **零编译错误**；阻塞于并行任务在 `core/venire_state_core/src/domain/mod.rs:44-45` 重复声明 `pub mod native_primitives;` 及 `src/domain/native_primitives.rs:226` `kind` 字段与 `#[serde(tag = "kind")]` 冲突（未擅自改动他人文件） |
| 静态合规扫描（`grep -n -E "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" PawchiveM3SiteHome.tsx`） | `0` | 代码零命中（仅 JSDoc 注释）；`PawchiveM3SiteHome.tsx` `839` 行（<=1000） |

## 3. 视觉目检结论（已直接查看两张四联图）

- **桌面端与移动端 NSH Panel 2**：
  - 顶栏 `归档 Pawchive` + `最新 / 日榜 / 周榜 / 月榜` Connected ButtonGroup 完整无溢出。
  - 平台筛选 Chips（`全部平台 / Fanbox / Patreon / Fantia / Gumroad`）正常换行，选中态清晰。
  - 账户同步/导入快捷卡（`创作者归档 · Fanbox / Patreon` + `就绪` 徽标 + `同步关注 / 导入收藏`）层级干净。
  - 作品卡片（`Winter Sketchbook & PSD Pack`、`2026-12 Character Sheet (3P)`、`Timelapse Clip + Wallpaper`、`Brushes & Lighting Study`）与底部 Dock（`首页 / 关注创作者 / 我的`）对齐良好、无截断无缺图标。
- **差异来源（非 Pawchive 实机差异）**：
  - Panel 1 仍为 Ptilo 主站 `tab-following.png` 参考图（含推荐画师轮播与真实插画），并非 Pawchive `creator_archive` 真实基线，因此 `MAE=64.00 / 66.30` 与 `Match(<=12)=23.2% / 19.8%` 仅作布局诊断参考。

## 4. 当前阻塞与下一步建议

1. **真实 Flutter Pawchive 基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/` 尚不存在；需由 `coordinator` 或实机采集流程启动 `vendor/ptilo` 切换至 `Pawchive` 采集桌面 `1920×1209` 与移动 `585×1209` 真图后重跑四联图验收（目标 `Match(<=12px) >= 95%`）。
2. **`venire_state_core` 并行构建冲突**：待负责 `native_primitives.rs` 的并行任务修复 `domain/mod.rs` 重复导出与 `serde` tag 冲突后，复跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml pawchive_site` 补齐 Rust 单测绿色退出码。
