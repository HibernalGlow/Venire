# V28-R58-NSH67-TRANSLATION-THEME 核查与修复交接

- **任务卡**: `NSH-67`（`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`）
- **范围**: `nsh/packages/venire-ui/src/components/detail/translation/` 全部 6 个已去桩 `.tsx` 文件 + 新增单测
- **状态**: 源码修复与静态核查完成（**未标记 `VERIFIED`**，待 `nsh` CLI 环境下补跑 `nsh check --offline`、`nsh test` 与四联图截图对照）
- **Git**: 未执行 `git commit`；未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`

## 1. 核查发现与修复摘要

对 `nsh/packages/venire-ui/src/components/detail/translation/` 下全部 6 个 `.tsx` 文件完成逐文件审计与修复：

| 文件 | 硬编码 hex / rgb / hsl | 凭据日志/落盘风险 | 修复内容 |
| :--- | :--- | :--- | :--- |
| `ptilo_content_translation.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（6 处） |
| `ptilo_detail_translation_action.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（13 处）；`Card containerColor` → `"surfaceContainerHigh"`（1 处） |
| `ptilo_detail_translation_credentials.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（4 处）；`Card containerColor` → `"surfaceContainerHigh"`（1 处） |
| `ptilo_detail_translation_scope.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（6 处） |
| `ptilo_detail_translation_settings.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（15 处）；`Card containerColor` → `"surfaceContainerHigh"`（2 处）；`ScrollView` → `Scroll`（5 处，含 import 与开闭标签） |
| `ptilo_translation_route_editor.tsx` | 0 | 无 | `theme().scheme.*` → `theme().colors.*`（13 处）；`Card containerColor` → `"surfaceContainer"`（1 处） |

- **根因说明**:
  1. `useVenireExpressiveTheme()` 返回 `Accessor<VenireExpressiveThemeState>`，语义色板字段为 `.colors`（`VenireResolvedColors`），而非 `.scheme`；修复前 6 个文件合计存在 **62 处** `theme().scheme.*` 越界访问，运行时会触发 `TypeError`。
  2. `nsh-m3@0.3.3` 的 `<Card containerColor>` 约定传入语义 `ColorRole` 字符串（如 `"surfaceContainerHigh"` / `"surfaceContainer"`），已全部对齐同目录 `PtiloDetailTagGroups.tsx`、`PtiloDetailCommentsAndSwipe.tsx` 写法。
  3. `ptilo_detail_translation_settings.tsx` 原导入并使用 `ScrollView`，已按 NSH 规范替换为 `Scroll`。
- **凭据安全核查 (`ptilo_detail_translation_credentials.tsx`)**:
  - `account` 与 `secret` 仅存在于组件内存信号 `createSignal("")` 中。
  - `clearEphemeralState()` 在 `handleCancel()` 与 `handleSubmit()` 回调触发前立即清空 `account`、`secret`、`errorText`。
  - 密钥输入 `TextField` 已启用 `secureTextEntry`。
  - 全目录检索 `console.`、`localStorage`、`sessionStorage`、`writeFile`、`appendFile`、`fs.` 均为 **0 命中**。
- **diff 统计**: `6 files changed, 66 insertions(+), 66 deletions(-)`。

## 2. 新增单测

- `nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx`
  - 验证 10 个导出组件均为函数。
  - 验证全部导出源码不含 `.scheme.`、硬编码 hex、`rgb/rgba/hsl`、`numberOfLines`、`<svg`、`ScrollView`。
  - 验证 `PtiloCloudCredentialsDialog` 不含 `console.`/`localStorage`/`sessionStorage`/`writeFile`/`appendFile`/`fs.` 且包含 `secureTextEntry`。

## 3. 验证记录与阻塞项

- **`/Users/glow/.local/zeron-cli/zeron status`**: `exit_code=0`，Engine running (`pid 47117`)，IPC not listening on `127.0.0.1:27654`。
- **静态扫描 (`python3` + `grep -rnE`)**: 6 个 `.tsx` 文件修复后均满足 `scheme=0, hex=[], ScrollView=0, console=0, storage=[]`，`colors` 合计 57 处（另有 5 处 `Card containerColor` 转为语义角色名，合计对齐 62 处）。
- **阻塞项（需调度者/宿主机补跑）**:
  - 当前会话 shell 无法访问 `/Users/glow/.local/bin` 与 `/Users/glow/.nsh`（`client.permission_denied`），`nsh` CLI 在 `PATH` 中不可见（`command not found`）。
  - 剩余步骤：
    1. 在宿主机运行 `task check:nsh` 与 `task test:nsh`（重点覆盖 `translation_theme_and_credentials.test.tsx`）。
    2. 如需 UI 四联图（`compare_parity.py`），在独立 harness 渲染真实 Flutter 与 NSH 的 translation 弹窗/控件，输出至独立目录并回报 MAE 与 `Match(<=12)` 后再将 `NSH-67` 对应项标记为 `VERIFIED`。
