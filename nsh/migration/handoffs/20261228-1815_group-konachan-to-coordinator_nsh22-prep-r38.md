# [V28-BIG-NSH22-KONACHAN-PREP-R38] `NSH-22` Konachan 采图前核对与准备

- **时间**: 2026-12-28T01:26:00-08:00
- **任务**: 按 R37 标记 P0 缺图项核查 `nsh/migration/screenshots/group_konachan/` 的 `nsh.json`、`tsconfig.json`、`App.tsx`、`KonachanRealParity.tsx/.test.tsx`、`KonachanComponents.tsx` 与素材占位
- **写域边界**: 仅新增 `nsh/migration/screenshots/group_konachan/README.md` 与本 handoff；未修改 `ledger/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 采图前核查结论

| 核查项 | 状态 | 实测细节 |
| --- | :---: | --- |
| `nsh.json` / `nsh.lock` | **OK** | `"nsh-m3": "0.3.3"`，`id: io.github.hibernalglow.venire.konachan` |
| `tsconfig.json` / `.nsh/` | **OK** | `extends: "./.nsh/tsconfig.json"`，`.nsh/` 已存在 |
| `App.tsx` | **OK** | `export { default } from "./KonachanRealParity";` |
| `assets/` 素材占位 | **OK** | 4 张非空 PNG：`cover_main.png` (7431 B)、`cover_a.png` (3033 B)、`cover_b.png` (2153 B)、`cover_c.png` (2226 B) |
| 输出子目录 | **OK** | `nsh/`、`flutter/`、`compare/` 均已存在（当前均 0 PNG） |
| `KonachanRealParity.test.tsx` 与组件 `testID`/文案匹配 | **OK** | 4 个 `test()`；`site-feed-card-375201`、`konachan-detail-contract-close`、`konachan-tag-chip-wallpaper`、`toggle-error-state`、`konachan-error-retry`、`toggle-theme`、`toggle-compact` 及错误标题 `"加载 Konachan 列表失败"` 均 1:1 匹配 |
| R36 评级角标与排名无障碍加固 | **OK** | `KonachanRealParity.tsx`（621 行，`diff{()[]}=(0, 0, 0)`）已具备 `E→errorContainer`、`Q→tertiaryContainer`、`G/S→secondaryContainer` 语义色与排名 `accessibilityLabel` |
| `README.md` 采图清单 | **已补齐** | 已写入 `group_konachan/README.md` |

## 2. 一键构建与采图命令（锁释放后执行）

```bash
cd nsh/migration/screenshots/group_konachan && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless KonachanRealParity.test.tsx
```

预期产出 7 张 NSH 截图（桌面 5 张 + 移动 2 张）。取得同尺寸真实 Flutter 基线并完成四联图 `MAE` / `Match(<=12)` 前，保持非 `VERIFIED`。
