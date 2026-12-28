# V28-BIG-NSH1-2-CHROME-TESTS-R37 Handoff

- **时间**：2026-12-28 17:50
- **任务**：`NSH-1` / `NSH-2` 侧栏、气泡与顶栏全状态回归收口、零硬编码 hex / `numberOfLines` / 内联 `<svg>` 最终核验
- **状态**：`PARTIAL`（静态回归审计与测试补齐完成；宿主机需执行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 全量核验矩阵（3 对 Showcase / Test）

| 文件 | 行数 | 测试数 | 硬编码 hex 行 | `numberOfLines` | 内联 `<svg>` | 括号配平 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| `nsh/workbench/SidebarShowcase.tsx` | 182 | - | 3（workspace `accentColor` 示例色） | 0 | 0 | `True` |
| `nsh/workbench/SidebarShowcase.test.tsx` | 229 | 5 | 0 | 0 | 0 | `True` |
| `nsh/workbench/BubblesShowcase.tsx` | 237 | - | 3（workspace `accentColor` 示例色） | 0 | 0 | `True` |
| `nsh/workbench/BubblesShowcase.test.tsx` | 464 | 9 | 26（断言期望色值） | 0 | 0 | `True` |
| `nsh/workbench/TopBarShowcase.tsx` | 241 | - | 6（示例 `accentColor`） | 0 | 0 | `True` |
| `nsh/workbench/TopBarShowcase.test.tsx` | 156 | 5 | 0 | 0 | 0 | `True` |

### `ConnectedButtonGroup.tsx` 第 86 行 `<svg` 复核（误报消除）
- 实际代码：`const svg = icon.trimStart().startsWith("<svg") ? icon : LEGACY_GLYPH_SVGS[icon];`
- 属于字符串前缀判定并交由 `nsh-m3` 的 `<Icon source={svg} size={size} />` 渲染，**不是内联 `<svg>` JSX 元素**。
- 因此 `components/sidebar/`、`components/bubbles/`、`components/chrome/` 与全部 3 对 Showcase/Test 的真实内联 `<svg>` 数量均为 **`0`**。

## 2. 本轮新增回归断言（总计 19 条测试）

- **`SidebarShowcase.test.tsx`（5 条）**：全状态矩阵 + 动效关键帧、R28 a11y/边界、R32 Dark/Light/Energy/空列表/长标题/reducedMotion、R35 `[64, 220]` 宽度夹紧、R36 `390×800` 窄屏折叠轨。
- **`BubblesShowcase.test.tsx`（9 条）**：语义主题/角标/副标题、小说进度环边界、折叠/展开/关闭交互、360×760 气泡与切换器 parity、R22 未读与空列表、R29 多状态交互层、R32 多主题与长标题、R35 溢出角标 `99+` 封顶、R36 `390×800` 窄屏。
- **`TopBarShowcase.test.tsx`（5 条）**：1:1 parity + 动效胶片条、R28 紧凑边界、R29 `420px` 高对比角标/焦点环/3 主题矩阵、R36 `390px` 移动端紧凑护栏、**R37 新增 `1280×220` 宽屏全状态切换与重置断言**。

## 3. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际执行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```
