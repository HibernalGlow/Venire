# R164 Handoff: `ptilo_me_page.tsx` & `ptilo_me_account_header.tsx` UI/A11y 精炼

- **Task ID**: `V29-R164-HEL-UI-ME-PAGE-RTY`
- **Status**: 代码已落地（未运行构建/测试/提交，由宿主机 AGY 兜底）

## 改动文件
1. `nsh/packages/venire-ui/src/components/me/ptilo_me_page.tsx`
   - `Tree__MeQuickActionBentoTile_build`：`accessibilityLabel` 改为 `caption` 存在时拼接 `${label()}，${caption()}`，避免读屏仅播报标题。
   - `Tree__MeDirectEntriesStrip_build`：外层容器补齐 `accessibilityLabel="快捷入口"`。
   - `Tree__PtiloMePageState_build`：常用入口区与小组件列表容器分别补齐 `accessibilityLabel="常用工作台入口"`、`accessibilityLabel="工作台小组件"`。
2. `nsh/packages/venire-ui/src/components/me/ptilo_me_account_header.tsx`
   - 修复未登录且未传 `displayName` 时标题与徽标重复显示 `"匿名浏览"`（以及读屏 `"匿名浏览，匿名浏览"`）的问题：未登录状态徽标改为 `"未配置凭据"`，与已登录 `"已配置凭据"` 对称。
   - 头像入口按钮 `accessibilityLabel` 增强为 `` `${name()}，打开个人主页` ``。
   - 操作按钮容器补齐 `accessibilityLabel="账户操作"`。

## 核查结果
- **动态语义色**：`ptilo_me_page.tsx` 与 `ptilo_me_account_header.tsx` 均全部使用 `useVenireExpressiveTheme().colors` 动态语义色，无固定黑/白底色。
- **未登录英文提示**：已核查 `ptilo_me_page.tsx`、`ptilo_me_account_header.tsx`、`ptilo_download_active_strip.tsx`、`ptilo_me_content_widgets.tsx`、`ptilo_me_downloads_widget.tsx`，当前均无残留未登录英文提示；实际重复/混淆项为上述 `"匿名浏览"` 双重显示。
- **契约与导入**：未新增任何导入，未修改任何 `props` / `export` 契约，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。

## 备注
- `nsh-m3` 的 `Button` 未在 `me/*.tsx` 中传 `accessibilityLabel`，为避免未经类型核实的 prop 导致构建风险，操作按钮语义通过 `label` 与外层容器 `accessibilityLabel` 承接。
- 请宿主机 AGY 执行类型检查、测试与提交。
