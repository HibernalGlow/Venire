# Handoff: V28-BIG-NSH42-APP-SHELL-R30 (`NSH-42` 移动端端到端回归清单)

- **时间**: 2026-12-28 17:55
- **方向**: worker → coordinator
- **任务**: `V28-BIG-NSH42-APP-SHELL-R30`（`NSH-42` + 移动端端到端回归清单）
- **状态**: `PARTIAL`（4 份核心文件核查完成、Android 四合一回归用例已补齐并完成静态校验；沙箱无 `nsh` CLI，未运行 `nsh check` / `nsh test`）

## 1. 核心核查结论

| 文件 | 行数 | 核查结论 |
|---|---:|---|
| `nsh/workbench/src/freyaSharedStore.ts` | 920 | `resolveMobileDockTabs` 默认 `includeWulfperl = false` 且严格过滤历史 `"wulfperl"`；**发现缺口**：`resolveDesktopDestinations` 默认仍为 `includeWulfperl = true`（L520），且 `workspaceAllowsTab(ws, "wulfperl")`（L247）恒返回 `true`，导致 `resolveStartupTab` 对历史 `"wulfperl"` 会话原样放行（需 `App.tsx` 按 R29 补丁调用 `normalizeNavId(..., skwirEnabled())` 回退 `"recommend"`） |
| `nsh/workbench/src/freyaAuthMigration.ts` | 492 | `freya.auth.bundle` v1 schema、字段、provider、ISO 时间戳及凭证非空校验完备；`redactSecret` 脱敏首尾 2 字符与长度，不泄漏明文 Token/Cookie |
| `nsh/workbench/PredictiveBackShowcase.tsx` | 181 | `resolvePredictiveBackStep` 严格按 `searchOverlay -> switcherPopover -> activeDetail -> settingsSubPage -> subTab(回 recommend) -> root(false)` 顺序消费 |
| `nsh/workbench/Nsh42SafeArea.test.tsx` | 87 | 覆盖 `normalizeSafeAreaBottom`、`resolveMobileDockBottomOffset`、`resolveMobileBottomPadding` 及 `open({ platform: "android", safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })` 渲染校验 |

## 2. 本轮修改文件

1. **修改** `nsh/workbench/Nsh42ShellContract.test.tsx`（273 行）
   - 将导入提升为顶部静态导入，兼容 NSH bundler；
   - 新增 `Android E2E 4-in-1: no wulfperl + fallback recommend + 4-level back + safeArea (NSH-42 R30)` 组合回归用例，单测串联验证：
     1. 历史 `mobileDockTabOrder` 含 `"wulfperl"` 时，`resolveMobileDockTabs(ptiloWs, false)` 仍严格隐藏；
     2. 历史会话 `activeTab: "wulfperl"` 经 `normalizeShellNavId(..., false)` 安全回退 `"recommend"`；
     3. `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })` 渲染 `VenireEnergyFloatingDock`，断言底部偏移 `32` 与页面避让 `108`；
     4. 连续 4 步 `resolvePredictiveBackStep` 模拟 `app.back()`：`close_popover:true -> close_detail:true -> return_recommend:true -> yield_to_system:false`。
2. **更新** `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`（追加 R30 小结，维持 `In Progress`）。

## 3. 命令退出码与阻塞

- `python3` 追加四合一测试 + 静态审计 + `which nsh` + 禁改检查 → **`exit 0`**
  - `Nsh42ShellContract.test.tsx`: `lines=273, brace_diff=0`（`paren_diff=-4` 源于 `// 1)`..`// 4)` 行注释编号，无语法括号失衡）
  - 禁改边界：`git status` 仅见任务前已有的 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo`，本轮未修改 `App.tsx` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/` / `flutter/`，未执行 `git commit`。
- **阻塞**：当前沙箱无 `nsh` CLI（`nsh_not_on_path`）。
- **建议 coordinator 合入后执行**：
  ```bash
  cd nsh/workbench
  nsh check --offline
  nsh test --offline Nsh42ShellContract.test.tsx Nsh42SafeArea.test.tsx PredictiveBackShowcase.test.tsx FreyaSharedStore.test.tsx
  ```
