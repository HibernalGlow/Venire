# Handoff: `[V29-R244BE-HEL-IMP-NSH57]` — NSH-57 翻译功能闭环复原（`style` 回调清零 + `TextField` 占位框 + 实机测试全绿）

- **From**: `hel-imp-nsh57` (`[V29-R244BE-HEL-IMP-NSH57]`)
- **To**: `coordinator`
- **Status**: `PARTIAL`（本轮 4 文件真实改动完成，15 处 `style={() => ...}` 已全部清零，Rust 16+2 单测 / Bun 13 单测 / NSH 7 测试全部通过并重采真实 macOS 截图；因现有 harness 仅挂载独立 `PtiloTranslationSettingsDialog` 弹窗而 Flutter 基线为完整 `翻译与 AI` 设置页，桌面/移动端 `Match(<=12)` 为 `61.1%` / `37.6%`，未标 `VERIFIED`）
- **Card**: `backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`
- **执行通道**: 本地文件工具 + 专属 Paseo 会话（项目 `Venire`，会话标题 `NSH-57 Translation Loop (R244BE)`，终端 `nsh57-r244be`）
- **磁盘实测**: `df -h /System/Volumes/Data` → 开始 `6.9Gi` 可用（`99%`），测试完成后 **`4.0Gi` 可用（`100%`）**；未删除任何缓存/构建目录。
- **边界遵守**: 未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未输出任何明文凭据；未触碰 Telegram / Quill。

## 1. 本轮实际代码改动（4 文件）

1. `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_scope.tsx`
   - 将 2 处 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`（保留 `DetailGlyph` 的 `color={() => ...}` 回调）。
2. `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_action.tsx`
   - 将 9 处 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`（保留 `DetailGlyph` 的 `color={() => ...}` 回调）。
3. `nsh/packages/venire-ui/src/components/detail/translation/ptilo_content_translation.tsx`
   - 将 4 处 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`。
4. `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh-m3.shim.tsx`
   - 增强 `TextField`：支持上方 `label` 标签、`outlineVariant` 边框轮廓与 `secureTextEntry` 掩码圆点（`•`），凭据弹窗 `App ID` / `Secret Key` 输入框在实机截图中清晰可见且不泄露明文。

核验：`nsh/packages/venire-ui/src/components/detail/translation/` 下 `.gen.tsx` 为 `0` 个（AC #1 满足），`style={() =>` 残留为 `0` 处。

## 2. 实测命令、退出码与结果

| 验证项 | 命令 | 退出码 | 实测结果 |
| :--- | :--- | :--- | :--- |
| 静态清零检查 | `ls *.gen.tsx; grep -rn "style={() =>" .../detail/translation/` | `0` | 无 `.gen.tsx`，`ZERO_STYLE_CALLBACKS` |
| Bun 传输层/字典单测 | `cd nsh/workbench && /opt/homebrew/bin/bun test src/detailTranslationTransport.test.ts` | `0` | **13 pass, 0 fail (164 expect() calls)** |
| NSH 闭环与实机截图（Paseo） | `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline TranslationParity.test.tsx Nsh57TranslationLoop.test.ts` | `0` | **7 passed, 0 failed (7.4s)**，`NSH_DONE_EXIT=0` |
| Rust `venire-translation-core`（Paseo） | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml` | `0` | **16 passed; 0 failed** |
| Rust `venire-state-nshm`（Paseo） | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --test detail_translation` | `0` | **2 passed; 0 failed**，`RUST_DONE=0` |
| 桌面端四联图对比 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py .../desktop/settings-aiTranslate.png .../nsh/nsh57_settings_desktop.png .../r244be_hel_imp_nsh57/compare/desktop_settings.png "NSH-57 Settings Desktop (R244BE)"` | `0` | **`MAE=22.17, Match(<=12)=61.1%`** |
| 移动端四联图对比 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py .../mobile/settings-aiTranslate.png .../nsh/nsh57_settings_mobile.png .../r244be_hel_imp_nsh57/compare/mobile_settings.png "NSH-57 Settings Mobile (R244BE)"` | `0` | **`MAE=35.68, Match(<=12)=37.6%`** |

> 注：`/Users/glow/.nsh/bin/nsh` 无运行环境（`error nsh has no runtimes`），已切换项目内置 `build/nsh/nsh-latest/bin/nsh`；沙箱内 `nsh test` 触发 `com.apple.hiservices-xpcservice` 连接失败后，已按铁律在专属 Paseo 终端 `nsh57-r244be` 完成全部实机测试与截图。

## 3. 截图与四联对照图路径

- Flutter 原版基线：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png`
- NSH 本轮重采截图（深色 `ptiloSage` 主题，`TextField` 边框/标签已生效）：
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_desktop.png`
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_credentials_desktop.png`
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_mobile.png`
- 本轮隔离四联对照图：
  - `nsh/migration/screenshots/r244be_hel_imp_nsh57/compare/desktop_settings.png` (`MAE=22.17, Match(<=12)=61.1%`)
  - `nsh/migration/screenshots/r244be_hel_imp_nsh57/compare/mobile_settings.png` (`MAE=35.68, Match(<=12)=37.6%`)

## 4. 目视核验与后续收敛点

- **目视通过**：`nsh57_credentials_desktop.png` 中「配置百度翻译凭据」、安全提示文案、`App ID` / `Secret Key` 带标签描边输入框、`取消` / `应用` 按钮清晰可读且不回显明文。
- **未标 `VERIFIED` 原因**：`flutter_latest/ptilo/{desktop,mobile}/settings-aiTranslate.png` 为完整 `翻译与 AI` 设置页（含侧边栏、连线舞台、媒体模型卡片），而 `TranslationParity.tsx` 挂载的是独立 `PtiloTranslationSettingsDialog` 弹窗，页面层级不同，导致 `Match(<=12)` 停留在 `61.1%` / `37.6%`。后续需新建同页面级 `翻译与 AI` 设置页 harness 对照基线以冲刺 `>=95%`。
