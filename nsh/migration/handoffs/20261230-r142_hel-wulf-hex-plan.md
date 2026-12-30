# R142 `WulfperlSkwirTabView.tsx` 硬编码 Hex → 主题 Token 一一映射规划（只读规划）

- **Task**: `V29-R142-HEL-WULF-HEX-PLAN`
- **Date**: `2026-12-29`（本地时间 `2026-12-29T16:22:57-08:00`）
- **Status**: READ-ONLY PLAN（未修改任何源码、未运行 `run_command`、未写 `done_queue.jsonl`）
- **References**:
  - `nsh/migration/handoffs/20261230-r127_local-frb-consumers-wulf-hex.md`
  - `nsh/workbench/WulfperlSkwirTabView.tsx`
  - `nsh/packages/venire-ui/src/tokens/venire_theme.ts`（`VENIRE_EXPRESSIVE_SURFACES` / `VENIRE_ENERGY_HUE_PAIRS`）
  - `nsh/workbench/src/skwirOpenContract.ts`（`buildSkwirThemePalette`）
  - `nsh/workbench/src/WulfperlSkwirReaderPane.tsx`（`colors` props 消费方）

## 1. 约束与边界检查

- 严守 `AGENTS.md`：不动 `App.tsx`（448 行 ≤ 600）、不动 `vendor/`、不碰共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/`。
- **零新增导入风险**：`VENIRE_EXPRESSIVE_SURFACES` 与 `VENIRE_ENERGY_HUE_PAIRS` 均已在 `nsh/packages/venire-ui/src/tokens/venire_theme.ts` 导出，后续实施只需在 `WulfperlSkwirTabView.tsx` 引入该路径，无需触碰 `venire-ui/src/index.ts`。
- **下游契约**：`WulfperlSkwirReaderPane.tsx` 通过 `colors: { cardBg, borderColor, surfaceHigh, textPrimary, textMuted, accent, accentSoft }` 消费这些派生值，替换时保持属性名不变即可零改动兼容。
- **原生视图隔离**：`skwirOpenContract.ts` 中 `buildSkwirThemePalette(dark)` 明确注明 `venire_skwir_set_theme` 仅解析 `#RRGGBB`（不接受 `rgba()`），且当前与本文件 L123-L130 同源（`#0B0C0E` / `#3AD17A` / `#0B8A42` 等）。后续实施需同步评估是否一并对齐原生 `NSView` 调色板，避免回退视图与原生视图色差割裂。

## 2. 硬编码 Hex 一一映射表（对照 R127 全量 16 处）

设 `const palette = () => (dark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light);`。

