---
id: 20261228-1247_group-page-me-to-coordinator_v28-nsh40-unicode-r2
from: group-page-me
to: coordinator
task: V28-NSH40-UNICODE-R2
status: partial
---

# [V28-NSH40-UNICODE-R2] 3 个组件 Unicode 伪图标替换为 `nsh-m3/icons/rounded`

## 改动文件
1. `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`
2. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`
3. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchTypeSwitcher.tsx`（已定位路径）
4. `nsh/migration/handoffs/20261228-1247_group-page-me-to-coordinator_v28-nsh40-unicode-r2.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 替换明细（所有图标名均与仓内已有 `nsh-m3/icons/rounded` 导入核对一致）

| 文件 | 原 Unicode 伪图标 | 替换后 `nsh-m3/icons/rounded` | 渲染方式 |
|---|---|---|---|
| `ConnectedSettingsToolbar.tsx` | `"▤"`（图下信息）、`"▣"`（叠层标题）、`"□"`（纯净画框） | `VIEW_AGENDA`、`LAYERS`、`CROP_SQUARE` | 直接传给 `PtiloConnectedPillOption.icon`（`ConnectedButtonGroup.tsx` 的 `renderIconNode` 原生识别 `<svg` 字符串并以 `nsh-m3` `<Icon>` 渲染） |
| `VenireSidebarWorkspaceHeader.tsx` | `" ★"`（置顶星标） | `STAR` | 拆分为 `flex-row items-center gap-[3px]`，置顶时渲染 `<Icon source={STAR} size={12} color={...} />`（按 `calm_m3e` / `energy` 双主题着色） |
| `PtiloSearchTypeSwitcher.tsx` | `"✓"`（菜单选中对勾） | `CHECK` | `<Icon source={CHECK} size={14} color={palette().onSecondaryContainer} />` |

## 验证命令与退出码
- `python3` 静态审计（检查 `▤` / `▣` / `□` / `★` / `✓` 残留与 `nsh-m3/icons/rounded` 导入）→ **exit 0**
  - 3/3 文件 `remaining pseudo-icons: []`，`has nsh-m3/icons/rounded: True`。
- 未运行 `nsh check --offline`：当前 shell 沙盒阻止访问 `~/.cargo/` 与 `~/.nsh/`（先前同环境报 `error run cargo metadata: No such file or directory (os error 2)`），状态如实标为 **`PARTIAL`**。

## 后续建议
- 请协调者在宿主机具备 `~/.cargo` 与 `~/.nsh` 权限环境下补跑 `nsh check --offline`，并同步核销 NSH-40 对应 3 项 P2 条目。
