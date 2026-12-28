---
from: group-multisite-audit
to: coordinator
date: 2026-12-28 17:40
scope: NSH-24, NSH-19, NSH-22
status: partial
---

# Handoff: [V28-BIG-NSH24-19-22-MATRIX-R35] Safebooru / Yandere / Konachan 最终验收排期矩阵

- **Scope**: `NSH-24`（Safebooru） / `NSH-19`（Yandere） / `NSH-22`（Konachan）
- **Overall Status**: **`PARTIAL`（3/3 均未达 4-Panel `Match(<=12px) >= 95%`，暂不可标 `VERIFIED`/`Done`）**

## 1. 三站点总览矩阵（可用于直接排期）

| 站点 / 任务 | 任务卡状态 | AC 勾选 | Flutter 基准 (`desktop/mobile`) | 现有 `nsh/` 实图 | 4-Panel 对比 | `nsh-m3` / 配置完整性 | `nsh check --offline` | 推荐排期优先级 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Safebooru** (`NSH-24`) | `To Do`（建议推进为 `In Progress`） | `0/4`（AC #1/#2 实际已就绪） | **`1 / 1` PNG**（`1920×1209` / `585×1209`） | `group_safebooru`: `0`；`safebooru_24r3_probe`: `4` | **`6` 张**；R3 实测桌面 `MAE=8.58 / 72.5%`、移动 `MAE=9.60 / 79.9%` | `0.3.3`；缺 `App.tsx`、`nsh.lock` | **`exit 1`**（`no App.tsx`） | **P1（唯一已有真基线）**：补齐 `App.tsx`+`nsh.lock` → 修 `PtiloSiteHomeView` 搜索栏/过滤胶囊/移动 Dock 裁切 → 冲刺 `>=95%` |
| **Yandere** (`NSH-19`) | `In Progress` | `1/4`（AC #2 已勾） | **`0 / 0` PNG（缺口）** | `group_yandere`: **`6` 张** | **`0` 张** | `0.3.3`；`App.tsx`/`nsh.lock`/`tsconfig` **齐备** | **`exit 0`** | **P2**：优先补采 Flutter 桌面/移动基线截图后跑 `compare_parity.py` |
| **Konachan** (`NSH-22`) | `In Progress` | `1/4`（AC #2 已勾） | **`0 / 0` PNG（缺口）** | `group_konachan`: **`0` 张** | **`0` 张** | `0.3.3`；`App.tsx`/`nsh.lock`/`tsconfig` **齐备** | **`exit 0`** | **P3**：跑 `nsh test` 补 NSH 实图 + 补采 Flutter 基线截图后跑 `compare_parity.py` |

## 2. 静态代码门禁核对（已剔除注释与作品 ID 误报）

| 站点 / 目录 | 文件（行数） | UI 硬编码 `hex` | `numberOfLines` | 内联 `<svg>` | `a11y` 合计 | `<Each>` | 括号平衡 (`br/pa/sq`) | 契约/预设单一种子色（保留） |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `NSH-24` `group_safebooru/` | `SafebooruComponents.tsx`(384), `SafebooruRealParity.tsx`(500), `SafebooruRealParity.test.tsx`(167), `safebooru_contract.ts`(210) | **0** | **0** | **0** | **54** | 0 | 全部 `0/0/0` | `safebooru_contract.ts:52` `#4F9D69` |
| `NSH-19` `group_yandere/` | `YandereRealParity.tsx`(850), `YandereRealParity.test.tsx`(124), `yandere_preset.ts`(102) | **0** | **0** | **0** | **45** | 0 | 全部 `0/0/0` | `yandere_preset.ts:93` `#B83254` |
| `NSH-22` `group_konachan/` | `KonachanComponents.tsx`(315), `KonachanRealParity.tsx`(608), `KonachanRealParity.test.tsx`(122), `konachan_contract.ts`(141), `konachan_preset.ts`(34) | **0** | **0**（注：L7 为注释） | **0**（注：L8 为注释） | **46** | 0 | 全部 `0/0/0` | `konachan_preset.ts:25` `#8B4F9E`（`test.tsx:86` `#375201` 为帖子 ID） |

## 3. 命令与退出码

| 命令 | 环境 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` 三站点任务卡/截图/静态门禁扫描 | repo root | **`0`** | 完成 AC、PNG、依赖配置与代码指标采集 |
| `grep -n -E` 复核命中行 | repo root | **`0`** | 确认 `KonachanComponents.tsx:7-8` 为注释、`test.tsx:86` 为帖子 ID，三站点 UI 代码零违规 |
| `nsh check --offline`（批量 3 目录） | Zeron `glow-air` | `0`（总） | `group_safebooru=1`（`no App.tsx`）、`group_yandere=0`、`group_konachan=0`（总耗时 `644 ms`） |

## 4. 边界确认

- 本轮为只读验收矩阵审查，未修改任何源码、`ledger/`、`App.tsx`、`theme.json`、`vendor/`、`flutter/`，未执行 `git commit`。
