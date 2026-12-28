# `NSH-22` Konachan 独立截图 Harness

- **依赖**: `nsh-m3@0.3.3`（已声明于 `nsh.json`，`nsh.lock` 已存在）
- **入口文件**: `App.tsx` → `KonachanRealParity.tsx`、`KonachanComponents.tsx`、`konachan_contract.ts`、`konachan_preset.ts`
- **测试文件**: `KonachanRealParity.test.tsx`（4 tests，采集 7 张 NSH 截图）
- **素材占位（`assets/`）**: `cover_main.png`（7431 B）、`cover_a.png`（3033 B）、`cover_b.png`（2153 B）、`cover_c.png`（2226 B）
- **目录结构**: `nsh/`（0 PNG，待采）、`flutter/`（0 PNG，待采）、`compare/`（0 PNG）

## 一键构建与采图清单

- [ ] `nsh check --offline`（锁释放后执行）
- [ ] `nsh build --offline`
- [ ] `nsh test --offline --target macos --headless KonachanRealParity.test.tsx`
  - 产出：`nsh/konachan_desktop_dark_latest.png`、`nsh/konachan_desktop_dark_day_dated.png`、`nsh/konachan_desktop_dark_detail_contract.png`、`nsh/konachan_desktop_dark_error.png`、`nsh/konachan_desktop_light_day.png`、`nsh/konachan_mobile_dark_latest.png`、`nsh/konachan_mobile_light_latest.png`
- [ ] 采集真实 Flutter 基线至 `flutter/`（桌面 `1920×1209` / 移动 `585×1209`）并运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对比图。
