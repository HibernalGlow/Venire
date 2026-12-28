# `NSH-31` Unified 独立截图 Harness

- **依赖**: `nsh-m3@0.3.3`（已声明于 `nsh.json`）
- **入口文件**: `App.tsx`、`UnifiedRealParity.tsx`、`UnifiedComponents.tsx`、`unified_data.ts`
- **测试文件**: `UnifiedRealParity.test.tsx`
- **目录结构**: `assets/`、`nsh/`（4 张 PNG）、`flutter/`（已补建，待采基线）、`compare/`（待生成四联图）

## 已有 NSH 截图（`nsh/`）

- `unified_desktop_dark_latest.png`
- `unified_desktop_dark_score.png`
- `unified_desktop_light_latest.png`
- `unified_mobile_dark_latest.png`

## 最小测试与四联对比清单

- [ ] `nsh check --offline`（锁空闲时执行）
- [ ] `nsh test --offline --target macos --headless UnifiedRealParity.test.tsx`
- [ ] 采集真实 Flutter 基线至 `flutter/`（桌面 `1920×1209` / 移动 `585×1209` 同主题同状态；注：`flutter_latest/ptilo_search_energy_dark_unified.png` 仅覆盖搜索态，不能替代完整 Unified 页面基线）
- [ ] 生成四联图并记录 `MAE` / `Match(<=12)`：
  `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> compare/<name>.png "<title>"`
