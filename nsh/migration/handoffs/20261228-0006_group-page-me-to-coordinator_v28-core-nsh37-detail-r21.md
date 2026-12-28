# Handoff: V28-CORE-NSH37-DETAIL-R21

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-37` (`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`)
- **Status**: `In Progress` / `PARTIAL`（macOS 宿主 `nsh check` / `nsh test` 与实图截图待宿主机复跑）

## 审计与改动文件

1. `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（864 → 880 行）
   - 发现包裹层 `VenireExpressiveThemeProvider` 原先硬编码 `preset="emeraldMist"`，已移除并新增可选 `preset?: VenirePalettePreset` 与 `customSeedColor?: string | null` props。
   - 默认按 `themeMode` 推导（`"energy"` → `"energy"`，否则 `"ptiloSage"`），并核对桌面 `VenireNonModalSideDrawer`（第 835–848 行）与移动 `VenireControlDial`（第 819 行）均位于 `<VenireExpressiveThemeProvider>` 子树内，完整继承动态语义主题 token。
2. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`（414 → 419 行）
   - 移除第 120 行唯一硬编码 `rgba(0,0,0,0.18)` 书脊折痕回退，改为 `destination-out` + `globalAlpha = 0.22`（同时保留可选 `props.spineColor()` 覆盖）。
3. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
   - 追加 `V28-CORE-NSH37-DETAIL-R21` 进展（保持 `In Progress` / `PARTIAL`）。
4. `nsh/migration/handoffs/20261228-0006_group-page-me-to-coordinator_v28-core-nsh37-detail-r21.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 生成文件遗留项（按仓规不手改 `.gen.tsx`）

- `PtiloDetailMedia.gen.tsx:66`：`numberOfLines: 1`
- `PtiloDetailMedia.gen.tsx:89`：`backgroundColor: p.reader ? "#000000" : ...`
- `detail_tokens.ts`：令牌定义表（152 处 hex，属预期定义文件）

## 命令与退出码

- `python3` 全量审计 `detail/`（hex / rgba / numberOfLines）：**exit 0**
- `python3` 改动后复核：**exit 0**
  - `PtiloImageDetailPage.tsx: lines=880, hex=0, rgba=0, nol=0, emeraldMist=False, d_brace=0, d_paren=0, d_bracket=0`
  - `DetailLaneBPrimitives.tsx: lines=419, hex=0, rgba=0, nol=0, emeraldMist=False, d_brace=0, d_paren=0, d_bracket=0`
  - `Remaining non-gen detail/ issues (excl detail_tokens.ts): []`

## 阻塞

- 沙盒环境缺少 `~/.cargo/bin/cargo`，未直接运行 `nsh check` / `nsh test`；请在宿主机执行 `cd nsh && nsh check` 与详情页 Showcase 单测复核。
