# 漏项登记表（唯一真源）

`GAPS.md` 由本目录的 `*.json` 机械生成，**不要手改 `GAPS.md`**。改状态只改 JSON，然后运行：

```sh
python3 tools/ui_parity/feature_inventory/gaps_sync.py          # 校验 + 生成 GAPS.md
python3 tools/ui_parity/feature_inventory/gaps_sync.py --check  # 只校验；GAPS.md 过期则失败
python3 tools/ui_parity/feature_inventory/gaps_sync.py --set GAP-TAG-001 progress=in_progress
```

## 字段

| 字段 | 含义 |
|---|---|
| `id` | `GAP-<域缩写>-<三位序号>`，一经分配不改、不复用 |
| `domain` | 与 `scenarios/*.md` 同名的域 |
| `entry` / `input` / `state` | 入口、输入方式、前置状态（盘点单位） |
| `cmp` / `venire` | 原版期望行为 / 当前 Venire 行为 |
| `verdict` | 调查判定：`已有` `部分` `缺失` `接错` `待证` `不适用` |
| `priority` | `P0` 接错或高频缺失，`P1` 常用部分，`P2` 低频，`P3` 待证/不适用 |
| `evidence.cmp` / `evidence.venire` | `path:line` 列表 |
| `fix.layer` | `rust_core` `package:<名>` `module_ptilo` `app_shell` `bridge` |
| `fix.approach` / `fix.reuse` | 修复思路 / 复用的现成组件 |
| `fix.tests` | `rust` `bridge` `ui` 三层测试锚点（ADR-0006） |
| `progress` | 修复进度：`open` `in_progress` `fixed` `verified` `wontfix` |
| `ledger_ids` | 关联的 `PTILO_MIGRATION_LEDGER.json` 条目，可空 |
| `updated` | `YYYY-MM-DD`，`--set` 会自动更新 |

`progress=verified` 只表示该漏项已修且三层锚点存在，**不会**改变账本状态；账本提档仍走 `task verify:migration`。
