---
from: group-safebooru-verify
to: coordinator
date: 2026-12-28 17:30
scope: NSH-24
status: partial
---

# Handoff: [V28-BIG-NSH24-SAFEBOORU-VERIFY-R34] Safebooru（`NSH-24`）核销审查与建议

- **Task**: `NSH-24`（`backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`）
- **核销建议**：**暂不可核销为 `Done` / `VERIFIED`；建议将任务卡从 `To Do` 推进至 `In Progress`（`PARTIAL`），仅勾选 AC #1 与 AC #2，保留 AC #3/#4 待补齐。**

## 1. 基线截图与 4-Panel 证据核查（AC #1 / AC #4）

| 产物路径 | 实测尺寸 / 模式 | 字节数 | 核查结论 |
| --- | --- | ---: | --- |
| `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png` | `1920×1209` RGBA | 151900 | 存在，符合 AC #1 桌面基线 |
| `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png` | `585×1209` RGBA | 62800 | 存在，符合 AC #1 移动基线 |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/flutter/desktop.png` | `1920×1210` RGBA | 151967 | 偶数同尺寸重采（无缩放） |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/nsh/desktop.png` | `1920×1210` RGBA | 96832 | 与 Flutter 严格同尺寸 |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/flutter/mobile.png` | `586×1210` RGBA | 62609 | 偶数同尺寸重采（无缩放） |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/nsh/mobile.png` | `586×1210` RGBA | 53359 | 与 Flutter 严格同尺寸 |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/compare/safebooru_desktop_4panel.png` | `7740×1266` RGB | 478499 | R3 实测 `MAE=8.58` / **`Match(<=12)=72.5%`**（未达 `95%`，差 `22.5` pp） |
| `nsh/migration/screenshots/safebooru_24r3_probe/round2/compare/safebooru_mobile_4panel.png` | `2404×1266` RGB | 221130 | R3 实测 `MAE=9.60` / **`Match(<=12)=79.9%`**（未达 `95%`，差 `15.1` pp） |

## 2. 组件代码静态合规核查（`nsh/migration/screenshots/group_safebooru/`）

- `nsh.json`：已锁定 `"nsh-m3": "0.3.3"`，`tsconfig.json` 存在，**缺失 `nsh.lock` 与 `App.tsx`**。
- 静态门禁结果（全部括号平衡 `br/pa/sq=0/0/0`）：

| 文件 | 行数 | `hex` | `numberOfLines` | 内联 `<svg>` | `a11y` | `<Each>` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `SafebooruComponents.tsx` | 384 | `0` | `0` | `0` | 16 | 0 |
| `SafebooruRealParity.tsx` | 500 | `0` | `0` | `0` | 18 | 0 |
| `SafebooruRealParity.test.tsx` | 167 | `0` | `0` | `0` | 0 | 0 |
| `safebooru_contract.ts`（R28 报告） | 210 | 仅单一种子色 `#4F9D69` | `0` | `0` | 20 | 0 |

## 3. 实测命令与退出码

| 命令 | 环境 / 目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `python3` PIL 图像存在性与尺寸核查 | repo root | **`0`** | 8/8 关键图像全部存在，R3 同尺寸对齐确认 |
| `python3` `group_safebooru/` 静态门禁扫描 | repo root | **`0`** | 3 个 TSX 文件全部 `hex=0, nol=0, svg=0, Each=0, br/pa/sq=0/0/0` |
| `nsh check --offline` | Zeron `glow-air` / `group_safebooru` | **`1`** | `durationMs: 43`，`error no App.tsx in .: add one, or pass the entry module` |

## 4. 核销前必补项

1. **Harness 入口补齐**：在 `group_safebooru/` 补充 `App.tsx` 与 `nsh.lock`，在 `glow-air` 跑通 `nsh check --offline && nsh test --offline --target macos SafebooruRealParity.test.tsx`。
2. **像素对齐收口**：补齐 `PtiloSiteHomeView` 搜索输入栏/过滤胶囊行，修复 `586×1210` 下移动 Dock 左侧「首页」轻微裁切，重新采集并跑 `compare_parity.py` 至桌面与移动双端 `Match(<=12px) >= 95%`。

## 边界确认

- 本轮为只读核销审查，未修改任何源码、`ledger/`、`App.tsx`、`theme.json`、`vendor/`、`flutter/`，未执行 `git commit`。
