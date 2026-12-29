# V29-R103-HEL-HEX-PANEL-HEART Handoff

- **Task ID**: `V29-R103-HEL-HEX-PANEL-HEART`
- **Date**: 2026-12-29 (handoff filename: `20261230-r103_hel-hex-panel-heart.md`)
- **Upstream Spec**: `nsh/migration/handoffs/20261230-r95_hel-hex-sweep-spec.md`（P2）
- **Git / Queue**: 未执行 `git commit`，未写 `done_queue.jsonl`。

---

## 1. 改动与核查汇总

### 1.1 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`
- **`inverseSurface`（L599）**：读取时已确认已修复为 `const inverseSurface = () => theme().colors.onSurface;`（不再是 `#E2E3D8` / `#2E312A` 硬编码），本次**无需额外改动**。
- **`errorContainer` / `onErrorContainer`（原 L78–79，当前文件 L75–76）**：
  - `const errorContainer = () => (theme().isDark ? "#93000A" : "#FFDAD6");`
  - `const onErrorContainer = () => (theme().isDark ? "#FFDAD6" : "#410002");`
  - 已核对 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` 的 `VenireResolvedColors` 类型定义：目前仅含 `error`、`onError`、`inverseOnSurface`、`scrim`，**尚无** `errorContainer`、`onErrorContainer` 与 `inverseSurface` 语义色角色。
  - 按 `r95` 规格保留上述 semantic error container 的 `theme().isDark` 回退；后续如需彻底消除，建议由总控在 `VenireResolvedColors` 中补齐 `errorContainer` / `onErrorContainer`（及可选 `inverseSurface`）。

### 1.2 `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
- 引入 `useVenireExpressiveTheme`（自 `../expressive/expressive_theme`）。
- 在 `PtiloBookmarkHeartButtonProps` 新增可选字段：`readonly color?: string;`（未传时默认取 `theme().colors.tertiary`）。
- 组件内新增：
  ```ts
  const theme = useVenireExpressiveTheme();
  const activeColor = () => props.color ?? theme().colors.tertiary;
  ```
- 将 `Canvas` 绘制分支中的 `ctx.fillStyle = "#81D4C2";` 替换为 `ctx.fillStyle = activeColor();`；同步更新文件顶部注释（原 L6）。
- **无 Provider 回退**：`VenireExpressiveThemeContext` 默认值已指向 `DEFAULT_FALLBACK_STATE`（`expressive_theme.tsx`），在无 `VenireExpressiveThemeProvider` 挂载时 `theme().colors.tertiary` 安全回退为 `VENIRE_EXPRESSIVE_SURFACES.dark.tertiary`（`#A0CFD0`），不会抛错或返回空值。

---

## 2. 约束遵守检查

- 未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行任何 `git commit`。
- 未引入任何 `node:*` 导入。
- 目标文件无 `#81D4C2` 残留（`PtiloBookmarkHeartButton.tsx`），无硬编码 `inverseSurface` Hex（`ptilo_download_storage_panel.tsx`）。

---

## 3. 环境限制与待复跑验证项

- **宿主机磁盘警示**：`/Volumes/BOX` 当前已满（仅剩约 4.9Mi），按指令**严禁并已跳过**所有会写入 `/Volumes/BOX` 的 `cargo build/check/test`、`nsh build/check` 及大文件复制。
- **待宿主清盘后复跑**：
  1. `cd nsh/workbench && nsh check --offline`（确认 exit 0）
  2. 为 `PtiloBookmarkHeartButton`（`nsh/test`、`test`/`expect`）补充/复跑：
     - 无 Provider 时不抛错且回退至 `DEFAULT_FALLBACK_STATE.colors.tertiary`
     - 在至少两种种子色（如 `ptiloSage` 与 `fuyunjian`）及 `light` / `dark` 模式下默认取 `theme().colors.tertiary`
     - 显式传入 `color` prop 时优先使用传入色
