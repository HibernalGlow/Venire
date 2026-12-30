# 轻量无原生依赖 NSH Parity Harness 模板

当 `nsh/workbench/` 因 `nsh.json` 依赖 `venire-ptilo-native` 导致 `nsh test` 触发长时间 Rust 重编时，可按本模板在 `nsh/migration/screenshots/group_<id>_<name>_real/` 下建立独立纯 UI 复采 harness（**`2–8s` 完成编译 + 断言 + 截图**）。

## 目录结构（5 项）

```text
nsh/migration/screenshots/group_<id>_<name>_real/
├── nsh.json                     # 零 native dependencies
├── App.tsx                      # re-export ./<Name>RealParity
├── <Name>RealParity.tsx         # 直接挂载 packages/venire-ui/src/components/<comp>
├── <Name>RealParity.test.tsx    # 断言 + Dark/Light + 动效关键帧截图
├── assets/                      # 必须放在本目录内（NSH 禁止导入目录外图片）
├── flutter/                     # 实机裁剪或真实导入 Flutter 基线
├── nsh/                         # 提前 mkdir -p（NSH screenshot 不会自动建父目录）
└── compare/                     # compare_parity.py 输出的 4-Panel 对比图
```

## 最小 `nsh.json`

```json
{
  "name": "Venire<Name>Parity",
  "id": "io.github.hibernalglow.venire.<name>",
  "version": "1.0.0",
  "build": 1
}
```

## 运行与 4-Panel 对比命令（经由 Zeron 在宿主 macOS 运行）

```bash
mkdir -p nsh compare
export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export CARGO_TARGET_DIR="$PWD/nsh/workbench/target"
nsh test --target macos <Name>RealParity.test.tsx
```

```bash
python3 nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/group_<id>_<name>_real/flutter/<baseline>.png \
  nsh/migration/screenshots/group_<id>_<name>_real/nsh/<capture>.png \
  nsh/migration/screenshots/group_<id>_<name>_real/compare/<out>_4panel.png \
  "<Label>"
```

## 常见踩坑

1. **资源路径报错**：`... is outside the app's directory` → 将测试用 PNG 复制到本目录 `assets/` 下用 `./assets/...` 导入。
2. **截图目录不存在**：`os error 2` → 运行前执行 `mkdir -p nsh compare`。
3. **1× vs 2× Retina**：若 `nsh test --target macos` 输出 1× 逻辑尺寸而基线为 2×，放大对比会因 Lanczos 模糊损失约 `3–4%` 的 `Match(<=12px)`；报告中需同时注明原生 1×/2× 尺寸。
4. **验证参考实例**：
   - `nsh/migration/screenshots/group_b_bubbles_real/BubblesRealParity.test.tsx`（`1/1 passed, 2.0s`）
   - `nsh/migration/screenshots/group_d_cards_real/FeedCardsRealParity.test.tsx`（`1/1 passed, 8.0s`，含 9 张截图）
