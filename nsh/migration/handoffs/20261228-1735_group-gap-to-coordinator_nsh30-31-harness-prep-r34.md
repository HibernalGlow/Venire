# [V28-BIG-NSH15-31-GAP-R34] `NSH-30` BooruFlow + `NSH-31` Unified 独立截图 Harness 准备

- **时间**: 2026-12-28T01:05:00-08:00
- **任务**: 按 R33 总账核查并补齐 `group_booruflow/` 与 `group_unified/` 独立截图 harness 目录、说明与最小测试清单（不跑长时间冷启动构建）
- **写域边界**: 仅写 `nsh/migration/screenshots/group_booruflow/README.md`、`nsh/migration/screenshots/group_unified/{flutter/,README.md}` 及本 handoff。未修改 `ledger/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 结构核查与补齐结果

| 项目 | `group_booruflow/` (`NSH-30`) | `group_unified/` (`NSH-31`) |
| --- | --- | --- |
| `nsh.json` 依赖 | `nsh-m3@0.3.3` | `nsh-m3@0.3.3` |
| 入口与业务代码 | `App.tsx`, `BooruFlowRealParity.tsx`, `booruflow_preset.ts` | `App.tsx`, `UnifiedRealParity.tsx`, `UnifiedComponents.tsx`, `unified_data.ts` |
| 测试文件 | `BooruFlowRealParity.test.tsx` | `UnifiedRealParity.test.tsx` |
| `nsh/` 已有截图 | 7 张 PNG（sage/energy Dark/Light + empty/error + mobile） | 4 张 PNG（desktop dark latest/score, light latest, mobile dark latest） |
| `flutter/` 目录 | 原已存在（0 PNG，待采基线） | **原缺失，已补建**（0 PNG，待采基线） |
| `compare/` 目录 | 原已存在（0 PNG） | 原已存在（0 PNG） |
| `README.md` 清单 | **已补齐** | **已补齐** |

## 2. 后续执行命令（锁释放后）

```bash
cd nsh/migration/screenshots/group_booruflow && nsh check --offline && nsh test --offline --target macos --headless BooruFlowRealParity.test.tsx
cd nsh/migration/screenshots/group_unified && nsh check --offline && nsh test --offline --target macos --headless UnifiedRealParity.test.tsx
```

采集真实 Flutter 基线至各自 `flutter/` 后，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对比图并记录 `MAE` / `Match(<=12)`，当前均保持非 `VERIFIED`。
