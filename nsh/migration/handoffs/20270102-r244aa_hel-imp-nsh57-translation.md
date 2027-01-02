# V29-R244AA-HEL-IMP-NSH57 交接回执

- **唯一标记**: `V29-R244AA-HEL-IMP-NSH57`
- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（状态 `To Do`）
- **执行通道**: 本地文件工具 + 专属 Paseo 会话（项目 `Venire`，会话标题 `NSH-57 Translation Loop Verification (R244AA)`，终端 `nsh57-verify`）
- **磁盘实测**: `df -h /Users/glow/Base/Code/Freya/Venire` → `/dev/disk3s5` 总 `460Gi`、已用 `408Gi`、可用 **`21Gi`（96%）**
- **状态**: **已修复 4 个真实 NSH 渲染/交互/主题缺陷，跑通 48/48 Rust 单测 + 13/13 Bun 单测 + 7/7 NSH 测试，并产出桌面/移动端真实截图与四联对照图；因 Flutter 基线为完整 `翻译与 AI` 设置页而现有 harness 仅挂载独立 `PtiloTranslationSettingsDialog` 弹窗，`Match(<=12)` 分别为 `61.4%` / `38.1%`，未标 `VERIFIED`。**
- **边界遵守**: 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git add` / `git commit`；未触碰 Telegram / Quill。

## 1. 本轮实际代码改动（4 文件）

1. **`nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx`**
   - 将全部 5 处 NSH 不支持的 `onClick` 改为原生 `onPress`，消除 `warn unsupported prop onClick`。
   - 将 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`，保留 `DetailGlyph` 的 `color={() => ...}` 函数签名，修复深色主题下文字发黑不可读问题。
2. **`nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings.tsx`**
   - 将 2 处无效 `<View style={{ maxHeight: ..., overflow: "scroll" }}>` 替换为原生 `<Scroll style={{ maxHeight: ... }}>`，消除 `warn invalid value for style overflow: Str("scroll")`。
   - 将 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`（保留 `DetailGlyph` 回调）。
   - 将弹窗固定 `width: 520` 改为 `width: "100%", maxWidth: 520` 并为标题添加 `flexShrink: 1`，修复 `292px`（2x `585px`）移动端视口左右裁切问题。
3. **`nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_credentials.tsx`**
   - 将 `style={() => ({ ... })}` 改为直接响应式 `style={{ ... }}`（保留 `DetailGlyph` 回调），修复深色主题下「配置百度翻译凭据」与安全提示文案发黑不可读问题。
   - 将弹窗固定 `width: 420` 改为 `width: "100%", maxWidth: 420`。
4. **`nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh-m3.shim.tsx`**
   - `Button` 与 `Chip` 支持将 string/number `children` 渲染为 `<Text>`（修复 `恢复默认路由` 等按钮文字丢失告警）。
   - `Button` 透传 `testID`，修复 `id:mode-credentials` 点击定位失败。

> 注：前序轮次 `r244d` 的改动（`dict_detail_translation.ts`、`DetailTranslationMenu.tsx` 的 `enableThinking` 开关、`ptilo_settings_ai_translate_live_stage.tsx` 受控 props、`core/venire_state_core/tests/detail_translation.rs` 新增单测）已一并在本轮实跑单测验证通过。`detail/translation/` 目录下无任何 `.gen.tsx` 文件（AC #1 满足）。

## 2. 执行命令、退出码与实测结果

| 验证项 | 命令 | 退出码 | 实测结果 |
| :--- | :--- | :--- | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 69143), IPC `127.0.0.1:27654`（`run_command` 在本会话无 `ZERON_RUN_FILE` → 已按铁律切至专属 Paseo 终端执行） |
| T1 Rust `venire_state_core` | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test detail_translation` | `0` | **18 passed; 0 failed** |
| T2 Rust `venire_translation_core` | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml` | `0` | **16 passed; 0 failed** |
| T3 Rust `venire-state-nshm` | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --test detail_translation` | `0` | **2 passed; 0 failed** |
| T4 Rust `venire-ptilo-native` | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml --lib translation::tests` | `0` | **12 passed; 0 failed** |
| Bun 传输层/字典单测 | `cd nsh/workbench && bun test src/detailTranslationTransport.test.ts` | `0` | **13 pass, 0 fail (164 expect())** |
| NSH 闭环与截图测试 | `cd nsh/migration/screenshots/r237q_hel_nsh57_translation && .../bin/nsh test --target macos --offline TranslationParity.test.tsx Nsh57TranslationLoop.test.ts` | `0` | **7 passed, 0 failed (3.4s)** |
| 桌面端四联图对比 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py .../desktop/settings-aiTranslate.png .../nsh/nsh57_settings_desktop.png .../compare/desktop_settings.png "NSH-57 Settings Desktop"` | `0` | **`MAE=22.12, Match(<=12)=61.4%`** |
| 移动端四联图对比 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py .../mobile/settings-aiTranslate.png .../nsh/nsh57_settings_mobile.png .../compare/mobile_settings.png "NSH-57 Settings Mobile"` | `0` | **`MAE=35.46, Match(<=12)=38.1%`** |

## 3. 截图与四联图路径

- Flutter 原版基线：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png` (`1920×1209`, `363992` bytes)
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png` (`585×1209`, `154663` bytes)
- NSH 新采样截图（深色 `ptiloSage` 主题修复后）：
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_desktop.png`
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_credentials_desktop.png`
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_mobile.png`
- 四联对照图（Flutter | NSH | 50% 叠图 | 4× 差异）：
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/desktop_settings.png` (`MAE=22.12, Match(<=12)=61.4%`)
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/mobile_settings.png` (`MAE=35.46, Match(<=12)=38.1%`)

## 4. 目视核验结论与剩余差距

1. **视觉与交互缺陷已清零（独立弹窗视角）**：
   - 桌面端与移动端 `PtiloTranslationSettingsDialog` 以及 `PtiloCloudCredentialsDialog` 深色主题文字清晰可读（原为黑字压深底）。
   - 移动端（`292px` / 2x `585px`）不再左右裁切，`路由与翻译设置`、`凭据安全配置`、`恢复默认路由`、`取消`、`应用` 等按钮完整显示。
2. **为何 `Match(<=12)` 未达 `95%`（实话记录）**：
   - 现有 `flutter_latest/ptilo/{desktop,mobile}/settings-aiTranslate.png` 是完整的 Ptilo `翻译与 AI` 设置页（含侧边栏、实时连线舞台、媒体模型卡片），而 `TranslationParity.tsx` 挂载的是独立的 `PtiloTranslationSettingsDialog` 模态弹窗，两者页面层级不同。
   - **后续建议（不标 `VERIFIED` 原因）**：补一个挂载完整 `翻译与 AI` 设置页（`ptilo_settings_ai_translate_live_stage` + 侧栏/布局外壳）的 parity harness 与 Flutter 原版同页面级对照以达到 `>=95%`；另外 `ptilo_detail_translation_scope.tsx`、`ptilo_detail_translation_action.tsx`、`ptilo_content_translation.tsx` 中尚存 15 处 `style={() => ...}` 回调待按同法清理，且 `nsh-m3.shim.tsx` 尚未绘制 `TextField` 占位框。
