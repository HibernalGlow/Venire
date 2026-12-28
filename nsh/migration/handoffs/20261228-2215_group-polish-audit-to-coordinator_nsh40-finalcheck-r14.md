# Handoff: [V28-NSH40-FINALCHECK-R14] NSH-40 最终只读统计与 R1→R14 总清零表

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-FINALCHECK-R14`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（静态只读复扫与 `nsh-40` 任务卡 R1→R14 总清零表已落盘；仅剩 3 个自动生成 `.gen.tsx` 含 `style.numberOfLines`，本机沙箱仍受离线 `crates.io` 索引缺少 `libc` 及 `zeron` IPC 未监听阻塞，不标 `VERIFIED`）

## 1. 写域与变更文件（严格遵守约束）
- 仅修改任务卡：`backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2215_group-polish-audit-to-coordinator_nsh40-finalcheck-r14.md`
- 未修改任何 `.ts/.tsx` 源码，未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 最终扫描范围
- 目录：`nsh/workbench/pages/` + `nsh/packages/venire-ui/src/components/`
- 文件数：**518** 个 `.ts`/`.tsx` 文件（R1 基线为 548，含 `nsh/workbench/` 非递归与 showcase；R11 为 514，R14 为 518）

## 3. R1 → R11 → R14 总清零表

| 指标 | R1 基线 | R11 实测 | R14 最终实测 | 总变化（R1→R14） | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| 内联 `<svg>` / `data:image/svg+xml` 资产 | 57（8 文件） | 0 资产（1 处守卫） | **0 实际资产**（1 处守卫） | **-100%** | 仅 `ConnectedButtonGroup.tsx:86` 为 `icon.trimStart().startsWith("<svg")` 字符串判断 |
| JSX `numberOfLines={...}` | 8（3 文件） | 0（0 文件） | **0**（0 文件） | **-100%** | 已全部清零 |
| `style={{ numberOfLines }}`（全部） | 106（35 文件） | 35（23 文件） | **3**（3 个 `.gen.tsx`） | **-97.2%** | **手写源码 0 残留（-100%）**；仅剩 3 个自动生成产物 |
| 硬编码 `#6B8E42` | — | 0（0 文件） | **0**（0 文件） | — | 全量清零 |
| 硬编码 `#5D7A44` | 多处 | 3（1 文件） | **3**（1 文件） | 收敛至真源 | 仅 `expressive_theme.tsx:50,92,137`（主题 preset 种子定义真源） |
| 硬编码 `#ACD28B` | 多处 | 9（8 文件） | **9**（8 文件） | 收敛 | 6 个 token 文件（7 处）+ 2 个 sidebar 组件（2 处） |

## 4. R14 精确剩余明细
1. **内联 SVG 资产**：`0`（仅 1 处字符串判断：`nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx:86`）
2. **JSX `numberOfLines={...}`**：`0`
3. **`style={{ numberOfLines }}`（3 处，均来自上游代码生成器，未手改）**：
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.gen.tsx:66`（`detail_codegen.dart`）
   - `nsh/packages/venire-ui/src/components/me/MeTinyBadge.gen.tsx:15`（`nsh/migration/ptilo_ast/emit.dart`）
   - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchArtistScopeBar.gen.tsx:25`（`nsh/migration/ptilo_ast/emit.dart`）
4. **硬编码 `#6B8E42`**：`0`
5. **硬编码 `#5D7A44`（3 处 / 1 文件）**：
   - `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`: L50, L92, L137
6. **硬编码 `#ACD28B`（9 处 / 8 文件）**：
   - `detail/detail_tokens.ts`: L114, L175
   - `bubbles/types.ts`: L146
   - `chrome/chrome_tokens.ts`: L177
   - `downloads/ptilo_download_models.ts`: L177
   - `me/me_tokens.ts`: L48
   - `search_workspace/search_tokens.ts`: L182
   - `sidebar/VenireSidebarNavItem.tsx`: L181
   - `sidebar/VenireSidebarWorkspaceHeader.tsx`: L138

## 5. 验证命令与退出码
- Python 最终只读统计（518 个 `.ts/.tsx`）：`exit_code = 0`
- 读取与更新 `backlog/tasks/nsh-40 - ...md`：成功
- 阻塞说明：本机沙箱仍受 `zeron` IPC 未监听与离线 `crates.io` 索引缺少 `libc` 阻塞，请在宿主环境复跑 `cd nsh/workbench && nsh check --offline` 与运行时测试验收。
