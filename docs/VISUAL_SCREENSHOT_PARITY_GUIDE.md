# Venire ↔ Ptilo 强制截图并排对比与视觉还原门禁指南

> **强制规则（ADR-0006 / ADR-0012 / AGENTS.md 第 4 节）**：
> 任何 UI 条目（`screen` / `settings_pane` / `dialog` / `widget`）在迁移账本 `docs/PTILO_MIGRATION_LEDGER.json` 中升为 `VERIFIED` 前，**必须完成原版 Ptilo（CMP）与 Venire（Flutter）的真实截图并排对比**。
> 仅凭源码核对、Widget 测试通过或静态分析零错误，**一律不得宣称“UI 已 1:1 还原”**。

## 1. 为什么必须强制截图对比

Widget 行为测试只能验证“节点存在、点击有回调、RPC 被调用”，无法捕捉以下高发视觉走样（以**设置页初版迁移**为例）：

- 原版 Ptilo Bento 首页为**无边框纯色调层级** + 4 张错落迷你画框 Hero 卡 + 3 枚交叠雕塑色块主题卡 + `Aa` 排版与 3×3 九宫格阅读器卡 + 线框预览卡 + 倾角双卡快速回顾横幅；
- 初版 Flutter 迁移虽通过了全部 Widget 节点与点击测试，但实际渲染成了带 `Card.outlined` 边框的普通图标方格，视觉上与原版明显不符。

只有把原版截图与 Venire 截图并排核对并留档，才能把视觉偏差拦在合入与 `VERIFIED` 晋升之前。

## 2. 产物目录与命名约定

所有视觉对比证据统一落盘至仓库 `docs/parity/`（纳入版本管理，供 `task verify:migration` 机械校验）：

```text
docs/parity/
├── screenshots/
│   └── <module_slug>/                       # 例如 settings_home / settings_sync / me_page / discover_feed
│       ├── baseline_desktop_1280x800.png    # 原版 Ptilo CMP 桌面端基线截图
│       ├── venire_desktop_1280x800.png      # Venire Flutter 桌面端实测截图
│       ├── baseline_mobile_390x844.png      # 原版 Ptilo CMP 移动端基线截图（窄屏适配项必填）
│       └── venire_mobile_390x844.png        # Venire Flutter 移动端实测截图
└── reports/
    └── <module_slug>_visual_parity.md       # 结构化 6 维视觉对账单
```

## 3. 标准执行流程（4 步闭环）

1. **采集原版 Ptilo 基线截图（Baseline）**
   - 桌面端：`1280×800`（浅色为主，涉及主题/OLED 的页面补采深色），可通过运行原版 Ptilo Desktop 或 `vendor/ptilo` 中的 Compose UI 视觉审计用例（如 `PtiloVisualAuditSettingsAndOverlaysTest`）导出 PNG。
   - 移动端：`390×844` 或 `412×915`，检查单栏进出、顶栏/底栏与状态栏安全区。
2. **采集 Venire 目标截图（Venire）**
   - 在**相同逻辑视口尺寸、相同主题色板、相同初始分区/状态**下，通过 Flutter Golden 测试（`matchesGoldenFile`）或实机/macOS 窗口截图输出 PNG。
3. **逐项填写 6 维视觉对账单（`docs/parity/reports/<module>_visual_parity.md`）**
   - 必须逐项核对并记录差异，**存在 P0/P1 视觉偏差时必须先修复代码并重新截图，严禁带着明显差异标 `VERIFIED`**：
     1. **表面层级与容器**：`surface` / `surfaceContainerLow` / `surfaceContainerHigh` 色调分工是否一致；无边框纯色调卡片是否误加了 `Card.outlined` 边框或生硬 `VerticalDivider`。
     2. **异形徽章与几何比例**：`M3EShapeKind`（`cookie9Sided` / `cookie7Sided` / `flower` / `softBurst` / `clover4Leaf` / `sunny` / `arch`）与 `cornerRadius`、Bento 行高及列宽权重是否对齐。
     3. **主视觉微件与预览图**：Hero 拼图、交叠雕塑色块、九宫格热区、线框预览、倾角卡堆等原版标志性视觉元素是否真实还原，而非退化为单图标占位。
     4. **排版层级与信息密度**：标题字号字重、副标题截断、胶囊标签、详情页最大宽度约束（`PANE_MAX_WIDTH`）与留白节奏。
     5. **交互态与动效**：选中态描边/底色、按压圆角形变与缩放、分段列表首尾圆角（`24dp / 6dp`）与无过冲阻尼。
     6. **双端视口与深浅主题**：桌面双栏 / 窄屏单栏返回切换、浅色与深色/OLED 可读性、零 `RenderFlex overflow`。
4. **登记账本并过机械门禁**
   - 在 `docs/PTILO_MIGRATION_LEDGER.json` 对应条目的 `screenshot_evidence` 与 `parity_evidence` 字段填入真实路径：

```json
"screenshot_evidence": {
  "baseline": "docs/parity/screenshots/settings_home/baseline_desktop_1280x800.png",
  "venire": "docs/parity/screenshots/settings_home/venire_desktop_1280x800.png"
},
"parity_evidence": [
  "docs/parity/reports/settings_home_visual_parity.md"
]
```

   - 运行 `task verify:migration`（同时触发 `tools/verify_migration_ledger.dart --strict` 与 `tools/migration_ledger/verify_migration_ledger.py --strict-claims`），确认 `CHECK4_SCREENSHOT` 与全部 4 道校验 0 错误。

## 4. 视觉对账单模板

```markdown
# <模块名> 视觉截图对比对账单

- **对账日期**：YYYY-MM-DD
- **账本条目 ID**：`settings.section.backup`（等）
- **视口与主题**：Desktop `1280×800` Light / Mobile `390×844` Light
- **原版基线截图**：`docs/parity/screenshots/<module>/baseline_desktop_1280x800.png`
- **Venire 实测截图**：`docs/parity/screenshots/<module>/venire_desktop_1280x800.png`

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 实测 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 无边框 `surfaceContainerHigh` 24dp | ... | PASS / FIX |
| 2. 异形徽章与几何比例 | `cookie9Sided` / `flower` / `softBurst` | ... | PASS / FIX |
| 3. 主视觉微件与预览 | Hero 4 卡片 + 3×3 九宫格 + 线框图 | ... | PASS / FIX |
| 4. 排版层级与信息密度 | 居中 `maxWidth: 720`，标题 800 字重 | ... | PASS / FIX |
| 5. 交互态与动效 | 选中 2.5dp primary 描边 + 按压缩放 | ... | PASS / FIX |
| 6. 双端视口与深浅主题 | 桌面双栏 / 手机单栏，零溢出 | ... | PASS / FIX |

## 剩余差异与整改记录
- （若全部 PASS 填「无 P0/P1 视觉差异」；否则列出整改 commit 与复拍截图）
```
