# V29-R217J-HEL-CLEAN-LIBRARY 回执

- **任务**：书库页禁用 NSH API 闭环清理（8 文件）
- **状态**：已完成源码清理与静态复核；定向 `nsh test --target macos --offline` 受前置 Cargo 离线依赖阻塞（未标记 `VERIFIED`）
- **分支/提交**：未提交（符合约束）

## 本批 8 个文件清单

1. `nsh/workbench/pages/PtiloLibraryPage.tsx`（402 行，改动 1 处）
   - L337：`<Card containerColor="secondaryContainer">` → `containerColor={theme().colors.secondaryContainer}`
   - 保留 L395：`<VenireExpressiveThemeProvider containerColor="surface">`（`expressive_theme.tsx:503` 声明类型为 `readonly containerColor?: ColorRole | null`，必须传 `ColorRole` token 名）
2. `nsh/workbench/pages/ptilo_library_page_fixtures.tsx`（408 行，改动 5 处）
   - L266/L269/L272/L275/L336：`<Badge>` 的 `containerColor` / `contentColor` 裸 token 字符串（`inverseSurface`/`inverseOnSurface`、`secondaryContainer`/`onSecondaryContainer`、`error`/`onError`、`tertiaryContainer`/`onTertiaryContainer`）全部改为 `theme().colors.*`
3. `nsh/workbench/pages/ptilo_library_page_sections.tsx`（504 行，改动 5 处）
   - L90/L232/L361/L419/L451：`<Card containerColor="surfaceContainerLow">` 全部改为 `containerColor={theme().colors.surfaceContainerLow}`
4. `nsh/workbench/pages/ptilo_library_page_sections_parts.tsx`（456 行，改动 4 处）
   - L214/L250/L322/L341：`<Card containerColor="surfaceContainerLow">` 全部改为 `containerColor={theme().colors.surfaceContainerLow}`
5. `nsh/workbench/pages/ptilo_library_page_shared.tsx`（365 行，0 命中，已复核）
6. `nsh/workbench/pages/ptilo_library_page_views.tsx`（589 行，改动 9 处 / 15 个属性）
   - L155/L173/L237/L251/L269/L482：`<Shape>` 的 `containerColor` / `contentColor` 裸 token 字符串全部改为 `theme().colors.*`
   - L351/L401/L473：`<Card>` 的 `containerColor` 裸 token 字符串全部改为 `theme().colors.*`
7. `nsh/workbench/PtiloLibraryButtonsHarness.tsx`（133 行，0 命中，已复核）
8. `nsh/workbench/PtiloLibraryRealDataHarness.tsx`（170 行，0 命中，已复核）

> 另注：`nsh/packages/venire-ui/src/components/library/` 下 24 个文件也已顺带只读扫描，禁用 API（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`onCleanup`/`accessibilityRole`/`id=`/`errorContainer`/`onErrorContainer`/`outline`/`accessibilityLabel` 函数/`<Image fit=>`/`numberOfLines=`）均为 0 命中。

## 静态复核结果

