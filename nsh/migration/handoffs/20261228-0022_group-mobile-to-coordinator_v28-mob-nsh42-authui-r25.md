# Handoff: [V28-MOB-NSH42-AUTHUI-R25] 移动端登录态四态区分与 Freya 凭证导入引导审计

- **Task**: `NSH-42`（`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`）
- **From**: `group-mobile`
- **To**: Coordinator
- **Date**: 2026-12-28T00:22:00-08:00
- **Status**: `PARTIAL`（UI 侧 `PtiloMeAccountHeader.tsx` 已就绪；Android `filesDir`/`FREYA_HOME` 注入与 `App.tsx` 接入仍待后续步骤）

## 审计发现（依据 `.agents/skills/nsh-mobile-adaptation/SKILL.md`）

1. **`nsh/packages/venire-ui/src/components/settings/`**：
   - 未包含独立账号登录态/失效态卡片组件；仅在 `PtiloSettingsDynamicStages{,Part3}.tsx`、`PtiloFoundationSettingsPanel.tsx`、`settings_dynamic_stage_contract.ts` 中将配置真源文案固定描述为 `~/.freya/`（共有 10 处 `freya` 命中）。
   - `PtiloSettingsDynamicStagesPart3.tsx:288` 注明“同步 `~/.freya/` 规则清单，排除敏感登录凭据”。
2. **`nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`（改造前缺口）**：
   - 原仅区分 `authenticated: boolean` 二态（“已登录”/“未登录”），缺少「未初始化后端」「登录态已失效」显式呈现。
   - 未登录副标题写死为桌面视角 `"与桌面端 CLI 共享多账号登录态"`，未提示 Android 沙盒不共享 `~/.freya/`。
   - 缺少合规 Freya 凭证导入 / SAF 目录授权入口（`onImportCredentials`）。
   - 按钮与外框原为手写 `<View role="button">`，未复用 `nsh-m3@0.3.3` `Card` / `Button` / `Chip`。

## 改动文件

1. `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`
   - 新增 `PtiloMeAuthState = "authenticated" | "unauthenticated" | "expired" | "backendUninitialized"` 与 `resolveMeAuthState(profile)`（向后兼容原有 `authenticated: boolean`）。
   - 新增可选 `profile.authState` 与 `props.onImportCredentials?: () => void`。
   - 复用 `nsh-m3@0.3.3` 的 `Card`、`Button`、`Chip` 与 `getMeScheme(props.isDark())` 动态语义 token（零硬编码 hex、零 `numberOfLines`、零内联 `<svg>`）。
   - 在 `isPhone()` 移动端清晰区分：
     - `backendUninitialized` → 状态 `未初始化后端`、按钮 `重试初始化`、说明 `原生后端未就绪，请检查应用数据目录或重试初始化`；
     - `expired` → 状态 `登录态已失效`、按钮 `重新登录`、说明 `登录会话已过期，请重新登录或导入最新凭证包`；
     - `unauthenticated` → 状态 `未登录`、说明 `移动端沙盒不共享 ~/.freya/，请登录或导入凭证包` + SAF / JSON 凭证包导入引导条（传入 `onImportCredentials` 时渲染 `导入凭证` 按钮）。
2. `nsh/migration/handoffs/20261228-0022_group-mobile-to-coordinator_v28-mob-nsh42-authui-r25.md`（本文件）

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 扫描 + 括号平衡校验（`PtiloMeAccountHeader.tsx`） | repo root | `0` | `hex=0`, `numberOfLines=0`, `svg=0`, `braces=0 parens=0 brackets=0` |

## 阻塞与后续建议

- 当前沙箱 `PATH` 无 `nsh` 可执行文件，未执行 `nsh check --offline` 与 `nsh test --offline MeShowcase.test.tsx`，需宿主机 / Zeron 终端复跑确认。
- `settings/` 中 4 处面向用户的 `~/.freya/` 文案（如 `PtiloSettingsDynamicStages.tsx:562`、`PtiloSettingsDynamicStagesPart3.tsx:305,361`）后续在移动端平台检测下可补充 Android `filesDir` 说明。
- `App.tsx` 与 `venire-ptilo-native` Android `filesDir`/`FREYA_HOME` 注入、真实 SAF 凭证包导入回调接线均待后续独立步骤合入。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未伪造假数据或假设 Android 可直读 `~/.freya/`。
- 未执行 `git commit`。
