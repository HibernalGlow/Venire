# Handoff Receipt: V29-R215J-HEL-CLEAN-ARTIST-A

- **任务**：画师组件禁用 NSH API 清理 A 真实截图与 4-Panel 对照（`V29-R215J-HEL-CLEAN-ARTIST-A`）
- **日期**：2026-12-30
- **状态**：`MEASURED / PARITY_BELOW_GATE`（已完成双端同尺寸自采与 4-Panel 生成，未达 `>=95%` 验收线，**未标 VERIFIED**）
- **目录**：`nsh/migration/screenshots/group_artist_clean_a/`（原仓不存在该目录，按独立零依赖 shim harness 新建，不覆盖并行工作）
- **未改动边界**：未修改 `vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）及 `nsh/packages/venire-ui/src/components/` 源码；未执行 `git commit`。

## 1. 基线与原图精确尺寸核验

| 端 | 基线 / 原图路径 | 精确尺寸 | 字节数 |
| --- | --- | --- | ---: |
| Desktop Flutter | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-trendingArtist.png` | `1920×1209` | 475,887 |
| Desktop NSH | `nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_desktop_1920x1209.png` | `1920×1209` | 184,777 |
| Mobile Flutter | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-trendingArtist.png` | `585×1209` | 337,197 |
| Mobile NSH | `nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_mobile_585x1209.png` | `585×1209` | 130,697 |

> 严格同尺寸对比，未做跨尺寸混比。同组其余备选基线已核实但本轮未混用：`shaft-artistTotal.png` 与 `shaft-artistAvg.png`（桌面均为 `1920×1209`，移动均为 `585×1209`）。

## 2. 执行命令与退出码

- **Zeron CLI 状态检查**：
  - `/Users/glow/.local/zeron-cli/zeron status`（带本地回环权限）→ 退出码 `0`
  - 输出：`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`、`device: glow-air`
- **直接沙盒内 `nsh test` 阻塞记录（已通过 Zeron MCP `run_command` 绕开）**：
  - 无网络权限：`cannot start a dev server: Operation not permitted (os error 1)`（退出码 `1`）
  - 仅网络回环权限：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`（60s 超时，退出码 `1`）
- **Zeron MCP `run_command`（`glow-air`）实测**：
  1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ArtistCleanADesktop.test.tsx` → 退出码 **`0`**（`1 passed, 0 failed`, 5.2s）
  2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ArtistCleanAMobile.test.tsx` → 退出码 **`0`**（`1 passed, 0 failed`, 3.4s）
  3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ArtistCleanASmoke.test.tsx` → 退出码 **`1`**（见第 5 节阻塞说明）
- **4-Panel 生成命令（均退出码 `0`）**：
  - Desktop：`uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-trendingArtist.png" "nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_desktop_1920x1209.png" "nsh/migration/screenshots/group_artist_clean_a/compare/desktop_4panel.png" "V29-R215J Artist Clean A - Desktop (1920x1209)"` → `MAE=14.08, Match(<=12)=46.3%`
  - Mobile：`uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-trendingArtist.png" "nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_mobile_585x1209.png" "nsh/migration/screenshots/group_artist_clean_a/compare/mobile_4panel.png" "V29-R215J Artist Clean A - Mobile (585x1209)"` → `MAE=26.08, Match(<=12)=44.6%`

## 3. 4-Panel 产物路径与指标汇总

| 端 | 4-Panel 输出路径 | MAE | Match(<=12) | 门禁 (`>=95%`) |
| --- | --- | ---: | ---: | --- |
| Desktop (`1920×1209`) | `nsh/migration/screenshots/group_artist_clean_a/compare/desktop_4panel.png` | **14.08** | **46.3%** | 未达标 |
| Mobile (`585×1209`) | `nsh/migration/screenshots/group_artist_clean_a/compare/mobile_4panel.png` | **26.08** | **44.6%** | 未达标 |

## 4. 区域像素统计与 Top 5 差异

### 分区指标

- **Desktop (`1920×1209`)**：
  - Left sidebar rail `[0,0,108,1209]`：`MAE=19.44`, `Match=4.9%`
  - Top header bar `[108,0,1920,90]`：`MAE=7.05`, `Match=89.5%`
  - Rank category pills `[108,90,1920,165]`：`MAE=21.78`, `Match=71.6%`
  - Period chips `[108,165,1920,235]`：`MAE=3.61`, `Match=89.6%`
  - Artist card list `[108,235,1920,1209]`：`MAE=14.49`, `Match=40.3%`
  - Card avatar col `[215,240,320,1180]`：`MAE=59.81`, `Match=27.8%`
  - Card delta pill col `[1660,240,1890,1180]`：`MAE=16.83`, `Match=37.0%`