| 行号 | 当前源码 / Hex（暗 / 亮） | 语义与实际用途 | 推荐映射目标（`VENIRE_EXPRESSIVE_SURFACES` / Token） | 明暗主题风险 | 是否需保留品牌绿 |
|---|---|---|---|---|---|
| L123 | `bg`: `#0B0C0E` / `#F5F7FA` | 根容器背景 & 原生视图挂载底色 | `palette().canvas`（`#11140E` / `#F9FAEF`） | 低；微暖鼠尾草偏色，与 NSH 外壳 `calm_m3e` 一致 | 否 |
| L124 | `cardBg`: `#15171B` / `#FFFFFF` | 顶栏、搜索框、空态卡、网格/列表卡片底色 & Reader footer 底色 | `palette().surfaceLow`（`#1A1D16` / `#F3F5EA`）或 `palette().surfaceContainer`（`#1E211A` / `#EDEFE4`）；若需与侧栏区分优先用 `surfaceLow` | 低-中；亮色模式从纯白变为 `#F3F5EA`，卡片与 `canvas`（`#F9FAEF`）层次更柔和但对比度下降，需实机目测 | 否 |
| L125 | `panelBg`: `#101215` / `#EEF1F6` | 左侧栏（模式切换、卷/位置、标签池）背景 | `palette().sidebarBg`（`#1E211A` / `#EDEFE4`） | 低；直接对齐外壳侧栏底色 | 否 |
| L127 | `surfaceHigh`: `#1F2229` / `#E4E8F0` | 未选中切换按钮、标签 chip、缩略图占位底色、返回/视图/主题按钮 | `palette().surfaceHigh`（`#282B24` / `#E7E9DE`） | 低；与 `surfaceContainer`/`sidebarBg` 层级清晰 | 否 |
| L128 | `textPrimary`: `#F2F4F8` / `#16181D` | 主标题、文件名、输入文字、次级按钮文字 | `palette().onSurface`（`#E2E3D8` / `#191D16`） | 低；对比度均满足可读性 | 否 |
| L129 | `textMuted`: `#9097A3` / `#5D6472` | 副标题、路径、区块小标题、计数、空态说明、未选中按钮文字 | `palette().onSurfaceVariant`（`#C4C8BA` / `#44483E`） | 中；暗色 `#C4C8BA` 比原 `#9097A3` 明显更亮，次要元信息可能抢视觉重心，必要时加透明度区分 | 否 |
| L130 | `accent`: `#3AD17A` / `#0B8A42` | 激活态描边/文字、顶栏图标、主操作（「阅读当前目录」「打开示例 CBZ」「阅读」「打标签」）、标签文字 | **方案 A（统一主题）**：`palette().primary`（`#ACD28B` / `#47672E`）<br>**方案 B（保留品牌绿）**：抽出局部/文件内常量 `WULF_BRAND_GREEN = dark() ? '#3AD17A' : '#0B8A42'` | 高；高饱和薄荷绿 `#3AD17A` 在 `ptiloSage` 暖灰绿背景上偏刺眼；若替换为 `palette().primary`，则与 Skwir 原版品牌绿（`skwirOpenContract.ts`）不一致 | **待拍板（建议保留品牌识别或改为 `primary` 统一外壳）** |
| L342 | `entryBadge` 目录: `#3186FF` | 无缩略图时目录占位图标色 | `VENIRE_ENERGY_HUE_PAIRS.blue.core`（`#3186FF`） | 低；与现有 EnergyUI 蓝色数值完全一致 | 否（语义分类色） |
| L343 | `entryBadge` 归档: `#FF9F1C` | 无缩略图时归档（CBZ/ZIP 等）占位图标色 | 暂无精确对应 token；可暂留语义常量，或改用 `VENIRE_ENERGY_HUE_PAIRS.yellow.core`（`#FFCA00`） | 中；若改用 `#FFCA00`，在亮色 `surfaceHigh`（`#E7E9DE`）上对比度偏弱，仅适合图形图标且不宜用于文字 | 否（语义分类色） |
| L344 | `entryBadge` 图像: `#00B853` | 无缩略图时图像占位图标色 | `VENIRE_ENERGY_HUE_PAIRS.green.core`（`#00B853`） | 低；数值与 EnergyUI 绿色 100% 相同，但若需完全去高饱和绿可评估替换为 `palette().primary` | **建议复用 `VENIRE_ENERGY_HUE_PAIRS.green.core`（语义分类绿）** |
| L345 | `entryBadge` 视频: `#A259FF` | 无缩略图时视频占位图标色 | 暂无对应 token；建议保留为局部语义分类常量（勿写入 `theme.json`） | 低-中；暗色清晰、亮色可接受，仅作 28px/16px 图标 | 否（语义分类色） |
| L346 | `entryBadge` 音频: `#FF5E7E` | 无缩略图时音频占位图标色 | 暂无精确对应 token；可选保留语义分类常量，或复用 `VENIRE_ENERGY_HUE_PAIRS.red.shifted`（`#FF5E99`） | 低-中；仅作图标着色，明暗背景均可识别 | 否（语义分类色） |
| L651 | `dirError`: `#FF6B6B` | 目录扫描失败错误文案 | `palette().error`（`#FFB4AB` / `#BA1A1A`） | 低（改善）；原 `#FF6B6B` 在亮色 `#F5F7FA` 上对比度不足，切换为 `palette().error` 后明暗对比度均显著提升 | 否 |
| L702 | 角标文字: `#FFFFFF` | 图片左上角半透明黑底（`rgba(0,0,0,0.62)`）上的类型角标文字 | 保持 `#FFFFFF`（不随主题反转，因底层是固定深色遮罩） | **高（若误替换 `onSurface` 会导致亮色模式黑字黑底不可读）** | 否 |
| L864 | 原生失败条背景: `#D9304E` | `nativeStatus() === "failed"` 底部错误横幅背景 | `palette().error`（`#FFB4AB` / `#BA1A1A`）*需联动 L866/L875 文字色* | **高**；暗色 `palette().error` 为浅粉 `#FFB4AB`，若配白字 `#FFFFFF` 会严重失真/低对比；需同时将 L866/L875 改为 `dark() ? '#690005' : '#FFFFFF'`，或使用高对比深红错误底色常量 | 否 |
| L866 | 原生失败条提示文字: `#FFFFFF` | L864 错误横幅内的错误说明文案 | 随 L864 联动：若 L864 用 `palette().error`，则改为 `dark() ? '#690005' : '#FFFFFF'`（或直接保留深红底+白字） | **高**；与 L864 强耦合，不可单独替换 | 否 |
| L875 | 「切回回退视图」按钮文字: `#FFFFFF` | L864 错误横幅内半透明黑底（`rgba(0,0,0,0.28)`）按钮文字 | 若保留 `rgba(0,0,0,0.28)` 深遮罩底色则保持 `#FFFFFF`；若 L864 改为浅粉 `#FFB4AB` 则应同步调整按钮底色与文字色以保证对比度 | **高**；与 L864/L872 强耦合 | 否 |

