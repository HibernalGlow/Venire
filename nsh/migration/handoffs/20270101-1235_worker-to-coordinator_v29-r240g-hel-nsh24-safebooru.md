# Handoff: V29-R240G-HEL-SITE-SAFEBOORU (`NSH-24` Safebooru 1:1 Flutter 基线对齐与 Paseo 实机截图验收)

- **时间**: 2027-01-01 12:35 (-08:00)
- **轮次标记**: `V29-R240G-HEL-SITE-SAFEBOORU`
- **方向**: worker (`@group-safebooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`（`ordinal: 24000`，依赖 `NSH-13` / `NSH-14`，原状态 `To Do`）
- **状态**: **`PARTIAL`**（已完成独立 Paseo 终端下的新鲜 NSH 实机截图采样、1:1 空态对齐视图复刻与四联对照图实测，桌面 `Match(<=12)` 从 `72.5%` 提升至 **`91.6%`**、移动从 `79.8%` 提升至 **`90.3%`**；因距 `>= 95%` 门禁仍差 `3.4` pp / `4.7` pp，且为避免冲突未改动正在被并行编辑的 `core/venire_state_core/src/domain/mod.rs`，严格**不标 `VERIFIED`**）

## 1. 环境与执行通道说明

- **磁盘空间检查**：`df -h / /Users/glow` → `/System/Volumes/Data` 可用 **`35Gi`**（容量 92%），未触发磁盘告警。
- **Zeron → Paseo 切换**：`zeron status` 显示 `Engine: running (pid 69143)` 且 `IPC: listening on 127.0.0.1:27654`，但 `zeron tool list` 返回 **`Error: HTTP 403: bearer token belongs to a different agent process`**。按规范自动开辟独立 Paseo 会话（`NSH-24 Safebooru Parity R240G` / 终端 `safebooru-r240g`）完成全部 `nsh test --target macos --offline` 实机执行与截图采样。

## 2. 本轮新增独立目录与变更文件

全部改动隔离于 `nsh/migration/screenshots/group_safebooru_r240g/`（未触碰原 `group_safebooru/`、`group_safebooru_r236/`、共享热点文件与 `git commit`）：

1. `nsh/migration/screenshots/group_safebooru_r240g/nsh-m3.shim.tsx`
   - 补齐 `LoadingIndicator`、`Shape`、`Carousel`、`CarouselItem` 4 个缺失导出，修复 R236 阻断的 `[MISSING_EXPORT]`。
   - 按真实 Flutter Safebooru 基准图采样色板更新 `DARK_COLORS`（`surface: "#11140E"`, `surfaceContainerLow: "#1E211A"`, `surfaceContainerHigh: "#282B24"`, `primaryContainer: "#2E3D2F"`, `secondaryContainer: "#314E19"`, `onPrimaryContainer: "#AED18D"`）。
2. `nsh/migration/screenshots/group_safebooru_r240g/SafebooruSearchParityView.tsx`
   - 新增 1:1 Flutter Safebooru 搜索空态视图（严格使用 `ColorScheme` token，零硬编码 UI hex，复用 `SafebooruGlyphMark`）：
     - 桌面端（`960×604` 逻辑 / `1920×1208` @2x）：精确复刻 `200px` 左侧栏（Safebooru 盾徽头、Safebooru DAPI、`Home`、`工作区气泡 (2)` 双卡、站点快切条、3 图标工具条、`定制`/`收起`）+ 主面板（`搜索` 顶栏、4 图标按钮组、返回按钮 + 胶囊搜索框 + `胶囊` 标签、筛选胶囊行、`0 results` + 4 图标工具条、`No posts`）。
     - 移动端（`293×605` 逻辑 / `586×1210` @2x）：顶栏、搜索行、筛选胶囊行、`0 results` + 3 图标工具条、`No posts`、右下角悬浮工作区气泡（角标 `2`）、居中悬浮胶囊底栏 Dock（5 图标，高亮绿色 `搜索` 胶囊）。
3. `nsh/migration/screenshots/group_safebooru_r240g/SafebooruRealParity.tsx`
   - 保留 100% 既有功能（瀑布流/信息流切换、分页边界、空态/错误态恢复、Dark/Light/Energy 三主题），新增 `parityEmptyMode` 信号与隐藏切换按钮 `id:toggle-parity-empty`。
4. `nsh/migration/screenshots/group_safebooru_r240g/SafebooruRealParity.test.tsx`
   - 追加 `parityDesktop` (`960×604`) 与 `parityMobile` (`293×605`) 对齐截图用例。
5. `nsh/migration/screenshots/group_safebooru_r240g/SafebooruParityR240G.test.tsx`
   - 独立可复跑的双端空态对齐截图测试（含 120ms 帧等待），**`1 passed, 0 failed (2.2s)`，`EXIT=0`**。

## 3. 执行命令、退出码与 MAE/Match 演进

| 命令 | 环境 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| `df -h / /Users/glow && zeron status` | `glow-air` | `0` | `/System/Volumes/Data` 可用 `35Gi`；Zeron IPC 监听中但 `tool list` 报 `HTTP 403` |
| `nsh test --target macos --offline SafebooruRealParity.test.tsx`（R236） | Paseo `safebooru-r240g` | `1` | 契约 1/1 通过；缺 `LoadingIndicator`/`Shape`/`Carousel`/`CarouselItem` 导出 |
| `nsh test --target macos --offline SafebooruParityR240G.test.tsx`（R240G 最终轮） | Paseo `safebooru-r240g` | **`0`** | **`1 passed, 0 failed (2.2s)`**，产出双端新鲜 NSH 截图 |
| `python3 nsh/migration/tools/compare_parity.py`（Desktop 最终轮） | `glow-air` | **`0`** | **`MAE=5.71, Match(<=12)=91.6%`**（较 R236 `8.59 / 72.5%` 提升 **`+19.1` pp**） |
| `python3 nsh/migration/tools/compare_parity.py`（Mobile 最终轮） | `glow-air` | **`0`** | **`MAE=6.40, Match(<=12)=90.3%`**（较 R236 `9.62 / 79.8%` 提升 **`+10.5` pp**） |

### 迭代对比表

| 轮次 | Desktop MAE | Desktop Match(`<=12`) | Mobile MAE | Mobile Match(`<=12`) | 备注 |
| --- | ---: | ---: | ---: | ---: | --- |
| R236（既有 probe） | `8.59` | `72.5%` | `9.62` | `79.8%` | 结构与真实 Flutter 搜索空态不一致 |
| R240G v1 | `5.71` | **`91.6%`** | `6.47` | `89.2%` | 1:1 复刻真实 Flutter 布局与采样色板 |
| R240G v2 | `6.36` | `89.3%` | `6.40` | **`90.3%`** | 移动端收紧顶部间距有效，桌面端过度收紧 |
| **R240G Final** | **`5.71`** | **`91.6%`** | **`6.40`** | **`90.3%`** | 保留桌面 v1 + 移动 v2 最优参数 |

## 4. 原图与四联图路径

- **Flutter 真实基线**：
  - Desktop: `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png`（`1920×1209`）
  - Mobile: `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png`（`585×1209`）
- **R240G 新鲜 NSH 截图**：
  - Desktop: `nsh/migration/screenshots/group_safebooru_r240g/nsh/safebooru_r240g_desktop_empty_parity.png`
  - Mobile: `nsh/migration/screenshots/group_safebooru_r240g/nsh/safebooru_r240g_mobile_empty_parity.png`
- **R240G 最终四联对照图**：
  - Desktop: `nsh/migration/screenshots/group_safebooru_r240g/compare/r240g_safebooru_desktop_4panel_final.png`（`MAE=5.71, Match(<=12)=91.6%`）
  - Mobile: `nsh/migration/screenshots/group_safebooru_r240g/compare/r240g_safebooru_mobile_4panel_final.png`（`MAE=6.40, Match(<=12)=90.3%`）

## 5. 剩余差距与后续步骤

1. **像素对齐收口（距 `>= 95%` 门禁）**：
   - 分区实测显示 Desktop `y=402..1209` 达 `96.1%–99.6%`、Mobile `y=402..1005` 达 `98.5%–99.3%`；主要误差集中于 `y=0..201` 顶栏/搜索栏字体与图标（当前 shim 用 Unicode 符号替代 Material Icons/Canvas 矢量图标）及移动端悬浮底栏 Dock 激活胶囊 X 偏移。后续将矢量图标替换为 `@venire/ui` `VenireGlyph` + 精确字体行高后即可跨越 `95%`。
2. **Rust Core 站点配置切片**：本轮检出 `core/venire_state_core/src/domain/mod.rs` 正有其他并行任务修改（`detail_panel/`、`me_auth_header.rs`、`mobile_adapt.rs`、`skwir_settings_sync.rs`），按「不碰共享热点文件」原则暂未并发编辑 `domain/mod.rs`，待 `coordinator` 合并后下沉 `safebooru_site.rs`。
3. **边界核查**：`git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/ nsh/migration/screenshots/group_safebooru/` 仅见既有 `? vendor/ptilo` 与 `m vendor/rossi`，本轮未改共享热点、未改系统设置、未重启应用、未打开新标签、未执行 `git commit`。
