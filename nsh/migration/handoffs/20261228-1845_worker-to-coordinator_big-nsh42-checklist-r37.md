# V28-BIG-NSH42-CHECKLIST-R37 移动端上线最终检查与真机冒烟手册

- **Task**: `NSH-42` 移动端上线最终检查（Skwir 隐藏 + Freya SAF + Predictive Back + Safe Area）
- **Date**: 2026-12-28
- **Status**: `READY_FOR_MERGE_INTEGRATION`（外围组件、契约、打包脚本、6 份单测共 **48 条用例** 与规范文档已全部落盘；主阻塞仅剩 `App.tsx` R29 补丁合入、宿主机 `nsh check/test` 实跑及真机冒烟）
- **Boundaries Respected**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 对照 `backlog/tasks/nsh-42*.md` 5 条 AC 核实矩阵

| AC | 任务卡状态 | 已落盘代码与文档 | 关联单测（合计 48 条） | 剩余合入缺口 |
| --- | :---: | --- | --- | --- |
| **#1** 无 Skwir / Android 隐藏 `wulfperl` 并回退 `recommend` | `[ ]` | `freyaSharedStore.ts`（`resolveMobileDockTabs` 默认 `includeWulfperl = false`）、`package_android_nsh.sh`（`grep -iq 'skwir'` 门禁） | `FreyaSharedStore.test.tsx`（12 条）、`Nsh42ShellContract.test.tsx`（10 条） | `App.tsx` 未接入 `skwirEnabled`（0 命中）；`resolveDesktopDestinations` 默认仍为 `true`（L520）；`nsh/workbench/nsh.json` 仍声明 `venire-skwir-native`/`venire-wulfperl-native` |
| **#2** Android `filesDir`/`FREYA_HOME` 与 Freya 登录态迁移 | `[x]` | `venire-ptilo-native/src/lib.rs`（`init_android_paths` + 4 条 Rust 单测）、`ptiloBackend.ts`（`BackendAuthState`）、`freyaAuthMigration.ts`（脱敏导入导出）、`PtiloSettingsMobileAuthCard.tsx` | `BackendAuthState.test.tsx`（5 条）、`FreyaAuthMigration.test.tsx`（8 条，含 R34 脱敏与四态契约断言） | 待宿主机跑 `cargo test`、`nsh test`；待确认 Android 启动时在首次 `dispatch_json` 前调用 `init_android_paths`；待真机 SAF 冒烟 |
| **#3** Predictive Back 四级返回链与 `app.back()` 测试 | `[ ]` | 8 个组件/适配器补齐可选 `onDismiss`/`onCancel`/`onBackPress`（R25–R26）、`PredictiveBackShowcase.tsx` | `PredictiveBackShowcase.test.tsx`（7 条，含 R35 连按防抖/嵌套重入/空详情/旋转一致性）、`Nsh42ShellContract.test.tsx`（10 条） | `App.tsx` 未接入 `pop_on_back`/`on_back_press`（0 命中）；建议合入时将 `activeDetailId: ""` 归一化为 `null` 并加 `120ms` 防抖 |
| **#4** 移除硬编码 `bottomInset={20}`/`pb-[88px]` 并接入 `safeArea` | `[ ]` | `VenireEnergyFloatingDock.tsx`（`resolveMobileDockBottomOffset`/`resolveMobileBottomPadding`）、五大页面（`Discover`/`Following`/`Library`/`Me`/`Recommend`）均已接入 | `Nsh42SafeArea.test.tsx`（6 条，含 R36 动态 `safeArea` 与 IME 契约）、`Nsh42ShellContract.test.tsx`（10 条） | `App.tsx` 仍有 **0 处 `safe_area`** 与 **9 处 `pb-[88px]`**；`PtiloSettingsPage.tsx` 缺 `safeAreaBottom` 透传；五大页面与 Dock 均缺软键盘 `keyboardHeight` 避让 |
| **#5** 新增 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 并通过 `nsh check --offline` | `[ ]` | `.agents/skills/nsh-mobile-adaptation/SKILL.md`（61 行，已落盘） | 见下方一键校验命令 | 待 `App.tsx` 合入后在含 `nsh` 的宿主机执行 `nsh check --offline` 零错收口 |