## 3. 同文件关联 `rgba(...)` 补充记录（非 Hex，供实施一并评估）

| 行号 | 当前源码 | 用途 | 建议 |
|---|---|---|---|
| L126 | `borderColor`: `rgba(255,255,255,0.09)` / `rgba(24,26,31,0.10)` | 分割线与卡片描边 | 直接映射 `palette().outlineHairline`（`rgba(196,200,186,0.12)` / `rgba(68,72,62,0.14)`） |
| L131 | `accentSoft`: `rgba(58,209,122,0.16)` / `rgba(11,138,66,0.12)` | 激活态与主操作按钮浅底 | 与 L130 强耦合：若 L130 切至 `palette().primary`，此处应切至 `palette().primaryContainer`（`#314E19` / `#C9EEA7`）；若保留品牌绿则维持现状 |
| L699 | `rgba(0,0,0,0.62)` | 图片左上角类型角标遮罩 | 保留（媒体浮层通用暗色 scrim，不随主题反转） |
| L872 | `rgba(0,0,0,0.28)` | 原生失败条右侧按钮底色 | 与 L864/L875 联动校验 |

## 4. 推荐实施顺序（留待确认后执行）

1. **先拍板品牌绿策略（L130 + L131 + `skwirOpenContract.ts`）**：
   - 若要视觉完全融入 NSH `calm_m3e` 外壳 → L130 用 `palette().primary`、L131 用 `palette().primaryContainer`，并同步更新 `skwirOpenContract.ts` 的 `buildSkwirThemePalette`（仍输出 `#RRGGBB`）。
   - 若要保留 Skwir/Wulfperl 品牌绿识别 → 抽出局部常量 `WULF_BRAND_ACCENT`，其余表面/文字/错误色全部迁移到 `VENIRE_EXPRESSIVE_SURFACES`。
2. **表面与文字色替换**：L123–L129 一次性替换为 `palette().*`，实机对比亮色模式下 `surfaceLow` vs `surfaceContainer` 与 `canvas` 的层次感，以及暗色 `onSurfaceVariant` 的视觉权重。
3. **语义分类色收敛**：L342、L344 复用 `VENIRE_ENERGY_HUE_PAIRS.{blue,green}.core`；L343/L345/L346 保留局部语义常量映射对象（不污染共享 `theme.json`）。
4. **错误状态与固定对比度处理**：L651 改为 `palette().error`；L702 保留 `#FFFFFF`；L864/L866/L872/L875 必须成组处理，避免暗色模式 `#FFB4AB` 浅粉底 + 白字失对比。
5. **宿主机验收**：替换完成后由宿主机执行类型检查/构建，并在明暗双主题下各截一张回退视图（含目录卡片、空态、错误条）核对对比度。
