# 20261231-r220-hel-clean-detail-b

- **任务卡**: `【V29-R220-HEL-CLEAN-DETAIL-B】详情组件禁用 NSH API 闭环清理 B（后 8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件已完成修复与静态复扫零残留；`nsh test` 在当前环境返回 `error File exists (os error 17)`，缺通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅修改 `side_detail_shell_parity.tsx` 与新增本回执，未触碰其他文件）

## 本批 8 文件（按文件名字母序后 8 个，共 111 个 `.ts`/`.tsx` 文件，与批次 A 不重叠）

1. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.tsx` — 静态扫描 0 命中（`onPress` 均位于 `Button` / `Chip` 组件上，`accessibilityLabel` 均为 string），未改动
2. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx` — 静态扫描 0 命中（`onPress` 均位于 `Button` 组件上，`accessibilityLabel` 均为 string），未改动
3. `nsh/packages/venire-ui/src/components/detail/ptilo_tag_category_badges.tsx` — 静态扫描 0 命中，未改动
4. `nsh/packages/venire-ui/src/components/detail/ptilo_tag_meaning_sheet.tsx` — 静态扫描 0 命中（`onPress` 均位于 `Button` 组件上），未改动
5. `nsh/packages/venire-ui/src/components/detail/ptilo_ugoira_settings.tsx` — 静态扫描 0 命中（`accessibilityLabel` 为 string），未改动
6. `nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts` — 静态扫描 0 命中（纯 TS 契约文件），未改动
7. `nsh/packages/venire-ui/src/components/detail/side_detail_media_parity.tsx` — 静态扫描 0 命中（`<Scroll>` 来自 `"nsh"`，`accessibilityLabel` 均为 string），未改动
8. `nsh/packages/venire-ui/src/components/detail/side_detail_shell_parity.tsx` — **已修复**：将 8 处 `<View onPress=...>` 替换为 `onClick=...`（L276、L303、L313、L323、L333、L383、L494、L504，均已具备 `cursor: "pointer"` 或 `cursor: action.enabled ? "pointer" : "default"`）；修复后 `git diff --stat` 为 `1 file changed, 8 insertions(+), 8 deletions(-)`，静态复扫 0 命中

## 静态扫描结果（零残留）

扫描规则：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`role=`、`id=`（JSX 属性）、`errorContainer`、`onErrorContainer`、`outline`、`fit=`、`token()`、`<View>` 上 `onPress`、裸 color token 字符串。

- `TOTAL BANNED HITS: 0`
- `side_detail_shell_parity.tsx` 中的 `this.id`、`tab.id`、`t.id` 均为 TypeScript 对象属性，非 JSX `id=` 属性。
- `accessibilityLabel` 在本批文件中均为 `string`。

## 目录关联、Zeron 状态与定向测试

1. **目录关联**:
   - `client:connect_folders` 已连接 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均为 `NEWLY_CONNECTED`）。
2. **Zeron CLI**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
3. **定向 NSH 测试**:
   - 命令（cwd: `/Users/glow/Base/Code/Freya/Venire/nsh/workbench`）：
     `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" TMPDIR=/tmp/nsh-test-r220-detail-b CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`
   - 退出码：`exit_code: 1`
   - 错误输出：`error File exists (os error 17)`（与批次 A 同环境阻塞）

## 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，未改动视觉布局，无 Flutter/NSH 截图与四联图产出。
- 需调度者或宿主终端补跑并通过定向测试后，再决定是否标为 `VERIFIED`：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```
