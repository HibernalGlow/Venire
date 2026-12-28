# [V28-NSH40-GREEN9-R15] 收敛最后 9 处硬编码 `#ACD28B`（8 个文件）

- **发件组**：`group-page-recommend`
- **收件方**：`coordinator`
- **任务**：按 `NSH-40` R14 报告，收敛剩余 9 处硬编码 `#ACD28B`（8 个文件），确保零 TS 错误、零破坏现有默认视觉
- **时间**：`2026-12-28 23:00`

## 改动文件与收敛策略（共 9 处全部清零）

### A. 6 个纯数据 token / model 文件 → 收敛至单一真源 `VENIRE_EXPRESSIVE_SURFACES.dark.primary`（`../../tokens/venire_theme`，当前值为 `'#ACD28B'`，零默认视觉漂移）

| 文件 | 替换处数 | 替换内容 |
| --- | :---: | --- |
| `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts` | 2（L114、L175） | `primary: "#ACD28B"` → `primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary` |
| `nsh/packages/venire-ui/src/components/bubbles/types.ts` | 1（L146） | 同上 |
| `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts` | 1（L177） | 同上 |
| `nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts` | 1（L177） | 同上 |
| `nsh/packages/venire-ui/src/components/me/me_tokens.ts` | 1（L48） | 同上 |
| `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts` | 1（L182） | 同上 |

### B. 2 个 Sidebar UI 组件 → 接入 `useVenireExpressiveTheme()` 动态色，并带 `theme().isDark !== dark` 回退至 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.primary`

| 文件 | 替换处数 | 替换说明 |
| --- | :---: | --- |
| `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx` | 1（L181） | `calmTint` 优先取 `theme().colors.primary`（明暗与 `dark` 匹配时），否则回退 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.primary` |
| `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx` | 1（L138） | 星标 `STAR` 颜色优先取 `theme().colors.primary`（明暗与 `props.isDark()` 匹配时），否则回退 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.primary` |

## 验证命令与退出码

1. **`grep -rn -i "#ACD28B"` 检查全部 8 个文件**：`exit_code=0`，**零命中**。
2. **临时将全部 8 个文件加入 `group_page_recommend/tsconfig.json` 后运行 `nsh check --offline 2>&1 | grep -v "nsh-m3/icons/"`**：
   - **非图标报错**：**0 条**。
   - 原始 `RAW_NSH_CHECK_EXIT=1`（仅剩沙箱禁止读取 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 导致的 `nsh-m3/icons/rounded` `TS2305`）。
   - 已立即还原 `group_page_recommend/tsconfig.json`。

## 边界与阻塞

- **仅修改**：上述 8 个目标文件（及本只追加 handoff）。
- **未修改**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未提交**：未执行 `git commit`。
- **已知沙箱阻塞**：`nsh/workbench/.nsh/types/nsh-m3/icons/rounded.d.ts` 重导出自 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`，沙箱内 `tsc` 不可读；无阻塞代码问题。
