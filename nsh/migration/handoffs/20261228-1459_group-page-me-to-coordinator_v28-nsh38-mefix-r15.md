# [V28-NSH38-MEFIX-R15] 对齐 `nsh38-me-parity-r12` 修复 `PtiloMePage.tsx` 高优先级视觉差异

- **任务编号**：`V28-NSH38-MEFIX-R15`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`PARTIAL`（`PtiloMePage.tsx` 写域内 P1/P2 修复已落盘并通过静态核验；`nsh check/test --offline` 与 `compare_parity.py` 待宿主复跑）
- **边界核查**：仅修改 `nsh/workbench/pages/PtiloMePage.tsx` 并追加本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、已修复差异（对照 `nsh38-me-parity-r12.md`）

1. **【P1】消除 `Follow system`（`MeAppearanceWidget`）底部文案裁切 + 双栏高度精确配平**：
   - 桌面端 `MeAppearanceWidget` `customHeightDp`：`80` → **`96`**（移动端 `88` → **`96`**），给底部「在主题设置中可跟随系统配色」预留充足垂直空间。
   - 桌面双栏垂直配平（精确 **`338dp === 338dp`**）：
     - 左栏：`me_library (204) + gap (10) + me_downloads (124) = 338dp`（原 `me_downloads` 为 `117dp`）。
     - 右栏：`stats+artists (118) + gap (6) + appearance (96) + gap (6) + frequent+dock (112) = 338dp`（原 `126 + 8 + 80 + 8 + 118 = 340dp`）。
2. **【P1】收紧移动端纵向累积偏移（上移约 `22–26px`）**：
   - 移动端顶部 `paddingTop`：`34` → **`22`**，`paddingBottom`：`60` → **`48`**，主列 `gap`：`6` → **`5`**。
   - 快捷入口双卡行高：`43` → **`39`**；四宫格直达条行高：`42` → **`38`**。
3. **【P2】补齐 `随机换形` / `定制布局` 前导图标**：
   - 复用 `nsh-m3/icons/rounded` 已核验导出图标：`SHUFFLE`（`随机换形` / `返回看板`）与 `TUNE`（`定制布局` / `完成布局`），传入 `nsh-m3` `Button` 的 `leadingIcon`。
4. **【P2】补齐移动端顶栏右侧下载入口与角标**：
   - 在移动端顶栏 `设置` 图标旁新增 `Badge` 包裹的 `me_mobile_downloads_icon`（`activeDownloads > 0` 或 `downloadCount > 0` 时显示计数）。

---

## 二、未在本轮修改项（超出 `PtiloMePage.tsx` 写域，留作后续波次）
- `PtiloMeAccountHeader` UID 截断（`@user_hzas2448 · UID 293...`）与头像占位造型：位于 `packages/venire-ui/src/components/me/`。
- `MeDownloadsWidget` 右侧外链打开按钮与文案「已完成，点击打开」：位于 `packages/venire-ui/src/components/me/`。
- 工作台 4 张纯色占位缩略图替换为离线真实插画封面：位于 `group_page_me/` 测试注入层。
- 移动端底部悬浮胶囊导航：属于宿主外壳 `App.tsx`，不在独立页面写域内。

---

## 三、命令与退出码
- `python3` 修补 `PtiloMePage.tsx` + 花括号/圆括号平衡校验：**exit 0**（1469 行，55,038 字节）
- 未在本沙箱重复跑 `nsh check/test --offline`（已知沙箱限制：`error run cargo metadata: No such file or directory (os error 2)`），交由宿主复跑 `nsh check --offline` 与 `compare_parity.py`。
