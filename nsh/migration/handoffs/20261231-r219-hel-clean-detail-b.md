# 20261231-r219-hel-clean-detail-b

- **任务卡**: `【V29-R219-HEL-CLEAN-DETAIL-B】详情组件禁用 NSH API 闭环清理 B（后 8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件清理及静态复扫零残留已完成；`nsh test` 在当前沙盒环境返回 `error File exists (os error 17)` 未产出通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅修改本批 4 个存在残留的文件与新增本回执，未触碰其他文件）

## 本批 8 文件（`LC_ALL=C` / `sorted()` 字母序后 8 个，与批次 A 不重叠）

1. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.tsx` — 静态扫描零残留，未改动（`<Button>`/`<Chip>` 的 `onPress` 为 `nsh-m3` 合法 prop）
2. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx` — 已清理 **2 处**（移除 `<View>` 上 `role="button"`：L96、L222；原已使用 `onClick` 与 `cursor`）
3. `nsh/packages/venire-ui/src/components/detail/ptilo_tag_category_badges.tsx` — 静态扫描零残留，未改动
4. `nsh/packages/venire-ui/src/components/detail/ptilo_tag_meaning_sheet.tsx` — 静态扫描零残留，未改动（`<Button>` 的 `onPress` 为 `nsh-m3` 合法 prop）
5. `nsh/packages/venire-ui/src/components/detail/ptilo_ugoira_settings.tsx` — 已清理 **1 处**（移除 `<View>` 上 `role="button"`：L58；原已使用 `onClick` 与 `cursor: "pointer"`）
6. `nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts` — 静态扫描零残留，未改动
7. `nsh/packages/venire-ui/src/components/detail/side_detail_media_parity.tsx` — 已清理 **12 处**（移除 `<View>` 上 `role="button"`、`onPress` → `onClick`、补 `style={{ cursor: "pointer" }}`）
8. `nsh/packages/venire-ui/src/components/detail/side_detail_shell_parity.tsx` — 已清理 **8 处**（移除 `<View>` 上 `role="button"`、`onPress` → `onClick`、补 `cursor: "pointer"`；L386 按 `action.enabled ? "pointer" : "default"` 处理）

合计修改 **4 文件、23 处替换**。

## 静态扫描结果（复扫零残留）

扫描规则：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`role=`、`id=`、`errorContainer`、`onErrorContainer`、`outline`、`fit=`、`<View>` 上 `onPress`、裸 color token 字符串。

- `ptilo_site_detail.tsx`: `ZERO RESIDUE`
- `ptilo_site_detail_sections.tsx`: `ZERO RESIDUE`
- `ptilo_tag_category_badges.tsx`: `ZERO RESIDUE`
- `ptilo_tag_meaning_sheet.tsx`: `ZERO RESIDUE`
- `ptilo_ugoira_settings.tsx`: `ZERO RESIDUE`
- `reader_detail_adapter_contract.ts`: `ZERO RESIDUE`
- `side_detail_media_parity.tsx`: `ZERO RESIDUE`
- `side_detail_shell_parity.tsx`: `ZERO RESIDUE`
- **TOTAL FORBIDDEN HITS: `0`**
- `accessibilityLabel` 均为 string（字面量/模板字符串/字符串 props/字符串返回函数）。
- `<Scroll>` 均来自 `"nsh"`，无 `<ScrollView>`。

## 定向测试与环境阻塞记录

1. **目录关联**:
   - `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`
2. **Zeron CLI 检查**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`）
3. **定向 NSH 测试（`nsh/workbench` 目录）**:
   - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`
   - 同命令显式指定独立 `TMPDIR=/tmp/nsh-tmp-detail-b`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`

## 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，不涉及 Flutter/NSH 页面视觉截图对比，未生成四联图。
- 工作区 `git status --short -- nsh/packages/venire-ui/src/components/detail/` 原有 `DetailLaneBPrimitives.tsx` 与 `ptilo_detail_download_feedback.tsx` 改动均非本批范围，本轮未触碰。
- **待调度者/宿主终端补跑验证**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```
  退出码 `0` 后再由协调者决定是否标为 `VERIFIED`。
