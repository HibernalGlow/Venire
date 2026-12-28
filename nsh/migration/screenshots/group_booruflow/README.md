# `NSH-30` BooruFlow 独立截图 Harness

- **依赖**: `nsh-m3@0.3.3`（已声明于 `nsh.json`）
- **入口文件**: `App.tsx`、`BooruFlowRealParity.tsx`、`booruflow_preset.ts`
- **测试文件**: `BooruFlowRealParity.test.tsx`
- **目录结构**: `assets/`、`nsh/`（7 张 PNG）、`flutter/`（待补采）、`compare/`（待生成四联图）

## 已有 NSH 截图（`nsh/`）

- `booruflow_desktop_sage_dark.png`
- `booruflow_desktop_sage_light.png`
- `booruflow_desktop_energy_dark.png`
- `booruflow_desktop_energy_light.png`
- `booruflow_desktop_sage_dark_empty.png`
- `booruflow_desktop_sage_dark_error.png`
- `booruflow_mobile_sage_dark.png`

## 最小测试与四联对比清单

- [ ] `nsh check --offline`（锁空闲时执行）
- [ ] `nsh test --offline --target macos --headless BooruFlowRealParity.test.tsx`
- [ ] 采集真实 Flutter 基线至 `flutter/`（桌面 `1920×1209` / 移动 `585×1209` 同主题同状态）
- [ ] 生成四联图并记录 `MAE` / `Match(<=12)`：
  `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> compare/<name>.png "<title>"`
