# Handoff: [V29-R240C-HEL-SITE-KONACHAN] `NSH-22` Konachan 实测验证、10 张截图采集与四联对照结果

- **任务唯一标记**: `V29-R240C-HEL-SITE-KONACHAN`
- **方向**: worker (`@group-konachan`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md`（`ordinal: 22000`，依赖 `NSH-13` / `NSH-14`，状态保持 `In Progress`）
- **结论**: **`PARTIAL`（绝不标 `VERIFIED`）** — 已在专用 Paseo 终端跑通 **4/4 单测（`__NSH_TEST_EXIT=0__`）**、采集 **10 张真实 macOS NSH Retina 截图**、产出 **2 张四联对照图并记录实测 MAE/Match**；因缺失真实 Konachan Flutter 基线及 2 项 shim 响应式缺陷，不标记 `VERIFIED`。

## 1. 环境与磁盘告警记录

- `zeron status`（非联网）: `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- `zeron status`（开启联网）: `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`。
- 磁盘检查 `df -h / /Users/glow/Base/Code/Freya/Venire`:
  - `/`: `Size 460Gi`, `Used 13Gi`, `Avail 996Mi`, `93%`
  - `/System/Volumes/Data`: `Size 460Gi`, `Used 431Gi`, `Avail 996Mi`, `100%`（**可用不足 1Gi，本轮未触发任何 Cargo 全量重建**）。
- 执行通道：由于当前沙箱环境限制 macOS host 窗口采图，已按规则创建专用 Paseo 工作区（`V29-R240C NSH-22 Konachan 验证与截图`）与终端 `r240c-konachan` 完成真实 `nsh test --target macos --offline` 与采图。

## 2. 隔离目录与本轮变更（零触碰共享热点）

全部改动严格隔离于 `nsh/migration/screenshots/group_konachan_r240c/`（从 `group_konachan_r236/` 复制，排除 `.nsh` 缓存，未修改 `group_konachan/`、`group_konachan_r236/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）：

1. `nsh/migration/screenshots/group_konachan_r240c/nsh-m3.shim.tsx`
   - 补齐 4 个缺失组件导出：`LoadingIndicator`、`Shape`、`Carousel`、`CarouselItem`（解决 `PtiloOverlayArtworkCard` / `PtiloArtworkBadgeRow` / `VenireExpressiveCarousel` 的 `[MISSING_EXPORT]` 阻塞）。
   - 补齐暗色/亮色色板中的 `tertiaryContainer` 与 `onTertiaryContainer`（消除 `warn invalid value for style` 并修复 `Q` 评级角标背景缺失）。
   - 修复 `Button` 在 `disabled` 状态下仍保留 `onPress` 边界守卫（解决 `id:konachan-page-prev` 在第 1 页点击断言失败）。
   - 修复 `Badge` 文本直读 `props.label` 表达式以恢复响应式更新（解决 `常规 · 暗` 未切换为 `常规 · 亮` 的断言失败）。
2. `nsh/migration/screenshots/group_konachan_r240c/KonachanRealParity.tsx`
   - 将 `onPress` 上移至 `<Card testID="site-feed-card-${item.id}">`，修复 `id:site-feed-card-375201` 可点击定位。
   - 将 `effectiveState` 改为响应式函数 `effectiveState()` 并更新 3 处引用，修复空态/错误态切换。

## 3. 执行命令与退出码

- `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_konachan_r240c && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline KonachanRealParity.test.tsx`（在 Paseo 终端执行）
  - **退出码**: `0`（`__NSH_TEST_EXIT=0__`）
  - **结果**: `4 tests: 4 passed, 0 failed (6.3s)`
    - `NSH-22 Konachan preset invariants align with Dart manifest` (2ms) PASS
    - `NSH-22 Konachan grid metrics avoid mobile overflow and scale on desktop` (0ms) PASS
    - `NSH-22 Konachan detail route contract & tag filtering` (0ms) PASS
    - `NSH-22 Konachan Showcase (Desktop Dark/Light, Mobile, Search/Tags, Empty/Error, Detail Contract)` (6.2s) PASS
- `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（桌面端 & 移动端）
  - 桌面端退出码: `0`
  - 移动端退出码: `0`

## 4. 实测 MAE / Match 与四联对照图

> 说明：`nsh/migration/screenshots/flutter_latest/konachan/{desktop,mobile}/` 不存在，以下四联图使用同原型 Booru 参考截图 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png` 生成，**明确标注为非真实 Konachan 基线诊断对照**。

| 端型 / 场景 | 参考基准（Flutter） | NSH 实拍截图 | 四联对照图 | MAE | Match (`<=12`) |
|---|---|---|---|---:|---:|
| Desktop Dark (`1920×1208`) | `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png` | `nsh/migration/screenshots/group_konachan_r240c/nsh/konachan_desktop_dark_latest.png` | `nsh/migration/screenshots/group_konachan_r240c/compare/konachan_vs_safebooru_ref_desktop_dark.png` | `35.33` | `46.7%` |
| Mobile Dark (`586×1208`) | `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png` | `nsh/migration/screenshots/group_konachan_r240c/nsh/konachan_mobile_dark_latest.png` | `nsh/migration/screenshots/group_konachan_r240c/compare/konachan_vs_safebooru_ref_mobile_dark.png` | `52.84` | `34.0%` |

## 5. 本轮产出的 10 张 NSH 实拍截图

目录：`nsh/migration/screenshots/group_konachan_r240c/nsh/`

1. `konachan_desktop_dark_latest.png` (274,161 bytes)
2. `konachan_desktop_dark_day_dated.png` (242,189 bytes)
3. `konachan_desktop_dark_detail_contract.png` (258,082 bytes)
4. `konachan_desktop_dark_empty.png` (148,816 bytes)
5. `konachan_desktop_dark_error.png` (154,666 bytes)
6. `konachan_desktop_light_day.png` (234,068 bytes)
7. `konachan_desktop_energy_dark.png` (234,538 bytes)
8. `konachan_desktop_energy_light.png` (234,535 bytes)
9. `konachan_mobile_dark_latest.png` (104,525 bytes)
10. `konachan_mobile_light_latest.png` (104,525 bytes)

## 6. 源码核对与目视核验发现的真实差异

- **真源核对一致**：对照 `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（`konachan`、`booru.konachan`、`moebooru`、`0xFF8B4F9E`）与 `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart`（`home` 视图 `latest/day/week/month`、`sorts` `date_desc/date_asc/score_desc/random`、`contentTypes` `["illustration"]`），`konachan_preset.ts` 与 `konachan_contract.ts` 一致。
- **Rust Core 现状**：`grep` 检查 `core/venire_state_core` 仅在 `src/domain/detail_panel/translation.rs:91` 存在 `"yandere" | "konachan" | "konachan_com" => "moebooru"`，尚无独立站点配置切片（需后续 `coordinator` 统筹下沉）。
- **视觉实查已修复项**：
  - `konachan_desktop_dark_detail_contract.png`：卡片 `#3` 的 `Q` 评级角标已正常呈现 `tertiaryContainer` + `onTertiaryContainer` 背景与前景色；详情契约预览条 `#375201 / general / 画师: ask · https://konachan.com/post/show/375201 / 关闭预览 ×` 清晰无截断。
- **视觉实查待修复项（不伪造 VERIFIED）**：
  1. `konachan_desktop_light_day.png`：徽标文本已切换为 `常规 · 亮`，但页面背景色与文字色板未跟随重绘（shim 内的 `ThemeProvider` 未触发整树色彩信号重渲染）。
  2. `konachan_mobile_dark_latest.png`：`KonachanParityBody` 内 `const compact = props.isCompact();` 为首帧静态求值，导致移动测试点击 `toggle-compact` 后仍渲染桌面 `NavigationRail` 并裁切右侧内容，未切换至底部 `NavigationBar`。
  3. 缺失真实 Konachan Flutter 桌面/移动基准截图（`flutter_latest/konachan/{desktop,mobile}/`），故桌面 `Match=46.7%`、移动 `Match=34.0%` 均未达 `>=95%` 验收门禁。