- **Mobile (`585×1209`)**：
  - Top header bar `[0,0,585,145]`：`MAE=14.97`, `Match=81.3%`
  - Rank category pills `[0,145,585,215]`：`MAE=31.54`, `Match=50.8%`
  - Period chips `[0,215,585,290]`：`MAE=25.95`, `Match=34.3%`
  - Artist card list `[0,290,585,1090]`：`MAE=26.40`, `Match=41.4%`
  - Bottom floating nav pill `[0,1090,585,1209]`：`MAE=34.32`, `Match=24.1%`

### Top 5 差异

1. **头像占位符 vs 真实画师头像**（Desktop 头像列 `MAE=59.81 / Match=27.8%`）：NSH harness 未提供真实画师头像素材，回退至紫底首字母圆标；Flutter 基线显示真实圆形头像。
2. **卡片背景与强调色未接入 `ptiloSage` 动态主题**：`PtiloShaftTrendingArtistCard` 内部硬编码 `#1C1F26` 卡片底色及蓝紫系 `PtiloShaftRankBadge` / `PtiloShaftMetricPill`，与 Flutter 基线（`#1a1d16` 卡片底、`#314e19` 绿色关注增量胶囊）存在系统性色差。
3. **卡片行高与纵向节奏漂移**：NSH 卡片明显偏矮（桌面端 8 张卡仅覆盖到约中部偏下，移动端露出第 7 张），导致第 2 张卡起出现逐行累计的纵向错位。
4. **移动底部悬浮导航栏缺图标与选中态光晕**（Mobile 底栏 `MAE=34.32 / Match=24.1%`）：harness 底栏仅绘制简化纯文字胶囊，未挂载 4 个导航图标与表达性选中态背景形状。
5. **左侧边栏与榜单分类胶囊缺前置矢量图标**（Desktop 边栏 `MAE=19.44 / Match=4.9%`，Mobile 榜单胶囊 `MAE=31.54 / Match=50.8%`）：harness 使用简化 Unicode 字符且省略榜单标签前置图标，同时 `period chips` 在移动端基线位置更靠下。

## 5. R210 已清理画师文件静态审计与冒烟阻塞说明

- **静态审计（`nsh/packages/venire-ui/src/components/detail/*artist*.tsx`）**：
  - R210 批次 4 文件均保持 **0 hits**：`ptilo_artist_platform_identities.tsx` (529 行)、`ptilo_artist_related_sheet.tsx` (480 行)、`ptilo_artist_selection_bar.tsx` (435 行)、`ptilo_artist_workspace.tsx` (433 行)。
  - 其他未在本批清理的同目录画师文件仍有禁用 API 残留：`ptilo_artist_workspace_profile.tsx` (15)、`ptilo_artist_workspace_grid.tsx` (12)、`ptilo_artist_mix_source_bar.tsx` (7)、`ptilo_artist_novel_series_section.tsx` (7)、`ptilo_artist_manga_series_section.tsx` (5)、`ptilo_artist_mix_controls.tsx` (5)、`ptilo_artist_creator_host.tsx` (3)。
- **`ArtistCleanASmoke.test.tsx` 冒烟报错（剩余步骤）**：
  - 修正导入名为真实导出 `PtiloRelatedArtistsSheet` / `PtiloArtistPlatformIdentitiesCard` 后，运行时抛出：`Error: cannot read property 'onSecondaryContainer' of undefined at actionFgColor (ptilo_artist_selection_bar.tsx:61:9)` 与 `onError of undefined`。
  - 根因：从 `group_c_topbar_real` 复制的零依赖 `nsh-m3.shim.tsx` 未提供 `useVenireExpressiveTheme().scheme` 语义色对象（或需在 smoke harness 外包 `VenireExpressiveThemeProvider`）。

## 6. 新增文件清单（仅限本批隔离目录与回执）

- `nsh/migration/screenshots/group_artist_clean_a/nsh.json`
- `nsh/migration/screenshots/group_artist_clean_a/App.tsx`
- `nsh/migration/screenshots/group_artist_clean_a/nsh-m3.shim.tsx`
- `nsh/migration/screenshots/group_artist_clean_a/nsh-m3-icons.shim.ts`
- `nsh/migration/screenshots/group_artist_clean_a/venire-ptilo-native.mock.ts`
- `nsh/migration/screenshots/group_artist_clean_a/ArtistCleanADesktop.tsx` & `.test.tsx`
- `nsh/migration/screenshots/group_artist_clean_a/ArtistCleanAMobile.tsx` & `.test.tsx`
- `nsh/migration/screenshots/group_artist_clean_a/ArtistCleanASmoke.tsx` & `.test.tsx`
- `nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_desktop_1920x1209.png`
- `nsh/migration/screenshots/group_artist_clean_a/nsh/artist_clean_a_mobile_585x1209.png`
- `nsh/migration/screenshots/group_artist_clean_a/compare/desktop_4panel.png`
- `nsh/migration/screenshots/group_artist_clean_a/compare/mobile_4panel.png`
- `nsh/migration/handoffs/20261230-r215j_hel-clean-artist-a.md`
