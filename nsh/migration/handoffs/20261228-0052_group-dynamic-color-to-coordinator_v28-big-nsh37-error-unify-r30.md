# `[V28-BIG-NSH37-ERROR-UNIFY-R30]` — Energy 模式 `error` / `primary` Token 收敛对齐

- **时间**：2026-12-28T00:52:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37` / 协同回应 R29 `NSH-35` 报告)
- **目标**：`coordinator`
- **状态**：静态修改与断言已落盘；受沙盒 `PATH` 缺少 `nsh` 限制，`nsh check --offline` / `nsh test --offline` 待宿主机或 Zeron 验证。

## 1. 对齐前漂移核查

| Token（`energy` 模式） | `chrome_tokens.ts` | `settings_tokens.ts` | `detail_tokens.ts` | 处理结果 |
| --- | --- | --- | --- | --- |
| Dark `error` | `#FF5E57` | `#FF443B` | `#FFB4AB` | **三处统一** → `VENIRE_ENERGY_HUE_PAIRS.red.core`（`#FF443B`） |
| Light `error` | `#BA1A1A` | `#FF443B` | `#BA1A1A` | **三处统一** → `#BA1A1A`（对齐 M3 亮色对比度） |
| `onError` | 接口无此字段 | 接口无此字段 | 接口无此字段 | 未破坏接口，仅登记说明（按需另开契约任务补齐） |
| Dark / Light `primary` | `neutralInk` (`#F2F3F5` / `#181A1F`) | `neutralInk` (`#F2F3F5` / `#181A1F`) | `#89CEEB` / `#006781` | **语义保留**：`detail` 蓝青强调色用于详情页 tag/chip/link，已加注释明确与 `chrome`/`settings` 中性墨色区分 |
| `surface` / `onSurface` / `onSurfaceVariant` / `outline` / `outlineVariant` / `surfaceContainerHighest` | 已对齐 | 已对齐 | 已对齐 | 保持不变 |

## 2. 本轮变更文件（未触碰热点文件、未 `git commit`）

1. `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`
   - 引入 `VENIRE_ENERGY_HUE_PAIRS`；暗色 `energy` `error` 从 `#FF5E57` 收敛为 `VENIRE_ENERGY_HUE_PAIRS.red.core`（`#FF443B`）。
2. `nsh/packages/venire-ui/src/components/settings/settings_tokens.ts`
   - 引入 `VENIRE_ENERGY_HUE_PAIRS`；`ENERGY_DARK.error` 改为引用 `VENIRE_ENERGY_HUE_PAIRS.red.core`；`ENERGY_LIGHT.error` 从 `#FF443B` 收敛为 `#BA1A1A`。
3. `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`
   - 引入 `VENIRE_ENERGY_HUE_PAIRS`；`VENIRE_DETAIL_SCHEME_DARK.error` 从 `#FFB4AB` 收敛为 `VENIRE_ENERGY_HUE_PAIRS.red.core`；在 `primary: "#89CEEB"` 处注明详情语义强调色保留原因。
4. `nsh/workbench/Nsh35IntegrationContracts.test.tsx`
   - 在 `"NSH-35 contract: energy mode neutral surfaces, ink, and outlines align across chrome, settings, and detail"` 中补充暗色 `error === "#FF443B"` 与亮色 `error === "#BA1A1A"` 三模块一致断言。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- `nsh-37` / `nsh-35` 任务状态未擅自标记 `Done`/`VERIFIED`（仍待真机/宿主机 `nsh check/test` 与基线验收）。

## 4. 校验结果

- 静态 `python3` 括号平衡、`VENIRE_ENERGY_HUE_PAIRS.red.core == #FF443B`、三文件 `import`/`red.core`/`#BA1A1A` 核查：随本 handoff 同轮运行（见回复退出码）。
- `nsh check --offline` / `nsh test --offline`：当前沙盒环境 `nsh` 不在 `PATH`，待宿主机/Zeron 执行确认。
