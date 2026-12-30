# R220-HEL-CLEAN-SETTINGS 回执

- **任务 ID**：`V29-R220-HEL-CLEAN-SETTINGS`（设置页禁用 NSH API 闭环清理，8 文件）
- **日期**：2026-12-31
- **状态**：8 文件静态复核 **0 真实残留**（无需修改源码）；定向测试实跑受环境 `os error 17` 阻塞，**未标 `VERIFIED`**
- **改动范围**：仅新增本回执 `nsh/migration/handoffs/20261231-r220-hel-clean-settings.md`；未修改任何源码文件、动态页/首页/共享热点文件、`vendor/` 或 `.nsh/`；未执行 `git commit`。
- **并行改动保护**：`git status --short` 针对本批 8 文件返回空（无未提交差异），本轮未覆盖任何并行工作。

## 1. 8 个互不冲突文件静态复核结果

检查项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、非 string `accessibilityLabel`（函数形式 `() =>`）、`<Image fit=>`、`style={{ ... }}` 内裸色值 token 字符串。

| # | 文件 | 行数 | 禁用 API 命中 | `<Image>` 数 | `accessibilityLabel` 复核 |
| --- | --- | ---: | ---: | ---: | --- |
| 1 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 561 | 0 | 0 | 19 处均为 `string` / 模板字符串 / 纯字符串三元 |
| 2 | `nsh/workbench/pages/ptilo_settings_board.ts` | 28 | 0 | 0 | 0 处 |
| 3 | `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | 170 | 0 | 0 | 0 处 |
| 4 | `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` | 426 | 0 | 0 | 2 处均为模板字符串 |
| 5 | `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` | 512 | 0 | 0 | 8 处均为 `string` / 模板字符串 / `a11yToggleLabel(...)` |
| 6 | `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 177 | 0 | 0 | 0 处 |
| 7 | `nsh/workbench/SettingsStagePreviewShowcase.tsx` | 410 | 0 | 0 | 1 处为模板字符串 |
| 8 | `nsh/workbench/WidgetSettingsHarness.tsx` | 4 | 0 | 0 | 0 处 |

补充全量扫描 `nsh/workbench/pages/`：仅 `nsh/workbench/pages/ptilo_me_page_parts.tsx` 有 2 处命中（不属于本批设置页范围，未触碰）。

## 2. 命令执行与阻塞记录

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Data dir: /Users/glow/.zeron`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`
   - 退出码：`0`
   - 输出：`nsh 0.11.1 (9b9260c)`
3. Python 静态扫描本批 8 文件（禁用 API、`<Image fit=>`、`accessibilityLabel` 类型、裸 token）
   - 退出码：`0`
   - 结果：**0 命中**
4. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ptilo_settings_board.test.ts`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`
5. `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsStagePreviewShowcase.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`
6. `RUST_BACKTRACE=1 CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetSettings.test.tsx`（`cwd`: `nsh/workbench`）
   - 退出码：`1`
   - 错误：`error File exists (os error 17)`

## 3. 剩余步骤与交接

- 本批 8 个设置页相关文件已确认 **0 真实禁用 NSH API 残留**，无需源码改动。
- `nsh/migration/tools/compare_parity.py` 截图对比未执行：本轮为纯禁用 API 清理复核，且定向 `nsh test` 受当前运行环境 `error File exists (os error 17)` 阻塞，Zeron IPC 未监听 `127.0.0.1:27654`。
- 缺测试运行证据，**未标 `VERIFIED`**。后续请在无 `os error 17` 的宿主直连终端或已开启 IPC 的 Zeron 会话中执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsStagePreviewShowcase.test.tsx
  ```
  并将退出码 `0` 输出补齐后再标 `VERIFIED`。