- 扫描范围：上述 8 个书库页文件
- 统计：`24 insertions(+), 24 deletions(-)`（5 个文件改动，3 个文件零命中）
- 残留检查：
  - `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `onCleanup`：**0**
  - `accessibilityRole` / `id=` / `errorContainer` / `onErrorContainer` / `outline` / 非 string `accessibilityLabel` / `<Image fit=>` / `numberOfLines=`：**0**
  - 裸 color token 字符串：**0**（仅保留 `PtiloLibraryPage.tsx:395` 的 `<VenireExpressiveThemeProvider containerColor="surface">`，因类型要求 `ColorRole | null`）
- 单文件行数上限（<= 1000）：全部达标（133–589 行）

## 定向测试与验证结果

- Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`
- 第一次测试（未覆盖 HOME）：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline .../PtiloLibraryRealData.test.tsx` → `exit_code=1`，因沙箱 HOME 指向 `/Users/glow/.gemini/users/user1` 找不到 `nsh-m3/0.3.3/Cargo.toml` 且触发 rustup 下载 DNS 错误。
- 关联目录后指定真实 HOME/CARGO_HOME/RUSTUP_HOME：
  `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryRealData.test.tsx`
  → **`exit_code=1`**，具体阻塞错误：
  ```
  error building 9 Rust crates failed
  error: failed to get `local-adjust-core` as a dependency of package `wulfperl v0.1.0 (/Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/wulfperl)`
      ... which satisfies path dependency `wulfperl` (locked to 0.1.0) of package `venire-reader v0.1.0 (/Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader)`
      ... which satisfies path dependency `app_venire_reader` (locked to 0.1.0) of package `nsh-app-nsh-m3-233591ef-android v0.0.0 (/Users/glow/Base/Code/Freya/Venire/nsh/workbench/.nsh/rust/android)`
  Caused by:
    failed to load source for dependency `local-adjust-core`
  Caused by:
    unable to update https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da#2d118cf2
  Caused by:
    can't checkout from 'https://github.com/HibernalGlow/Wulfperl.git': you are in the offline mode (--offline)
  ```
- 截图/四联图：因上述离线依赖阻塞未能编译运行 NSH Harness，本轮未产出新截图或四联图（缺证据不标 `VERIFIED`）。

## 剩余步骤

1. 在已缓存 `Wulfperl.git` rev `2d118cf2892e62827286b87d1dd62088c47104da` 的环境（或去掉 `--offline` 在线拉取一次后离线复跑）中执行：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryRealData.test.tsx`
2. 测试通过后补采桌面/移动端截图并用 `nsh/migration/tools/compare_parity.py` 生成四联图，再决定是否标为 `VERIFIED`。

## 边界检查

- 仅修改本批 5 个书库页文件及本回执 `nsh/migration/handoffs/20261230-r216_hel-clean-library.md`。
- 未触碰动态页、首页、共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）、`vendor/`、`flutter/`。
- 未执行 `git commit`。

## V29-R218 复核补充（2026-12-31，glow-air 已重连）

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- **8 文件静态复核**：重新扫描 `pages/PtiloLibraryPage.tsx`、`pages/ptilo_library_page_fixtures.tsx`、`pages/ptilo_library_page_sections.tsx`、`pages/ptilo_library_page_sections_parts.tsx`、`pages/ptilo_library_page_shared.tsx`、`pages/ptilo_library_page_views.tsx`、`PtiloLibraryButtonsHarness.tsx`、`PtiloLibraryRealDataHarness.tsx`，禁用 API（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`onCleanup`/`accessibilityRole`/`id=`/`errorContainer`/`onErrorContainer`/`outline`/函数式 `accessibilityLabel`/`<Image fit=>`/`numberOfLines=`）均为 **0 命中**；裸 color token 仅保留 `PtiloLibraryPage.tsx:395` `<VenireExpressiveThemeProvider containerColor="surface">`（`ColorRole | null` 类型要求）。
- **定向测试复跑**（cwd: `nsh/workbench`）：
  - `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloLibraryRealData.test.tsx` → `exit_code=1`，`error File exists (os error 17)`（`-v` 额外输出 `offline: no vendored sources in ./.nsh/vendor, Cargo's caches only`）
  - 同命令跑 `PtiloLibraryButtons.test.tsx` → `exit_code=1`，`error File exists (os error 17)`
  - `nsh check PtiloLibraryRealData.test.tsx` → `exit_code=1`，`error File exists (os error 17)`
  - 环境内无 `tsc`（`NO_TSC`）。
- **截图/四联图**：因 `nsh test` / `nsh check` 均被 `os error 17` 阻塞，本轮未产出新截图或四联图（缺证据不标 `VERIFIED`）。
- **当前 `git status`（本批范围）**：5 个书库页文件已有未提交改动（`114 insertions(+), 112 deletions(-)`），本轮未新增源码改动、未触碰动态页/首页/共享热点文件、未提交。