### 当前 `App.tsx` 只读扫描快照

- `safe_area|safeAreaBottom`：`0 hits`
- `pop_on_back|on_back_press|resolvePredictiveBackStep`：`0 hits`
- `skwirEnabled|includeWulfperl`：`0 hits`
- `VenireExpressiveThemeProvider`：`0 hits`
- `pb-[88px]`：`9 hits`

（逐块补丁指引见 `nsh/migration/handoffs/20261228-r29_app-tsx-integration-patch.md`。）

## 2. 一键校验与测试脚本（宿主机合入 `App.tsx` 后执行）

```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

echo "[1/4] 校验 Android 打包脚本语法与 Skwir 泄漏门禁"
bash -n nsh/workbench/scripts/package_android_nsh.sh

echo "[2/4] 校验 Rust 原生扩展单测 (venire-ptilo-native)"
cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml

echo "[3/4] 校验 NSH 类型检查与 NSH-42 全部 6 份单测 (48 条用例)"
(
  cd nsh/workbench
  nsh check --offline
  nsh test --offline \
    FreyaSharedStore.test.tsx \
    BackendAuthState.test.tsx \
    FreyaAuthMigration.test.tsx \
    PredictiveBackShowcase.test.tsx \
    Nsh42SafeArea.test.tsx \
    Nsh42ShellContract.test.tsx
)

echo "[4/4] 校验 APK 构建（arm64-v8a）— 需要签名环境变量或 Infisical"
echo "手动执行: cd nsh/workbench && ./scripts/package_android_nsh.sh"
```

## 3. Android 真机冒烟检查步骤与 `adb logcat` 关键字

### 冒烟步骤（建议按序执行，全部通过后勾选 `nsh-42` AC #1–#5）

1. **安装与冷启动**：卸载旧包后 `adb install -r <signed-arm64-v8a.apk>`，冷启动确认无闪退。
2. **Skwir 隐藏（AC #1）**：检查底部 Dock 与工作区切换器中**无** `wulfperl`/`Skwir` Tab；注入或保留历史 `"wulfperl"` 会话重启后应自动回退 `recommend`。
3. **Freya 数据目录与登录态（AC #2）**：进入 `设置 -> 账号/登录态引导卡`，核对四态中文文案（`未初始化后端` / `未登录` / `登录态已失效` / `已登录`）与导入按钮显隐；测试导入脱敏凭证包与过期包提示，确认日志中**无任何 token/cookie 明文**。
4. **Predictive Back 四级返回（AC #3）**：依次打开 `工作区 Popover` → `详情页` → `搜索子 Tab` → `recommend` 根，逐次执行系统侧滑返回（并做一次快速双击测试）：确认按 `Popover -> 详情 -> 子Tab -> 系统退出` 消费，且双击不连弹两层。
5. **Safe Area / 软键盘 / 旋转（AC #4）**：
   - 在手势条手机上切换 5 个主页面，滚动到底部确认内容不被 `VenireEnergyFloatingDock` 或手势条遮挡。
   - 打开搜索输入框弹出软键盘（竖屏与横屏各测一次），确认输入法不遮挡输入框、键盘收起后底栏恢复正常高度。
   - 旋转 `390x844` ↔ `844x390` 后再次执行侧滑返回，确认返回层级未丢失、Library 网格列数正确切换。

### 一键抓取真机日志命令

```bash
adb logcat -c
adb logcat -v time | grep -E "venire|ptilo|FREYA_HOME|init_android_paths|on_back_press|safe_area|skwir|AndroidRuntime|FATAL"
```
